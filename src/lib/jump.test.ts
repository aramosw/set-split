import { describe, expect, it } from 'vitest'
import { jumpHeightCm, jumpPrecisionCm, measuredByFlightTime } from './jump'

describe('jumpHeightCm', () => {
  it('120 frames at 240 fps → 30.7 cm (GYM-6)', () => {
    expect(jumpHeightCm(120, 240)).toBe(30.7)
  })

  it('handles 120 fps slow motion', () => {
    expect(jumpHeightCm(60, 120)).toBe(30.7)
  })

  it.each([[0, 240], [120, 0], [undefined, 240], [-5, 240]])('rejects %s @ %s', (frames, fps) => {
    expect(jumpHeightCm(frames, fps)).toBeUndefined()
  })
})

describe('jumpPrecisionCm', () => {
  it('is the change from one frame of counting error', () => {
    expect(jumpPrecisionCm(120, 240)).toBe(0.5)
    expect(jumpPrecisionCm(60, 120)).toBe(1)
  })
})

describe('measuredByFlightTime', () => {
  it('lets vertical jumps use frames, not broad jumps or bounds', () => {
    expect(measuredByFlightTime('CMJ')).toBe(true)
    expect(measuredByFlightTime('Squat Jump')).toBe(true)
    expect(measuredByFlightTime('Broad Jump')).toBe(false)
    expect(measuredByFlightTime('Standing long jump')).toBe(false)
    expect(measuredByFlightTime('Single-leg hops')).toBe(false)
  })
})
