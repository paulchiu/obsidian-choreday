import { describe, expect, expectTypeOf, it } from 'vitest'
import { toIso } from '../../src/domain/day'
import {
  averageGap,
  derive,
  keepsDone,
  markDone,
  markSkipped,
  nextWeekend,
  removeEntry,
  scaledSnooze,
  snooze,
  snoozeOptions,
  sortGroup,
  trimHistory,
  type Derived,
  type Group,
} from '../../src/domain/schedule'
import type { Chore } from '../../src/domain/chore'
import { TODAY, chore, d } from './helpers'

describe('derive', () => {
  it('puts a never-done chore in Needs doing, due today', () => {
    const x = derive(chore(), TODAY)
    expect(x).toMatchObject({ neverDone: true, due: TODAY, group: 'needs', ratio: Infinity })
  })

  it('counts from the last done date', () => {
    const x = derive(chore({ done: [d('2026-09-02'), d('2026-08-01')] }), TODAY)
    expect(toIso(x.due)).toBe('2026-09-30')
    expect(x.group).toBe('needs')
    expect(x.ratio).toBeCloseTo(38 / 28)
  })

  it('treats a later skip as the start of the next cycle', () => {
    const x = derive(chore({ done: [d('2026-09-02')], skipped: [d('2026-10-10')] }), TODAY)
    expect(toIso(x.due)).toBe('2026-11-07')
    expect(x.group).toBe('later')
  })

  it('groups by how soon a chore is due', () => {
    const coming = derive(chore({ done: [d('2026-09-20')] }), TODAY)
    expect(toIso(coming.due)).toBe('2026-10-18')
    expect(coming.group).toBe('coming')
  })

  it('moves a snoozed chore to Coming up until the snooze ends', () => {
    const c = chore({ done: [d('2026-09-02')], snoozedUntil: d('2026-10-17') })
    expect(derive(c, TODAY)).toMatchObject({ snoozed: true, group: 'coming' })
    expect(derive(c, d('2026-10-17'))).toMatchObject({ snoozed: false, group: 'needs' })
  })

  it('finds the next slot for a calendar chore', () => {
    const bins = chore({ every: { n: 1, unit: 'w' }, schedule: { anchor: 'calendar', days: [2] } })
    expect(toIso(derive(bins, TODAY).due)).toBe('2026-10-13')
    const doneTuesday = { ...bins, done: [d('2026-10-06')] }
    expect(toIso(derive(doneTuesday, TODAY).due)).toBe('2026-10-13')
    const late = { ...bins, done: [d('2026-09-29')] }
    expect(toIso(derive(late, TODAY).due)).toBe('2026-10-06')
  })

  it('spaces calendar slots by the week count', () => {
    const fortnightly = chore({
      every: { n: 2, unit: 'w' },
      schedule: { anchor: 'calendar', days: [2] },
      done: [d('2026-10-06')],
    })
    expect(toIso(derive(fortnightly, TODAY).due)).toBe('2026-10-20')
  })
})

const missedDays = (x: Derived) =>
  x.slots.filter((s) => s.outcome === 'missed').map((s) => toIso(s.slot))

