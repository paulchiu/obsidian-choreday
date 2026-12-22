import { slotsPerInterval, type CalendarOn, type Chore, type Schedule } from './chore'
import { weekday, type Day } from './day'
import { holidayDays, onHoliday, pausedDue, type Holiday } from './holiday'
import { nextTurn } from './rotation'
import { patternFor, slotAfter, slotOnOrBefore, type SlotPattern } from './slots'
import { intervalDays, step, type Every } from './every'

export type Group = 'needs' | 'coming' | 'later'

export interface Derived {
  lastDone?: Day
  lastSkip?: Day
  due: Day
  /** Calendar slots that have passed since the oldest tick, oldest first. */
  slots: SlotOutcome[]
  /** The calendar slot after the due one. */
  following?: Day
  neverDone: boolean
  /**
   * How far through its cycle a chore is, 1 at the due date; Infinity when nothing is recorded.
   * Calendar chores measure from the due date in units of the average gap between slots.
   */
  ratio: number
  snoozed: boolean
  group: Group
}

/** Chores due within this many days sit in Coming up; further out they go to Later. */
export const COMING_UP_DAYS = 14

const newest = (ds: Day[]): Day | undefined => (ds.length ? Math.max(...ds) : undefined)

/** What became of a calendar slot that has passed. */
export interface SlotOutcome {
  slot: Day
  outcome: 'done' | 'skipped' | 'missed'
}

interface CalendarDue {
  due: Day
  slots: SlotOutcome[]
  following: Day
}

/**
 * The slot a replay opens on. Nothing before the oldest tick says which slot it was for, so with
 * `early` it goes to the nearer one, else to the one on or before it.
 */
function openingSlot(pattern: SlotPattern, oldest: Day, early: boolean): Day {
  const before = slotOnOrBefore(pattern, oldest)
  const after = slotAfter(pattern, oldest)
  return early && after - oldest < oldest - before ? after : before
}

/**
 * Replays the ticks oldest first. A tick covers the latest open slot on or before it, or with
 * `early` the next slot when the tick is for it; the due slot is the latest open one on or before today.
 * Slots on holiday never open, and one missed before a holiday gives way to the first after it, so
 * with `early` a tick the day before that first slot back is for it.
 */
function calendarDue(
  c: Chore,
  on: CalendarOn,
  today: Day,
  early: boolean,
  holidays: readonly Holiday[],
): CalendarDue {
  const ticks = [...new Set([...c.done, ...c.skipped])].sort((a, b) => a - b)
  const pattern = patternFor(on, c.every.n, ticks, today)
  /** The first slot after `d` that isn't on holiday. */
  const next = (d: Day): Day => {
    let s = slotAfter(pattern, d)
    while (onHoliday(holidays, s)) s = slotAfter(pattern, s)
    return s
  }
  /** Whether a tick before `due` is for it: `due` is the next slot, and no nearer one is on holiday. */
  const isFor = (t: Day, due: Day): boolean => {
    const before = slotOnOrBefore(pattern, t)
    return slotAfter(pattern, t) === due && !(onHoliday(holidays, before) && t - before < due - t)
  }
  const slots: SlotOutcome[] = []
  const outcome = (t: Day): SlotOutcome['outcome'] => (c.done.includes(t) ? 'done' : 'skipped')
  /** Misses the open slots up to the latest one on or before `until`, which is returned. */
  const passTo = (from: Day, until: Day): Day => {
    let open = from
    for (let s = next(open); s <= until; s = next(s)) {
      slots.push({ slot: open, outcome: 'missed' })
      open = s
    }
    return open
  }
  /** Whether a tick the day before `back` is for it, past a holiday that excused `open` before it. */
  const isForFirstSlotBack = (t: Day, open: Day, back: Day): boolean =>
    early && holidayDays(holidays, open, t) > 0 && t === back - 1 && isFor(t, back)
  let due = ticks[0] === undefined ? next(today - 1) : openingSlot(pattern, ticks[0], early)
  for (const t of ticks) {
    if (t >= due) {
      const open = passTo(due, t)
      const back = next(open)
      if (isForFirstSlotBack(t, open, back)) {
        slots.push({ slot: open, outcome: 'missed' }, { slot: back, outcome: outcome(t) })
        due = next(back)
      } else {
        slots.push({ slot: open, outcome: outcome(t) })
        due = next(t)
      }
    } else if (early && isFor(t, due)) {
      slots.push({ slot: due, outcome: outcome(t) })
      due = next(due)
    }
  }
  due = passTo(due, today)
  if (due < today && holidayDays(holidays, due, today) > 0) {
    slots.push({ slot: due, outcome: 'missed' })
    due = next(due)
  }
  return { due, slots, following: next(due) }
}

