import { describe, expect, it } from 'vitest'
import { srpe } from './status'

describe('srpe', () => {
  it('multiplies RPE by minutes', () => {
    expect(srpe(7, 55)).toBe(385)
    expect(srpe(undefined, 55)).toBeUndefined()
  })
})