describe('derive on holiday', () => {
  /** Ten days, Tuesday 27 October to Thursday 5 November. */
  const away = [{ start: d('2026-10-27'), end: d('2026-11-05') }]

  it('falls due as far after the holiday as the chore would have been into it', () => {
    const c = chore({ done: [d('2026-10-01')] })
    expect(toIso(derive(c, TODAY, true, away).due)).toBe('2026-11-08')
  })

  it('moves a chore due after the holiday out by its length', () => {
    const c = chore({ done: [d('2026-10-10')] })
    expect(toIso(derive(c, TODAY, true, away).due)).toBe('2026-11-17')
  })

  it('keeps a chore that was already late as late as it was when the holiday began', () => {
    const late = chore({ done: [d('2026-09-01')] })
    const lateness = (on: string): number => d(on) - derive(late, d(on), true, away).due
    expect([lateness('2026-10-26'), lateness('2026-11-03'), lateness('2026-11-08')]).toEqual([
      27, 27, 30,
    ])
  })

  it('leaves the holiday out of how far through its cycle a chore is', () => {
    const c = chore({ done: [d('2026-10-20')] })
    expect(derive(c, d('2026-11-08'), true, away).ratio).toBeCloseTo(9 / 28)
  })

  it("excuses a weekday chore's days during the holiday and makes it due on its first day back", () => {
    const bins = chore({
      every: { n: 1, unit: 'w' },
      schedule: { anchor: 'calendar', days: [2] },
      done: [d('2026-10-20')],
    })
    const x = derive(bins, d('2026-11-08'), true, away)
    expect({ due: toIso(x.due), missed: x.slots.filter((s) => s.outcome === 'missed') }).toEqual({
      due: '2026-11-10',
      missed: [],
    })
  })

  it('keeps a weekday chore due on holiday due on its days while away', () => {
    const bins = chore({
      every: { n: 1, unit: 'w' },
      schedule: { anchor: 'calendar', days: [2] },
      dueOnHoliday: true,
      done: [d('2026-10-20')],
    })
    const x = derive(bins, d('2026-11-04'), true, away)
    expect({ due: toIso(x.due), missed: missedDays(x), group: x.group }).toEqual({
      due: '2026-11-03',
      missed: ['2026-10-27'],
      group: 'needs',
    })
  })

  it('keeps a monthly chore due on holiday due on its day of the month while away', () => {
    const rent = chore({
      every: { n: 1, unit: 'm' },
      schedule: { anchor: 'calendar', dayOfMonth: 1 },
      dueOnHoliday: true,
      done: [d('2026-10-01')],
    })
    const x = derive(rent, d('2026-11-04'), true, away)
    expect({ due: toIso(x.due), group: x.group }).toEqual({ due: '2026-11-01', group: 'needs' })
  })

  it('still pauses a chore counted from its last done date that says due_on_holiday', () => {
    const c = chore({ done: [d('2026-10-01')], dueOnHoliday: true })
    expect(toIso(derive(c, TODAY, true, away).due)).toBe('2026-11-08')
  })

  it('moves a weekday chore missed before the holiday to its first day back, while away and after', () => {
    const bins = chore({
      every: { n: 1, unit: 'w' },
      schedule: { anchor: 'calendar', days: [2] },
      done: [d('2026-10-13')],
    })
    const on = (day: string) => {
      const x = derive(bins, d(day), true, away)
      return {
        due: toIso(x.due),
        missed: x.slots.filter((s) => s.outcome === 'missed').map((s) => toIso(s.slot)),
      }
    }
    const back = { due: '2026-11-10', missed: ['2026-10-20'] }
    expect([on('2026-10-30'), on('2026-11-06')]).toEqual([back, back])
  })

  it('skips a weekday chore on its first day back, not a day it had on holiday', () => {
    const bins = chore({
      every: { n: 1, unit: 'w' },
      schedule: { anchor: 'calendar', days: [2] },
      done: [d('2026-10-20')],
    })
    expect(markSkipped(bins, d('2026-11-08'), 12, true, away).skipped.map(toIso)).toEqual([
      '2026-11-10',
    ])
  })

  describe('with a Thursday on holiday in each of two holidays a week apart', () => {
    /** Monday 23 to Thursday 26 November, and Tuesday 1 to Friday 4 December. */
    const twoAway = [
      { start: d('2026-11-23'), end: d('2026-11-26') },
      { start: d('2026-12-01'), end: d('2026-12-04') },
    ]
    /** Done each Thursday, then on the Friday after the first holiday. */
    const bins = chore({
      every: { n: 1, unit: 'w' },
      schedule: { anchor: 'calendar', days: [4] },
      done: [d('2026-11-27'), d('2026-11-19'), d('2026-11-12')],
    })

    it('is due on the first Thursday back when ticked the day after the first', () => {
      expect(toIso(derive(bins, d('2026-12-10'), true, twoAway).due)).toBe('2026-12-10')
    })

    it('is due the next Thursday once ticked on the first Thursday back', () => {
      const ticked = markDone(bins, d('2026-12-10'), 12)
      expect(toIso(derive(ticked, d('2026-12-10'), true, twoAway).due)).toBe('2026-12-17')
    })

    it('fills no later Thursday on the strip with the tick the day after the first', () => {
      const x = derive(bins, d('2026-12-10'), true, twoAway)
      expect(x.slots.map((s) => [toIso(s.slot), s.outcome])).toEqual([
        ['2026-11-12', 'done'],
        ['2026-11-19', 'done'],
      ])
    })

    it('counts an early tick the day before the first Thursday back for that Thursday', () => {
      const early = { ...bins, done: [d('2026-12-09'), ...bins.done] }
      expect(toIso(derive(early, d('2026-12-09'), true, twoAway).due)).toBe('2026-12-17')
    })

    it('counts a tick made on a Thursday on holiday for that Thursday', () => {
      const onTheDay = { ...bins, done: [d('2026-12-03'), ...bins.done] }
      expect(toIso(derive(onTheDay, d('2026-12-10'), true, twoAway).due)).toBe('2026-12-10')
    })
  })

  it('counts a tick the day after a Thursday on holiday for that Thursday', () => {
    const bins = chore({
      every: { n: 1, unit: 'w' },
      schedule: { anchor: 'calendar', days: [4] },
      done: [d('2026-11-27'), d('2026-11-19')],
    })
    const thursdayAway = [{ start: d('2026-11-23'), end: d('2026-11-26') }]
    expect(toIso(derive(bins, d('2026-12-03'), true, thursdayAway).due)).toBe('2026-12-03')
  })

  it('counts only the holiday days left after a tick made while away', () => {
    const c = chore({ done: [d('2026-10-29')] })
    expect(toIso(derive(c, TODAY, true, away).due)).toBe('2026-12-03')
  })

  it('moves a chore due on the first day of the holiday out by its length', () => {
    const c = chore({ done: [d('2026-09-29')] })
    expect(toIso(derive(c, TODAY, true, away).due)).toBe('2026-11-06')
  })

  it('leaves out only the holiday days after a tick made while away from how far through it is', () => {
    const c = chore({ done: [d('2026-10-29')] })
    expect(derive(c, d('2026-11-08'), true, away).ratio).toBeCloseTo(3 / 28)
  })

  it('leaves a chore due before the holiday where it was', () => {
    const c = chore({ done: [d('2026-09-25')] })
    expect(toIso(derive(c, TODAY, true, away).due)).toBe('2026-10-23')
  })
})