/** Whether `c` stays due on its set days while away, rather than pausing. */
export const staysDueOnHoliday = (c: Chore): boolean =>
  c.dueOnHoliday === true && c.schedule.anchor === 'calendar'

/** The holidays that pause `c`. */
export const holidaysFor = (c: Chore, holidays: readonly Holiday[]): readonly Holiday[] =>
  staysDueOnHoliday(c) ? [] : holidays

/** Whether `c` is to be done now: due or late, and not snoozed or paused by a holiday under way. */
export const isDueNow = (c: Chore, x: Derived, today: Day, holidays: readonly Holiday[]): boolean =>
  x.group === 'needs' && !onHoliday(holidaysFor(c, holidays), today)

/** Average days between a calendar chore's slots. */
const slotGap = (every: Every, s: Schedule): number => intervalDays(every) / slotsPerInterval(s)

/**
 * Everything the views show about a chore, computed from its stored facts. `earlyTicks` sets whether a
 * tick before a calendar chore's next slot counts for that slot, unless the chore sets `early`;
 * `holidays` are days that don't count towards its cycle.
 */
export function derive(
  c: Chore,
  today: Day,
  earlyTicks = true,
  holidays: readonly Holiday[] = [],
): Derived {
  const lastDone = newest(c.done)
  const lastSkip = newest(c.skipped)
  const base = newest([lastDone, lastSkip].filter((d): d is Day => d !== undefined))
  const neverDone = lastDone === undefined
  const { schedule } = c
  const { due, slots, following } =
    schedule.anchor === 'calendar'
      ? calendarDue(c, schedule, today, c.early ?? earlyTicks, holidaysFor(c, holidays))
      : {
          due:
            base === undefined ? today : pausedDue(holidays, base, step(base, c.every, 1), today),
          slots: [],
          following: undefined,
        }
  const ratio =
    base === undefined
      ? Infinity
      : schedule.anchor === 'calendar'
        ? 1 + (today - due) / slotGap(c.every, schedule)
        : (today - base - holidayDays(holidays, base, today)) / intervalDays(c.every)
  const snoozed = c.snoozedUntil !== undefined && c.snoozedUntil > today
  const group: Group = snoozed
    ? 'coming'
    : due <= today
      ? 'needs'
      : due - today <= COMING_UP_DAYS
        ? 'coming'
        : 'later'
  return {
    lastDone,
    lastSkip,
    due,
    slots,
    ...(following !== undefined && { following }),
    neverDone,
    ratio,
    snoozed,
    group,
  }
}

/** About a quarter of the interval, rounded to a friendly unit and capped at a month. */
export function scaledSnooze(e: Every): { label: string; days: number } {
  const q = intervalDays(e) / 4
  if (q <= 2) return { label: '2 days', days: 2 }
  if (q <= 3.5) return { label: '3 days', days: 3 }
  if (q <= 10) return { label: '1 week', days: 7 }
  if (q <= 17) return { label: '2 weeks', days: 14 }
  if (q <= 24) return { label: '3 weeks', days: 21 }
  return { label: '1 month', days: 30 }
}

/** The next Saturday strictly after today. */
export function nextWeekend(today: Day): Day {
  let d = today + 1
  while (weekday(d) !== 6) d++
  return d
}

export interface SnoozeOption {
  label: string
  day: Day
}

/**
 * Snooze presets in menu order. The interval-scaled one is offered only when every chore scales to
 * the same preset, so snoozing several at once never picks a length that suits only some.
 */
