import { describe, expect, it } from 'vitest'
import type { Chore } from '../../../src/domain/chore'
import { derive, markDone } from '../../../src/domain/schedule'
import { rowModel, type RowSelect, type RowState } from '../../../src/ui/model/row-model'
import { TODAY, chore, d } from '../../domain/helpers'

const resting: RowState = { expanded: false, justDone: false }
const model = (c: Chore, state: Partial<RowState> = {}) =>
  rowModel(c, derive(c, TODAY), TODAY, { ...resting, ...state }, [])

const picking = (selected: boolean): RowSelect => ({ mode: 'on', selected, toggle: () => {} })

/** Every four weeks, done two weeks before Saturday 10 Oct, so due Saturday 24 Oct. */
const halfway = chore({ done: [d('2026-09-26')] })
/** Every four weeks, last done 2 Sep, so due Wednesday 30 Sep. */
const overdue = chore({ done: [d('2026-09-02')] })
/** Never done, with a skip on Thursday 8 Oct, so due Thursday 5 Nov. */
const skippedNeverDone = chore({ skipped: [d('2026-10-08')] })

describe('rowModel', () => {
  it('shows a chore that is on track', () => {
    expect(model(halfway)).toEqual({
      classes: ['cd-row'],
      open: false,
      check: { checked: false, tooltip: 'Done today' },
      meta: { every: 'every 4 weeks', last: '2 weeks ago', lastTooltip: 'Sat 26 Sep' },
      pill: { long: 'in 2 weeks', short: '2w', tone: 'none', tooltip: 'Due Sat 24 Oct' },
      bar: { tone: 'ok', fillPct: 50, faded: false },
      expandable: true,
      menu: true,
    })
  })

  describe('tones', () => {
    it.each<[string, string, string, Chore]>([
      ['overdue', 'bad', 'bad', overdue],
      ['due today', 'warn', 'warn', chore({ done: [d('2026-09-12')] })],
      ['due tomorrow', 'ok', 'none', chore({ done: [d('2026-09-13')] })],
      ['never done and due', 'bad', 'bad', chore()],
      ['never done but not due yet', 'ok', 'none', skippedNeverDone],
      ['snoozed while overdue', 'bad', 'warn', { ...overdue, snoozedUntil: d('2026-10-14') }],
      ['snoozed while on track', 'ok', 'warn', { ...halfway, snoozedUntil: d('2026-10-12') }],
      ['snoozed and never done', 'bad', 'warn', chore({ snoozedUntil: d('2026-10-14') })],
    ])('%s: bar is %s, pill is %s', (_, bar, pill, c) => {
      const m = model(c)
      expect(m.bar.tone).toBe(bar)
      expect(m.pill.tone).toBe(pill)
    })

    it('fades the bar only while snoozed', () => {
      expect(model({ ...overdue, snoozedUntil: d('2026-10-14') }).bar.faded).toBe(true)
      expect(model(overdue).bar.faded).toBe(false)
      expect(model({ ...overdue, snoozedUntil: d('2026-10-09') }).bar.faded).toBe(false)
    })
  })

  describe('bar fill', () => {
    it.each<[string, Chore, number]>([
      ['never done', chore(), 100],
      ['overdue', overdue, 100],
      ['done today', chore({ done: [TODAY] }), 0],
      ['done on a future date', chore({ done: [d('2026-10-12')] }), 0],
      ['a quarter through', chore({ done: [d('2026-10-03')] }), 25],
    ])('%s fills %s%%', (_, c, pct) => {
      expect(model(c).bar.fillPct).toBe(pct)
    })
  })

  describe('pill tooltip', () => {
    it('gives the due date', () => {
      expect(model(overdue).pill.tooltip).toBe('Due Wed 30 Sep')
    })

    it('adds the snooze date while snoozed', () => {
      expect(model({ ...overdue, snoozedUntil: d('2026-10-14') }).pill).toEqual({
        long: 'snoozed till Wed',
        short: 'zz Wed',
        tone: 'warn',
        tooltip: 'Due Wed 30 Sep, hidden until Wed 14 Oct',
      })
    })

    it('drops the snooze date once the snooze has passed', () => {
      expect(model({ ...overdue, snoozedUntil: d('2026-10-09') }).pill.tooltip).toBe(
        'Due Wed 30 Sep',
      )
    })

    it('gives a never-done chore its due date once it is in the future', () => {
      expect(model(skippedNeverDone).pill.tooltip).toBe('Due Thu 5 Nov')
    })

    it('gives a never-done chore that is due its due date', () => {
      expect(model(chore()).pill.tooltip).toBe('Due Sat 10 Oct')
    })

    it('adds the snooze date to a never-done chore while snoozed', () => {
      expect(model(chore({ snoozedUntil: d('2026-10-14') })).pill).toEqual({
        long: 'snoozed till Wed',
        short: 'zz Wed',
        tone: 'warn',
        tooltip: 'Due Sat 10 Oct, hidden until Wed 14 Oct',
      })
    })
  })

  describe('meta and warnings', () => {
    it('has no last-done tooltip for a never-done chore', () => {
      expect(model(chore()).meta).toEqual({ every: 'every 4 weeks', last: 'never done' })
    })

    it('joins warnings one per line', () => {
      expect(model(chore({ warnings: ['Bad keep', 'Bad early'] })).warning).toBe(
        'Bad keep\nBad early',
      )
    })

    it('has no warning when there are none', () => {
      expect(model(halfway)).not.toHaveProperty('warning')
    })
  })

  describe('state', () => {
    it('opens when expanded or always open', () => {
      expect(model(halfway, { expanded: true })).toMatchObject({
        classes: ['cd-row', 'is-open'],
        open: true,
      })
      expect(model(halfway, { alwaysOpen: true })).toMatchObject({
        classes: ['cd-row', 'is-open'],
        open: true,
      })
    })

    it('shows a row ticked a moment ago as checked', () => {
      expect(model(halfway, { justDone: true })).toMatchObject({
        classes: ['cd-row', 'is-done-now'],
        check: { checked: true, tooltip: 'Done today' },
      })
    })

    it('selects instead of expanding or opening the menu while picking', () => {
      expect(model(halfway, { select: picking(true) })).toMatchObject({
        classes: ['cd-row', 'is-picking', 'is-selected'],
        check: { checked: true, tooltip: 'Select' },
        expandable: false,
        menu: false,
      })
    })

    it("hands a picking row its selection's toggle", () => {
      const toggle = (): void => {}
      expect(model(halfway, { select: { mode: 'on', selected: false, toggle } }).toggle).toBe(
        toggle,
      )
    })

    it('has no toggle while not picking', () => {
      expect(model(halfway, { select: { mode: 'off', start: () => {} } })).not.toHaveProperty(
        'toggle',
      )
    })

    it('checks a picking row by its selection, not its tick', () => {
      expect(model(halfway, { select: picking(false), justDone: true })).toMatchObject({
        classes: ['cd-row', 'is-done-now', 'is-picking'],
        check: { checked: false, tooltip: 'Select' },
      })
    })

    it('expands and opens the menu while not picking', () => {
      expect(model(halfway, { select: { mode: 'off', start: () => {} } })).toMatchObject({
        expandable: true,
        menu: true,
      })
    })

    it('keeps the menu on a row that does not expand', () => {
      expect(model(halfway, { expandable: false })).toMatchObject({
        expandable: false,
        menu: true,
      })
    })
  })
})