describe('derive for a set-day chore after a holiday', () => {
  /** Done every Thursday up to Thursday 3 December. */
  const bins = chore({
    every: { n: 1, unit: 'w' },
    schedule: { anchor: 'calendar', days: [4] },
    done: [d('2026-12-03'), d('2026-11-26'), d('2026-11-19')],
  })

  it.each([
    ['a weekend', '2026-12-05', '2026-12-06', '2026-12-10'],
    ['a Tuesday to Saturday holiday', '2026-12-08', '2026-12-12', '2026-12-17'],
    ['a holiday over one Thursday', '2026-12-05', '2026-12-16', '2026-12-17'],
    ['a holiday over two Thursdays', '2026-12-04', '2026-12-22', '2026-12-24'],
  ])('is due on the first Thursday back after %s', (_, start, end, firstBack) => {
    const away = [{ start: d(start), end: d(end) }]
    expect(toIso(derive(bins, d(end) + 1, true, away).due)).toBe(firstBack)
  })

  it('is due on each Thursday after the first one back', () => {
    const away = [{ start: d('2026-12-04'), end: d('2026-12-22') }]
    const once = markDone(bins, d('2026-12-24'), 12)
    const twice = markDone(once, d('2026-12-31'), 12)
    expect([
      toIso(derive(once, d('2026-12-25'), true, away).due),
      toIso(derive(twice, d('2027-01-01'), true, away).due),
    ]).toEqual(['2026-12-31', '2027-01-07'])
  })

  it('is due on its first on-week Thursday back when it runs every two weeks', () => {
    const fortnightly = {
      ...bins,
      every: { n: 2, unit: 'w' as const },
      done: [d('2026-12-03'), d('2026-11-19'), d('2026-11-05')],
    }
    const away = [{ start: d('2026-12-05'), end: d('2026-12-21') }]
    expect(toIso(derive(fortnightly, d('2026-12-22'), true, away).due)).toBe('2026-12-31')
  })

  describe('with the Thursday before a Friday to Sunday holiday missed', () => {
    const away = [{ start: d('2026-12-11'), end: d('2026-12-13') }]
    /** Ticked early on the Wednesday night before the first Thursday back. */
    const early = { ...bins, done: [d('2026-12-16'), ...bins.done] }

    it('counts an early tick the night before the first Thursday back for that Thursday', () => {
      expect(toIso(derive(early, d('2026-12-16'), true, away).due)).toBe('2026-12-24')
    })

    it('shows the Thursday before the holiday as missed and the first one back as done', () => {
      const x = derive(early, d('2026-12-16'), true, away)
      expect(x.slots.slice(-2).map((s) => [toIso(s.slot), s.outcome])).toEqual([
        ['2026-12-10', 'missed'],
        ['2026-12-17', 'done'],
      ])
    })

    it('counts a Tuesday tick two days before the first Thursday back for the missed one', () => {
      const tuesday = { ...bins, done: [d('2026-12-15'), ...bins.done] }
      expect(toIso(derive(tuesday, d('2026-12-15'), true, away).due)).toBe('2026-12-17')
    })

    it('counts the Wednesday tick for the first Thursday back after a one-day holiday', () => {
      const oneDay = [{ start: d('2026-12-11'), end: d('2026-12-11') }]
      expect(toIso(derive(early, d('2026-12-16'), true, oneDay).due)).toBe('2026-12-24')
    })

    it('counts the same tick for the missed Thursday when early ticks are off', () => {
      expect(toIso(derive(early, d('2026-12-16'), false, away).due)).toBe('2026-12-17')
    })

    it('counts a Monday tick after the holiday for the missed Thursday, not the first one back', () => {
      const monday = { ...bins, done: [d('2026-12-14'), ...bins.done] }
      expect(toIso(derive(monday, d('2026-12-14'), true, away).due)).toBe('2026-12-17')
    })

    it('counts the same tick for the missed Thursday with no holiday', () => {
      expect(toIso(derive(early, d('2026-12-16'), true, []).due)).toBe('2026-12-17')
    })
  })

  it('does not count a tick on a set day on holiday for the first one back', () => {
    const twiceWeekly = {
      ...bins,
      schedule: { anchor: 'calendar' as const, days: [3, 4] },
      done: [d('2026-12-16'), d('2026-12-09'), d('2026-12-03'), d('2026-12-02')],
    }
    const away = [{ start: d('2026-12-11'), end: d('2026-12-16') }]
    expect(toIso(derive(twiceWeekly, d('2026-12-16'), true, away).due)).toBe('2026-12-17')
  })

  it('counts a tick nearer a Thursday on holiday for that Thursday, not the first one back', () => {
    const away = [{ start: d('2026-12-11'), end: d('2026-12-20') }]
    const whileAway = { ...bins, done: [d('2026-12-19'), ...bins.done] }
    expect(toIso(derive(whileAway, d('2026-12-21'), true, away).due)).toBe('2026-12-24')
  })

  it('counts a late tick on the first day away for the Thursday before', () => {
    const away = [{ start: d('2026-12-12'), end: d('2026-12-13') }]
    const late = { ...bins, done: [d('2026-12-12'), ...bins.done] }
    expect(toIso(derive(late, d('2026-12-14'), true, away).due)).toBe('2026-12-17')
  })
})

