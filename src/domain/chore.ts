import { dayOf, parseIso, parseWeekday, type Day } from './day'
import { parseEvery, type Every } from './every'
import { yamlString } from './frontmatter'
import { isInFolder } from './names'
import type { Rotation } from './rotation'

const ANCHORS = ['done', 'calendar'] as const
export type Anchor = (typeof ANCHORS)[number]

export const isAnchor = (v: unknown): v is Anchor => ANCHORS.some((a) => a === v)

/**
 * What a calendar chore falls on: `days` (0 = Sunday, ascending) when it repeats in weeks, or
 * `dayOfMonth` when in months, which a shorter month moves to its last day.
 */
export type CalendarOn = { days: readonly number[] } | { dayOfMonth: number }

export type Schedule = { anchor: 'done' } | ({ anchor: 'calendar' } & CalendarOn)

export const isDayOfMonth = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 31

/** A calendar chore's slots per interval: one per weekday, or one a month; one for any other chore. */
export const slotsPerInterval = (s: Schedule): number => ('days' in s ? s.days.length : 1)

/** The weekdays a chore is set for, none when it counts from the last done date or is monthly. */
export const scheduleDays = (s: Schedule): readonly number[] =>
  s.anchor === 'calendar' && 'days' in s ? s.days : []

/** The day of the month a monthly calendar chore falls on. */
export const scheduleDayOfMonth = (s: Schedule): number | undefined =>
  s.anchor === 'calendar' && 'dayOfMonth' in s ? s.dayOfMonth : undefined

export interface Chore {
  /** Vault path of the chore note; the identity of a chore. */
  path: string
  /** The note's basename. */
  name: string
  every: Every
  schedule: Schedule
  /** Per-chore history limit, overriding the global setting. */
  keep?: number
  /** Per-chore early ticks rule, overriding the global setting. */
  early?: boolean
  /** Whether a set-day chore keeps falling due on its days while away, rather than pausing. */
  dueOnHoliday?: boolean
  /** Newest first. */
  done: Day[]
  /** Newest first. */
  skipped: Day[]
  snoozedUntil?: Day
  /** Set when the chore takes turns through a list of items. */
  rotation?: Rotation
  /** Hand-typed history entries that are not dates, as YAML text a write puts back unchanged. */
  unreadable: { done: string[]; skipped: string[] }
  /** Problems worth showing on the row; the chore still schedules. */
  warnings: string[]
}

export type ParseResult = { ok: true; chore: Chore } | { ok: false; problems: string[] }

export const isChoreFrontmatter = (
  fm: Record<string, unknown> | undefined,
): fm is Record<string, unknown> => fm?.type === 'chore'

/** Hand-typed values echoed back in warnings; objects show as JSON rather than [object Object]. */
const show = (value: unknown): string =>
  typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value)

const desc = (ds: Day[]): Day[] => [...new Set(ds)].sort((a, b) => b - a)

/** YAML parsers that follow the timestamp type hand back bare dates as `Date` at UTC midnight. */
function toDay(value: unknown): Day | null {
  if (typeof value === 'string') return parseIso(value)
  if (value instanceof Date && !Number.isNaN(value.getTime()))
    return dayOf(new Date(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()))
  return null
}

function parseDates(
  key: string,
  value: unknown,
  warnings: string[],
): { days: Day[]; unreadable: string[] } {
  if (value === undefined || value === null) return { days: [], unreadable: [] }
  const items = Array.isArray(value) ? (value as unknown[]) : [value]
  const days: Day[] = []
  const unreadable: unknown[] = []
  for (const item of items) {
    const d = toDay(item)
    if (d === null) unreadable.push(item)
    else days.push(d)
  }
  if (unreadable.length)
    warnings.push(
      `${key} has entries that aren't YYYY-MM-DD dates: ${unreadable.map(show).join(', ')}`,
    )
  return {
    days: desc(days),
    unreadable: unreadable.map((u) => (typeof u === 'string' ? yamlString(u) : show(u))),
  }
}

function parseDay(value: unknown, warnings: string[]): number[] | undefined {
  if (value === undefined) return undefined
  const parsed = typeof value === 'string' ? parseWeekday(value) : null
  if (parsed === null) warnings.push(`day should be a weekday such as tuesday, not ${show(value)}`)
  return parsed === null ? undefined : [parsed]
}

function parseDays(value: unknown, warnings: string[]): number[] | undefined {
  const items = Array.isArray(value) ? (value as unknown[]) : [value]
  const days: number[] = []
  const unreadable: string[] = []
  for (const item of items) {
    const parsed = typeof item === 'string' ? parseWeekday(item) : null
    if (parsed === null) unreadable.push(show(item))
    else days.push(parsed)
  }
  if (unreadable.length)
    warnings.push(`days has entries that aren't weekdays: ${unreadable.join(', ')}`)
  return days.length ? [...new Set(days)].sort((a, b) => a - b) : undefined
}

function parseDayOfMonth(value: unknown, warnings: string[]): number | undefined {
  if (value === undefined || isDayOfMonth(value)) return value
  warnings.push(`day_of_month should be a whole number from 1 to 31, not ${show(value)}`)
  return undefined
}

