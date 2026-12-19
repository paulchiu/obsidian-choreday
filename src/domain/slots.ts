import type { CalendarOn } from './chore'
import {
  addMonths,
  dateOf,
  daysInMonth,
  firstOfMonth,
  monthIndex,
  mod,
  weekday,
  weekOf,
  type Day,
} from './day'

/**
 * The days a calendar chore falls on: its weekdays in every `n`th Monday-start week, or its day of the
 * month in every `n`th month, counted from the week or month numbered `phase`.
 */
export type SlotPattern = CalendarOn & { n: number; phase: number }

const fallsOn = (on: CalendarOn, d: Day): boolean =>
  'days' in on
    ? on.days.includes(weekday(d))
    : dateOf(d) === Math.min(on.dayOfMonth, daysInMonth(d))

const periodOf = (on: CalendarOn, d: Day): number => ('days' in on ? weekOf(d) : monthIndex(d))

export const isSlot = (p: SlotPattern, d: Day): boolean =>
  fallsOn(p, d) && mod(periodOf(p, d) - p.phase, p.n) === 0

/** The first slot strictly after `d`. */
export function slotAfter(p: SlotPattern, d: Day): Day {
  let s = d + 1
  while (!isSlot(p, s)) s++
  return s
}

/** The latest slot on or before `d`. */
export function slotOnOrBefore(p: SlotPattern, d: Day): Day {
  let s = d
  while (!isSlot(p, s)) s--
  return s
}

/**
 * The week or month a tick counts towards when anchoring the pattern: a tick's week when it is on a
 * chosen weekday, or the month whose day it lands nearest, since monthly ticks rarely land on it.
 */
function tickPeriod(on: CalendarOn, t: Day): number | undefined {
  if ('days' in on) return on.days.includes(weekday(t)) ? weekOf(t) : undefined
  const near = [-1, 0, 1].map((k) => {
    const first = addMonths(firstOfMonth(t), k)
    return first + Math.min(on.dayOfMonth, daysInMonth(first)) - 1
  })
  return monthIndex(near.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a)))
}

/**
 * Anchors the on-weeks (or on-months) on the phase most ticks share, by `tickPeriod` (the newest one
 * breaks a tie), so neither a late tick in an off week nor trimming the oldest ticks moves them. With
 * no such tick, the period of the first chosen day on or after the oldest tick (or `today`) is on.
 */
export function patternFor(
  on: CalendarOn,
  n: number,
  ticks: readonly Day[],
  today: Day,
): SlotPattern {
  const counts = new Map<number, number>()
  let best: number | undefined
  let bestCount = 0
  for (const t of [...ticks].sort((a, b) => a - b)) {
    const period = tickPeriod(on, t)
    if (period === undefined) continue
    const phase = mod(period, n)
    const count = (counts.get(phase) ?? 0) + 1
    counts.set(phase, count)
    if (count >= bestCount) {
      best = phase
      bestCount = count
    }
  }
  if (best !== undefined) return { ...on, n, phase: best }
  let first = ticks.length ? Math.min(...ticks) : today
  while (!fallsOn(on, first)) first++
  return { ...on, n, phase: periodOf(on, first) }
}