describe('derive on set days', () => {
  const gym = (overrides: Partial<Chore> = {}) =>
    chore({
      every: { n: 1, unit: 'w' },
      schedule: { anchor: 'calendar', days: [1, 3, 5] },
      ...overrides,
    })
  const due = (c: Chore, today = TODAY) => toIso(derive(c, today).due)

  it('is due on the next chosen weekday after the last tick', () => {
    expect(due(gym({ done: [d('2026-10-05')] }), d('2026-10-06'))).toBe('2026-10-07')
    expect(due(gym({ done: [d('2026-10-09')] }))).toBe('2026-10-12')
  })

  it('repeats the chosen days only in every nth Monday-start week', () => {
    const fortnightly = gym({
      every: { n: 2, unit: 'w' },
      schedule: { anchor: 'calendar', days: [1, 4] },
    })
    expect(due({ ...fortnightly, done: [d('2026-09-28')] }, d('2026-09-29'))).toBe('2026-10-01')
    expect(due({ ...fortnightly, done: [d('2026-10-01'), d('2026-09-28')] })).toBe('2026-10-12')
  })

  it('makes the latest missed day due and lists the earlier ones as missed', () => {
    const x = derive(gym({ done: [d('2026-10-05')] }), TODAY)
    expect(toIso(x.due)).toBe('2026-10-09')
    expect(missedDays(x)).toEqual(['2026-10-07'])
    expect(x.group).toBe('needs')
  })

  it('measures urgency against the average gap between chosen days', () => {
    expect(derive(gym({ done: [d('2026-10-05')] }), TODAY).ratio).toBeCloseTo(1 + 3 / 7)
    expect(derive(gym({ done: [d('2026-10-09')] }), TODAY).ratio).toBeCloseTo(1 - 6 / 7)
  })

  it('applies the same rule to one weekday', () => {
    const bins = chore({ every: { n: 1, unit: 'w' }, schedule: { anchor: 'calendar', days: [2] } })
    const x = derive({ ...bins, done: [d('2026-09-22')] }, TODAY)
    expect(toIso(x.due)).toBe('2026-10-06')
    expect(missedDays(x)).toEqual(['2026-09-29'])
  })

  it('counts an early tick for the next open day when early ticks count', () => {
    const early = gym({ done: [d('2026-10-06'), d('2026-10-05')] })
    expect(due(early, d('2026-10-06'))).toBe('2026-10-09')
    const twoEarly = gym({ done: [d('2026-10-07'), d('2026-10-06'), d('2026-10-05')] })
    expect(due(twoEarly, d('2026-10-07'))).toBe('2026-10-12')
  })

  it('counts an early tick ten days before a fortnightly day for that day', () => {
    const fortnightly = chore({
      every: { n: 2, unit: 'w' },
      schedule: { anchor: 'calendar', days: [4] },
      done: [d('2026-11-16'), d('2026-11-12')],
    })
    expect(due(fortnightly, d('2026-11-16'))).toBe('2026-12-10')
  })

  it('counts a second early tick before the same day for nothing more', () => {
    const bins = chore({
      every: { n: 1, unit: 'w' },
      schedule: { anchor: 'calendar', days: [4] },
      done: [d('2026-11-18'), d('2026-11-17'), d('2026-11-12')],
    })
    expect(due(bins, d('2026-11-19'))).toBe('2026-11-26')
  })

  it('counts only days after a tick when early ticks do not count', () => {
    const early = gym({ done: [d('2026-10-06'), d('2026-10-05')] })
    expect(toIso(derive(early, d('2026-10-06'), false).due)).toBe('2026-10-07')
  })

  it('counts an oldest tick for the day on or before it when early ticks do not count', () => {
    const bins = chore({ every: { n: 1, unit: 'w' }, schedule: { anchor: 'calendar', days: [4] } })
    const firstWednesdayNight = { ...bins, done: [d('2026-10-07')] }
    const x = derive(firstWednesdayNight, d('2026-10-07'), false)
    expect(toIso(x.due)).toBe('2026-10-08')
    expect(x.slots.map((s) => [toIso(s.slot), s.outcome])).toEqual([['2026-10-01', 'done']])
  })

  it('lets a chore override the early ticks setting', () => {
    const tickedTuesday = gym({ done: [d('2026-10-06'), d('2026-10-05')] })
    const today = d('2026-10-06')
    expect(toIso(derive({ ...tickedTuesday, early: false }, today, true).due)).toBe('2026-10-07')
    expect(toIso(derive({ ...tickedTuesday, early: true }, today, false).due)).toBe('2026-10-09')
    const skipped = markSkipped({ ...tickedTuesday, early: false }, today, 12, true)
    expect(skipped.skipped.map(toIso)).toEqual(['2026-10-07'])
  })

  it('counts an oldest tick done late for the day it was late for', () => {
    const pillowcase = gym({ schedule: { anchor: 'calendar', days: [0, 3] } })
    const lateThenOnTime = {
      ...pillowcase,
      done: [d('2026-10-07'), d('2026-10-05'), d('2026-10-01')],
    }
    const sunday = derive(lateThenOnTime, d('2026-10-11'))
    expect(toIso(sunday.due)).toBe('2026-10-11')
    expect(sunday.group).toBe('needs')
  })

  it('counts an oldest tick midway between days for the earlier one', () => {
    const pillowcase = gym({
      schedule: { anchor: 'calendar', days: [0, 3] },
      done: [d('2026-10-02')],
    })
    expect(due(pillowcase, d('2026-10-02'))).toBe('2026-10-04')
  })

  it('lets the bins go out the night before', () => {
    const bins = chore({ every: { n: 1, unit: 'w' }, schedule: { anchor: 'calendar', days: [4] } })
    const wednesdayNight = { ...bins, done: [d('2026-10-07'), d('2026-10-01')] }
    expect(due(wednesdayNight, d('2026-10-07'))).toBe('2026-10-15')
    const firstWednesdayNight = { ...bins, done: [d('2026-10-07')] }
    expect(due(firstWednesdayNight, d('2026-10-07'))).toBe('2026-10-15')
  })

  it('keeps the on-weeks once trimming drops the oldest ticks', () => {
    const fortnightly = gym({
      every: { n: 2, unit: 'w' },
      schedule: { anchor: 'calendar', days: [1, 4] },
    })
    const ticks = ['2026-10-01', '2026-09-28', '2026-09-22', '2026-09-17', '2026-09-14'].map(d)
    const today = d('2026-10-03')
    expect(toIso(derive({ ...fortnightly, done: ticks }, today, false).due)).toBe('2026-10-12')
    const trimmed = { ...fortnightly, done: ticks.slice(0, 3) }
    expect(toIso(derive(trimmed, today, false).due)).toBe('2026-10-12')
  })

  it('knows the scheduled day after the due one', () => {
    expect(toIso(derive(gym({ done: [d('2026-10-09')] }), TODAY).following!)).toBe('2026-10-14')
  })

  it('starts weeks on Monday, so Sunday ends the on-week', () => {
    const fortnightly = gym({
      every: { n: 2, unit: 'w' },
      schedule: { anchor: 'calendar', days: [0, 1] },
    })
    expect(due({ ...fortnightly, done: [d('2026-09-28')] }, d('2026-09-29'))).toBe('2026-10-04')
  })

  it('keeps the on-weeks when a tick lands in an off week', () => {
    const fortnightly = gym({
      every: { n: 2, unit: 'w' },
      schedule: { anchor: 'calendar', days: [1, 4] },
    })
    const lateTuesday = { ...fortnightly, done: [d('2026-09-22'), d('2026-09-14')] }
    expect(due(lateTuesday, d('2026-09-23'))).toBe('2026-09-28')
  })
})