/** A calendar chore's schedule: weekdays when it repeats in weeks, a day of the month when in months. */
function calendarSchedule(every: Every, fm: Record<string, unknown>, warnings: string[]): Schedule {
  const fallback = 'so this one counts from the last done date'
  if (every.unit === 'm') {
    const dayOfMonth = parseDayOfMonth(fm.day_of_month, warnings)
    if (dayOfMonth !== undefined) return { anchor: 'calendar', dayOfMonth }
    if (fm.day_of_month === undefined)
      warnings.push(
        `calendar chores in months need a day_of_month, such as day_of_month: 15, ${fallback}`,
      )
    return { anchor: 'done' }
  }
  if (every.unit !== 'w') {
    warnings.push(`calendar chores repeat in weeks or months, ${fallback}`)
    return { anchor: 'done' }
  }
  const days = fm.days !== undefined ? parseDays(fm.days, warnings) : parseDay(fm.day, warnings)
  if (days !== undefined) return { anchor: 'calendar', days }
  warnings.push(`calendar chores need a day, ${fallback}`)
  return { anchor: 'done' }
}

function parseRotation(fm: Record<string, unknown>, warnings: string[]): Rotation | undefined {
  const listed = Array.isArray(fm.rotate) ? (fm.rotate as unknown[]) : [fm.rotate]
  const listedItems = listed
    .filter((v) => v !== undefined && v !== null)
    .map((v) => (typeof v === 'string' ? v.trim() : show(v)))
    .filter(Boolean)
  const items = [...new Set(listedItems)]
  if (!items.length) return undefined
  const repeated = [...new Set(listedItems.filter((item, i) => listedItems.indexOf(item) !== i))]
  if (repeated.length) warnings.push(`rotate lists ${repeated.join(', ')} more than once`)
  let perTurn: number | undefined
  if (fm.per_turn !== undefined) {
    if (typeof fm.per_turn === 'number' && Number.isInteger(fm.per_turn) && fm.per_turn > 0)
      perTurn = fm.per_turn
    else warnings.push(`per_turn should be a whole number above 0, not ${show(fm.per_turn)}`)
  }
  const turn = fm.turn === undefined || fm.turn === null ? undefined : show(fm.turn).trim()
  return { items, ...(perTurn !== undefined && { perTurn }), ...(turn && { turn }) }
}

/**
 * Reads a chore from parsed frontmatter. Only `every` is fatal; anything else that is malformed
 * becomes a warning and is left in the note untouched.
 */
export function parseChore(path: string, name: string, fm: Record<string, unknown>): ParseResult {
  const every = parseEvery(fm.every)
  if (!every)
    return {
      ok: false,
      problems: [
        fm.every === undefined
          ? 'every is missing (e.g. every: 2w)'
          : `every should look like 2w, 3m or 1y, not ${show(fm.every)}`,
      ],
    }

  const warnings: string[] = []
  const anchor: Anchor = isAnchor(fm.anchor)
    ? fm.anchor
    : fm.anchor === undefined && (fm.days ?? fm.day ?? fm.day_of_month) !== undefined
      ? 'calendar'
      : 'done'
  if (fm.anchor !== undefined && !isAnchor(fm.anchor))
    warnings.push(`anchor should be done or calendar, not ${show(fm.anchor)}`)

  const schedule: Schedule =
    anchor === 'calendar' ? calendarSchedule(every, fm, warnings) : { anchor: 'done' }

  let keep: number | undefined
  if (fm.keep !== undefined) {
    if (typeof fm.keep === 'number' && Number.isInteger(fm.keep) && fm.keep > 0) keep = fm.keep
    else warnings.push(`keep should be a whole number, not ${show(fm.keep)}`)
  }

  let early: boolean | undefined
  if (fm.early !== undefined) {
    if (typeof fm.early === 'boolean') early = fm.early
    else warnings.push(`early should be true or false, not ${show(fm.early)}`)
  }

  let dueOnHoliday: boolean | undefined
  if (fm.due_on_holiday !== undefined) {
    if (typeof fm.due_on_holiday === 'boolean') dueOnHoliday = fm.due_on_holiday
    else warnings.push(`due_on_holiday should be true or false, not ${show(fm.due_on_holiday)}`)
  }

  let snoozedUntil: Day | undefined
  if (fm.snoozed_until !== undefined && fm.snoozed_until !== null) {
    const d = toDay(fm.snoozed_until)
    if (d === null)
      warnings.push(`snoozed_until isn't a YYYY-MM-DD date: ${show(fm.snoozed_until)}`)
    else snoozedUntil = d
  }

  const done = parseDates('done', fm.done, warnings)
  const skipped = parseDates('skipped', fm.skipped, warnings)
  const rotation = parseRotation(fm, warnings)

  return {
    ok: true,
    chore: {
      path,
      name,
      every,
      schedule,
      ...(keep !== undefined && { keep }),
      ...(early !== undefined && { early }),
      ...(dueOnHoliday !== undefined && { dueOnHoliday }),
      done: done.days,
      skipped: skipped.days,
      ...(snoozedUntil !== undefined && { snoozedUntil }),
      ...(rotation && { rotation }),
      unreadable: { done: done.unreadable, skipped: skipped.unreadable },
      warnings,
    },
  }
}

/** What the index keeps for a note: null unless it is a `type: chore` note inside `folder`. */
export function readChoreNote(
  path: string,
  name: string,
  fm: Record<string, unknown> | undefined,
  folder: string,
): ParseResult | null {
  if (!isInFolder(path, folder) || !isChoreFrontmatter(fm)) return null
  return parseChore(path, name, fm)
}
