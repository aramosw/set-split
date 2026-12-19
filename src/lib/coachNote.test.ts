import { describe, expect, it } from 'vitest'
import { noteLines } from './coachNote'

describe('noteLines', () => {
  it('takes one point per line, without bullets or blank lines', () => {
    expect(noteLines('- RDL: RIR 2 is a hard cap\n\n• Rest 2–3 min\r\n* Sleep first  ')).toEqual([
      'RDL: RIR 2 is a hard cap',
      'Rest 2–3 min',
      'Sleep first',
    ])
    expect(noteLines(undefined)).toEqual([])
    expect(noteLines('  \n ')).toEqual([])
  })
})