describe('scaledSnooze', () => {
  it.each([
    [{ n: 1, unit: 'w' } as const, '2 days'],
    [{ n: 2, unit: 'w' } as const, '3 days'],
    [{ n: 4, unit: 'w' } as const, '1 week'],
    [{ n: 2, unit: 'm' } as const, '2 weeks'],
    [{ n: 3, unit: 'm' } as const, '3 weeks'],
    [{ n: 1, unit: 'y' } as const, '1 month'],
  ])('scales %o to %s', (every, label) => {
    expect(scaledSnooze(every).label).toBe(label)
  })
})

describe('nextWeekend', () => {
  it('is the next Saturday, never today', () => {
    expect(toIso(nextWeekend(TODAY))).toBe('2026-10-17')
    expect(toIso(nextWeekend(d('2026-10-08')))).toBe('2026-10-10')
  })
})

describe('averageGap', () => {
  it('leaves holiday days out of the gaps they fall in', () => {
    const c = chore({ done: [d('2026-10-17'), d('2026-10-03'), d('2026-09-26')] })
    const away = [{ start: d('2026-10-04'), end: d('2026-10-10') }]
    expect(averageGap(c, away)).toBe(7)
  })

  it('ignores gaps that span a skip', () => {
    const c = chore({
      done: [d('2026-10-06'), d('2026-09-29'), d('2026-09-15')],
      skipped: [d('2026-09-22')],
    })
    expect(averageGap(c)).toBe(7)
  })

  it('is undefined with fewer than two completions', () => {
    expect(averageGap(chore({ done: [TODAY] }))).toBeUndefined()
  })
})