describe('a rotating chore', () => {
  const items = ['Britta', 'Outside jug', 'Fridge jug', 'Sodastream', 'Fridge ice']
  const rotating = (rotation: Partial<NonNullable<Chore['rotation']>>): Chore =>
    chore({ rotation: { items, ...rotation } })

  /** Every Saturday, last done Saturday 3 Oct, so due today. */
  const saturdays = chore({
    every: { n: 1, unit: 'w' },
    schedule: { anchor: 'calendar', days: [6] },
    done: [d('2026-10-03')],
  })
  const labelOf = (c: Chore) => model({ ...c, rotation: { items } }).turn?.label

  it.each<[string, Chore]>([
    ['due today', chore({ done: [d('2026-09-12')] })],
    ['late', overdue],
    ['never done and due', chore()],
    ['due today on a set day', saturdays],
    ['back from a snooze that ended today', { ...overdue, snoozedUntil: TODAY }],
  ])('labels the turn now when %s', (_, c) => {
    expect(labelOf(c)).toBe('now')
  })

  it.each<[string, Chore]>([
    ['not due yet', halfway],
    ['due tomorrow', chore({ done: [d('2026-09-13')] })],
    [
      'never done, with its first set day ahead',
      chore({ every: { n: 1, unit: 'w' }, schedule: { anchor: 'calendar', days: [1] } }),
    ],
    ['done today', chore({ done: [TODAY, d('2026-09-12')] })],
    ['skipped today', chore({ done: [d('2026-09-12')], skipped: [TODAY] })],
    ['snoozed while late', { ...overdue, snoozedUntil: d('2026-10-14') }],
    ['done today on a set day', { ...saturdays, done: [TODAY, d('2026-10-03')] }],
  ])('labels the turn next when %s', (_, c) => {
    expect(labelOf(c)).toBe('next')
  })

  it.each<[string, 'now' | 'next', Chore]>([
    ['paused before it fell due', 'next', chore({ done: [d('2026-09-12')] })],
    ['late before it began', 'next', overdue],
    ['never done', 'next', chore()],
    ['set to stay due, on its day', 'now', { ...saturdays, dueOnHoliday: true }],
    [
      'set to stay due, already done today',
      'next',
      { ...saturdays, done: [TODAY, d('2026-10-03')], dueOnHoliday: true },
    ],
    ['late, with a stay-due flag its schedule ignores', 'next', { ...overdue, dueOnHoliday: true }],
  ])('while on holiday, a chore %s labels its turn %s', (_, label, c) => {
    const away = [{ start: d('2026-10-08'), end: d('2026-10-14') }]
    const water = { ...c, rotation: { items } }
    const x = derive(water, TODAY, true, away)
    expect(rowModel(water, x, TODAY, resting, away).turn?.label).toBe(label)
  })

  it.each([
    ['is over', { start: d('2026-08-01'), end: d('2026-08-07') }],
    ['is still to come', { start: d('2026-10-27'), end: d('2026-11-05') }],
  ])('labels a late turn now when a holiday %s', (_, holiday) => {
    const late = { ...overdue, rotation: { items } }
    const x = derive(late, TODAY, true, [holiday])
    expect(rowModel(late, x, TODAY, resting, [holiday]).turn?.label).toBe('now')
  })

  it.each<[string, Partial<NonNullable<Chore['rotation']>>, string[], string[]]>([
    ['five items', {}, ['Britta'], ['Outside jug']],
    ['two items', { items: ['Recycling', 'Green waste'] }, ['Recycling'], ['Green waste']],
    [
      'the whole list each turn',
      { items: ['Desk', 'Shelf'], perTurn: 2 },
      ['Desk', 'Shelf'],
      ['Desk', 'Shelf'],
    ],
  ])(
    'goes from now to next, on the following turn, when ticked with %s',
    (_, rotation, before, after) => {
      const due = chore({ done: [d('2026-09-12')], rotation: { items, ...rotation } })
      const turns = [due, markDone(due, TODAY, 12)].map((c) => model(c).turn)
      expect(turns).toMatchObject([
        { label: 'now', items: before },
        { label: 'next', items: after },
      ])
    },
  )

  it('counts the items not in this turn and names the turn after it on hover', () => {
    expect(model(rotating({ perTurn: 2, turn: 'Outside jug' })).turn?.more).toEqual({
      count: 3,
      tooltip: 'Then: Sodastream, Fridge ice',
    })
  })

  it.each([5, 6])('leaves out the count when a turn of %i covers every item', (perTurn) => {
    expect(model(rotating({ perTurn })).turn).not.toHaveProperty('more')
  })

  it('lists the next two turns after this one', () => {
    expect(model(rotating({ perTurn: 2, turn: 'Outside jug' })).turn?.ahead).toEqual([
      'Sodastream, Fridge ice',
      'Britta, Outside jug',
    ])
  })

  it.each<[string, Partial<NonNullable<Chore['rotation']>>, string[]]>([
    ['two turns', { items: ['Britta', 'Sodastream'] }, ['Sodastream']],
    [
      'two turns of two',
      { items: ['Britta', 'Sodastream', 'Kettle', 'Jug'], perTurn: 2 },
      ['Kettle, Jug'],
    ],
    ['one turn', { perTurn: 5 }, []],
  ])('stops before it repeats this turn with %s', (_, rotation, ahead) => {
    expect(model(rotating(rotation)).turn?.ahead).toEqual(ahead)
  })
})
