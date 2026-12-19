import { describe, expect, it } from 'vitest'
import { withAnchor, withEdit, withRotating, withUnit } from '../../src/domain/chore-form'
import { chore } from './helpers'

const bins = chore({ every: { n: 1, unit: 'w' }, schedule: { anchor: 'calendar', days: [2] } })
const rent = chore({ every: { n: 1, unit: 'm' }, schedule: { anchor: 'calendar', dayOfMonth: 15 } })
const mondaysAndThursdays = chore({
  every: { n: 2, unit: 'w' },
  schedule: { anchor: 'calendar', days: [1, 4] },
})

describe('withUnit', () => {
  it('turns set days into after last done, with no days left, when the unit leaves weeks', () => {
    expect(withUnit({ chore: bins }, 'm').chore).toEqual(chore({ every: { n: 1, unit: 'm' } }))
  })

  it('brings back the set days when the unit returns to weeks', () => {
    const monthly = withUnit({ chore: mondaysAndThursdays }, 'm')
    expect(withUnit(monthly, 'w').chore).toEqual(mondaysAndThursdays)
  })

  it('brings back the set days after passing through more than one other unit', () => {
    const daily = withUnit(withUnit({ chore: mondaysAndThursdays }, 'm'), 'd')
    expect(withUnit(daily, 'w').chore).toEqual(mondaysAndThursdays)
  })

  it('keeps after last done, picked while the set days were put aside, when it returns to weeks', () => {
    const monthly = withUnit({ chore: mondaysAndThursdays }, 'm')
    const afterDone = withAnchor(withAnchor(monthly, 'calendar'), 'done')
    expect(withUnit(afterDone, 'w').chore).toEqual(chore({ every: { n: 2, unit: 'w' } }))
  })
})

describe('withUnit on a day of the month', () => {
  it('turns a set day of the month into after last done when the unit leaves months', () => {
    expect(withUnit({ chore: rent }, 'w').chore).toEqual(chore({ every: { n: 1, unit: 'w' } }))
  })

  it('brings back the set day of the month when the unit returns to months', () => {
    expect(withUnit(withUnit({ chore: rent }, 'w'), 'm').chore).toEqual(rent)
  })

  it('keeps set weekdays and a set day of the month apart while switching between weeks and months', () => {
    const weekly = withAnchor(withUnit({ chore: rent }, 'w'), 'calendar')
    const fridays = withEdit(weekly, { schedule: { anchor: 'calendar', days: [5] } })
    const monthly = withUnit(fridays, 'm')
    expect(monthly.chore.schedule).toEqual({ anchor: 'calendar', dayOfMonth: 15 })
    expect(withUnit(monthly, 'w').chore.schedule).toEqual({ anchor: 'calendar', days: [5] })
  })
})

describe('withAnchor', () => {
  it('puts a yearly chore on Tuesdays every week when set days are picked', () => {
    const yearly = chore({ every: { n: 3, unit: 'y' } })
    expect(withAnchor({ chore: yearly }, 'calendar').chore).toEqual(bins)
  })

  it('puts a monthly chore on the 1st of its months when set days are picked', () => {
    const quarterly = chore({ every: { n: 3, unit: 'm' } })
    expect(withAnchor({ chore: quarterly }, 'calendar').chore).toEqual(
      chore({ every: { n: 3, unit: 'm' }, schedule: { anchor: 'calendar', dayOfMonth: 1 } }),
    )
  })

  it('brings back the set days and interval the chore had before its unit left weeks', () => {
    const daily = withUnit({ chore: mondaysAndThursdays }, 'd')
    expect(withAnchor(daily, 'calendar').chore).toEqual(mondaysAndThursdays)
  })

  it('brings back the day of the month a monthly chore had before its unit left months', () => {
    const yearly = withUnit({ chore: rent }, 'y')
    expect(withUnit(yearly, 'm').chore).toEqual(rent)
  })

  it('keeps a weekly interval when set days are picked', () => {
    const fortnightly = chore({ every: { n: 2, unit: 'w' } })
    expect(withAnchor({ chore: fortnightly }, 'calendar').chore).toEqual(
      chore({ every: { n: 2, unit: 'w' }, schedule: { anchor: 'calendar', days: [2] } }),
    )
  })

  it('drops the days when after last done is picked', () => {
    expect(withAnchor({ chore: bins }, 'done').chore).toEqual(chore({ every: { n: 1, unit: 'w' } }))
  })
})

describe('withEdit', () => {
  it('keeps the set days put aside through edits to the name and Every count', () => {
    const monthly = withUnit({ chore: mondaysAndThursdays }, 'm')
    const renamed = withEdit(monthly, { name: 'Bins', every: { n: 2, unit: 'm' } })
    expect(withUnit(renamed, 'w').chore).toEqual({ ...mondaysAndThursdays, name: 'Bins' })
  })
})

describe('withRotating', () => {
  const water = chore({ rotation: { items: ['Jug', 'Kettle'], perTurn: 2, turn: 'Kettle' } })

  it('drops the rotation from the chore Save writes when turned off', () => {
    expect(withRotating({ chore: water }, false).chore).toEqual(chore())
  })

  it('brings back the rotation put aside when turned on again', () => {
    expect(withRotating(withRotating({ chore: water }, false), true).chore).toEqual(water)
  })

  it('starts an empty list when turned on for a chore that never rotated', () => {
    expect(withRotating({ chore: chore() }, true).chore).toEqual(chore({ rotation: { items: [] } }))
  })
})