describe('history writes', () => {
  it('records a completion newest first and clears the snooze', () => {
    const c = chore({ done: [d('2026-09-02')], snoozedUntil: d('2026-10-17') })
    const next = markDone(c, d('2026-10-09'), 12)
    expect(next.done.map(toIso)).toEqual(['2026-10-09', '2026-09-02'])
    expect(next).not.toHaveProperty('snoozedUntil')
  })

  it('does not record the same day twice', () => {
    expect(markDone(chore({ done: [TODAY] }), TODAY, 12).done).toEqual([TODAY])
  })

  it('skips today for after-last-done chores and the next slot for calendar chores', () => {
    expect(markSkipped(chore(), TODAY, 12).skipped).toEqual([TODAY])
    const bins = chore({ every: { n: 1, unit: 'w' }, schedule: { anchor: 'calendar', days: [2] } })
    expect(markSkipped(bins, TODAY, 12).skipped.map(toIso)).toEqual(['2026-10-13'])
  })

  it('clears every missed day with one skip when late', () => {
    const bike = chore({
      every: { n: 1, unit: 'w' },
      schedule: { anchor: 'calendar', days: [1, 2, 3, 4, 5] },
    })
    const skipped = markSkipped({ ...bike, done: [d('2026-10-05')] }, TODAY, 12)
    expect(toIso(derive(skipped, TODAY).due)).toBe('2026-10-12')
  })

  it('skips the day the early ticks setting makes due', () => {
    const gym = chore({
      every: { n: 1, unit: 'w' },
      schedule: { anchor: 'calendar', days: [1, 3, 5] },
    })
    const early = { ...gym, done: [d('2026-10-06'), d('2026-10-05')] }
    expect(markSkipped(early, d('2026-10-06'), 12, false).skipped.map(toIso)).toEqual([
      '2026-10-07',
    ])
  })

  it('trims to the per-chore limit, then the global one, and drops skips outside the window', () => {
    const c = chore({
      done: [d('2026-10-01'), d('2026-09-01'), d('2026-08-01')],
      skipped: [d('2026-09-15'), d('2026-07-15')],
    })
    expect(trimHistory(c, 2)).toMatchObject({
      done: [d('2026-10-01'), d('2026-09-01')],
      skipped: [d('2026-09-15')],
    })
    expect(trimHistory({ ...c, keep: 1 }, 12).done).toEqual([d('2026-10-01')])
  })

  it('snoozes and removes single entries', () => {
    expect(snooze(chore(), TODAY).snoozedUntil).toBe(TODAY)
    const c = chore({ done: [TODAY, d('2026-09-01')], skipped: [d('2026-09-15')] })
    expect(removeEntry(c, 'done', TODAY).done).toEqual([d('2026-09-01')])
    expect(removeEntry(c, 'skip', d('2026-09-15')).skipped).toEqual([])
  })
})

