import { describe, expect, it } from 'vitest'
import { niceTicks } from './charts'

describe('niceTicks', () => {
  it('covers the range with round ticks', () => {
    expect(niceTicks(48, 53)).toEqual([48, 50, 52, 54])
  })

  it('keeps count ticks whole, also around a single value', () => {
    expect(niceTicks(3, 3, 3, true)).toEqual([2, 3, 4])
    expect(niceTicks(9, 10, 3, true)).toEqual([9, 10])
    expect(niceTicks(10.5, 13, 3, true).every(Number.isInteger)).toBe(true)
  })
})