export function snoozeOptions(everies: readonly Every[], today: Day): SnoozeOption[] {
  const [first, ...rest] = everies.map(scaledSnooze)
  const shared = first && rest.every((s) => s.days === first.days) ? first : undefined
  return [
    { label: 'Tomorrow', day: today + 1 },
    ...(shared ? [{ label: shared.label, day: today + shared.days }] : []),
    { label: 'Next weekend', day: nextWeekend(today) },
  ]
}

/** Mean gap between completions, ignoring gaps that span a skip and leaving out holiday days. */
export function averageGap(c: Chore, holidays: readonly Holiday[] = []): number | undefined {
  const ds = [...c.done].sort((a, b) => a - b)
  const gaps: number[] = []
  for (let i = 1; i < ds.length; i++) {
    const [a, b] = [ds[i - 1]!, ds[i]!]
    if (!c.skipped.some((s) => s > a && s < b)) gaps.push(b - a - holidayDays(holidays, a, b))
  }
  return gaps.length ? gaps.reduce((x, y) => x + y, 0) / gaps.length : undefined
}

const insertDesc = (ds: Day[], d: Day): Day[] =>
  [...ds.filter((x) => x !== d), d].sort((a, b) => b - a)

/**
 * Keeps the newest `limit` completions, and only the skips that still fall inside that window
 * (or the newest `limit` skips when there are no completions).
 */
export function trimHistory(c: Chore, globalLimit: number): Chore {
  const limit = c.keep ?? globalLimit
  const done = c.done.slice(0, limit)
  const oldest = done[done.length - 1]
  const skipped =
    oldest === undefined ? c.skipped.slice(0, limit) : c.skipped.filter((s) => s >= oldest)
  return { ...c, done, skipped }
}

/** Records a completion and clears any snooze; a new completion moves a rotation's turn on. */
export function markDone(c: Chore, on: Day, limit: number): Chore {
  const { snoozedUntil: _, ...rest } = c
  const rotation = c.rotation && !c.done.includes(on) ? nextTurn(c.rotation) : c.rotation
  return trimHistory(
    { ...rest, done: insertDesc(c.done, on), ...(rotation && { rotation }) },
    limit,
  )
}

/** Whether a completion on `on` survives the history trim, so a backfill is not lost silently. */
export function keepsDone(c: Chore, on: Day, limit: number): boolean {
  return markDone(c, on, limit).done.includes(on)
}

/**
 * Skips today (after-last-done chores) or the due slot (calendar chores), and clears any snooze.
 * A late calendar chore's due slot is the latest one passed, so one skip clears every missed day.
 */
export function markSkipped(
  c: Chore,
  today: Day,
  limit: number,
  early = true,
  holidays: readonly Holiday[] = [],
): Chore {
  const on = c.schedule.anchor === 'calendar' ? derive(c, today, early, holidays).due : today
  const { snoozedUntil: _, ...rest } = c
  return trimHistory({ ...rest, skipped: insertDesc(c.skipped, on) }, limit)
}

export function snooze(c: Chore, until: Day): Chore {
  return { ...c, snoozedUntil: until }
}

export function removeEntry(c: Chore, kind: 'done' | 'skip', d: Day): Chore {
  return kind === 'done'
    ? { ...c, done: c.done.filter((x) => x !== d) }
    : { ...c, skipped: c.skipped.filter((x) => x !== d) }
}

/** Orders a group: Needs doing by urgency, Coming up by when it resurfaces, Later by due date. */
export function sortGroup<R extends { c: Chore; x: Derived }>(group: Group, rows: R[]): R[] {
  const at = (r: R): Day =>
    r.x.snoozed && r.c.snoozedUntil !== undefined ? r.c.snoozedUntil : r.x.due
  const sorted = [...rows]
  if (group === 'needs')
    sorted.sort((a, b) => b.x.ratio - a.x.ratio || a.c.name.localeCompare(b.c.name))
  else sorted.sort((a, b) => at(a) - at(b) || a.c.name.localeCompare(b.c.name))
  return sorted
}