describe('keepsDone', () => {
  const full = chore({ done: [d('2026-10-08'), d('2026-10-01'), d('2026-09-24')] })

  it('keeps a completion newer than the oldest one kept', () => {
    expect(keepsDone(full, d('2026-09-30'), 3)).toBe(true)
  })

  it('drops a completion older than a full window', () => {
    expect(keepsDone(full, d('2026-09-20'), 3)).toBe(false)
  })

  it('keeps an old completion while the history has room', () => {
    expect(keepsDone(full, d('2026-09-20'), 4)).toBe(true)
  })

  it("follows the chore's own keep over the global limit", () => {
    expect(keepsDone({ ...full, keep: 4 }, d('2026-09-20'), 3)).toBe(true)
  })
})

describe('sortGroup', () => {
  /** Derives each chore, checks it really lands in `group`, and returns the sorted names. */
  const sorted = (group: Group, cs: Chore[]): string[] => {
    const rows = cs.map((c) => ({ c, x: derive(c, TODAY) }))
    expect(rows.map((r) => r.x.group)).toEqual(rows.map(() => group))
    return sortGroup(group, rows).map((r) => r.c.name)
  }

  it('orders Needs doing by urgency, not by how long ago it fell due', () => {
    const weekly = chore({ name: 'Weekly', every: { n: 1, unit: 'w' }, done: [d('2026-09-19')] })
    const monthly = chore({ name: 'Monthly', done: [d('2026-08-01')] })
    expect(sorted('needs', [monthly, weekly])).toEqual(['Weekly', 'Monthly'])
  })

  it('orders Later by due date, not by urgency', () => {
    const yearly = chore({ name: 'Yearly', every: { n: 52, unit: 'w' }, done: [d('2026-01-01')] })
    const sixWeekly = chore({
      name: 'Six-weekly',
      every: { n: 6, unit: 'w' },
      done: [d('2026-10-05')],
    })
    expect(sorted('later', [yearly, sixWeekly])).toEqual(['Six-weekly', 'Yearly'])
  })

  it('orders Coming up by when a snoozed chore resurfaces, then by name', () => {
    const overdue = [d('2026-09-01')]
    const mop = chore({ name: 'Mop', done: overdue, snoozedUntil: d('2026-10-20') })
    const zest = chore({ name: 'Zest', done: [d('2026-09-17')] })
    const apron = chore({ name: 'Apron', done: overdue, snoozedUntil: d('2026-10-15') })
    expect(sorted('coming', [mop, zest, apron])).toEqual(['Apron', 'Zest', 'Mop'])
  })

  it('keeps extra row fields with their chore through the sort', () => {
    const weekly = chore({ name: 'Weekly', every: { n: 1, unit: 'w' }, done: [d('2026-09-19')] })
    const monthly = chore({ name: 'Monthly', done: [d('2026-08-01')] })
    const rows = [
      { c: monthly, x: derive(monthly, TODAY), tag: 'm' },
      { c: weekly, x: derive(weekly, TODAY), tag: 'w' },
    ]
    const out = sortGroup('needs', rows)
    expectTypeOf(out).toEqualTypeOf<typeof rows>()
    expect(out.map((r) => r.tag)).toEqual(['w', 'm'])
  })
})

describe('snoozeOptions', () => {
  const iso = (os: { label: string; day: number }[]): [string, string][] =>
    os.map((o) => [o.label, toIso(o.day)])

  it('offers tomorrow, the interval-scaled preset and next weekend for one chore', () => {
    expect(iso(snoozeOptions([{ n: 4, unit: 'w' }], TODAY))).toEqual([
      ['Tomorrow', '2026-10-11'],
      ['1 week', '2026-10-17'],
      ['Next weekend', '2026-10-17'],
    ])
  })

  it('keeps the scaled preset when every chore scales to it', () => {
    const options = snoozeOptions(
      [
        { n: 4, unit: 'w' },
        { n: 3, unit: 'w' },
      ],
      TODAY,
    )
    expect(iso(options)).toEqual([
      ['Tomorrow', '2026-10-11'],
      ['1 week', '2026-10-17'],
      ['Next weekend', '2026-10-17'],
    ])
  })

  it('drops the scaled preset when the chores scale differently', () => {
    const labels = snoozeOptions(
      [
        { n: 4, unit: 'w' },
        { n: 1, unit: 'y' },
      ],
      TODAY,
    ).map((o) => o.label)
    expect(labels).toEqual(['Tomorrow', 'Next weekend'])
  })
})

describe('derive on a day of the month', () => {
  const rent = chore({
    every: { n: 1, unit: 'm' },
    schedule: { anchor: 'calendar', dayOfMonth: 15 },
  })
  const dueOn = (c: Chore, today = TODAY): string => toIso(derive(c, today).due)

  it('falls due on that day of each month, whatever day it was last done', () => {
    expect([
      dueOn(rent),
      dueOn({ ...rent, done: [d('2026-09-16')] }),
      dueOn({ ...rent, done: [d('2026-09-28')] }),
      dueOn({ ...rent, done: [d('2026-08-14')] }),
    ]).toEqual(['2026-10-15', '2026-10-15', '2026-10-15', '2026-09-15'])
  })

  it("falls on a short month's last day when the month has no such date", () => {
    const endOfMonth = { ...rent, schedule: { anchor: 'calendar', dayOfMonth: 31 } } as const
    expect([
      dueOn({ ...endOfMonth, done: [d('2027-01-31')] }, d('2027-02-10')),
      dueOn({ ...endOfMonth, done: [d('2027-02-28')] }, d('2027-03-10')),
      dueOn({ ...endOfMonth, done: [d('2027-03-31')] }, d('2027-04-10')),
    ]).toEqual(['2027-02-28', '2027-03-31', '2027-04-30'])
  })

  it('keeps every third month on the months whose day the ticks land nearest, on or off the day', () => {
    const quarterly = { ...rent, every: { n: 3, unit: 'm' } } as const
    const done = [d('2026-07-16'), d('2026-04-18'), d('2026-01-17')]
    expect([
      dueOn({ ...quarterly, done }),
      dueOn({ ...quarterly, done: done.slice(0, 1) }),
      dueOn({ ...quarterly, done: [d('2026-08-20')] }),
    ]).toEqual(['2026-10-15', '2026-10-15', '2026-11-15'])
  })

  it('measures how late it is in months from the due day', () => {
    const x = derive({ ...rent, done: [d('2026-09-15')] }, d('2026-10-20'))
    expect(x.group).toBe('needs')
    expect(x.ratio).toBeCloseTo(1 + 5 / 30.44)
  })

  it('falls on that day of every few months', () => {
    const quarterly = { ...rent, every: { n: 3, unit: 'm' } } as const
    expect([
      dueOn({ ...quarterly, done: [d('2026-08-15')] }),
      dueOn({ ...quarterly, done: [d('2026-08-15'), d('2026-11-15')] }, d('2026-11-20')),
    ]).toEqual(['2026-11-15', '2027-02-15'])
  })
})
