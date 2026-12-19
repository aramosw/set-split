// Coach notes on a planned session (DASH-13): free text, one point per line.

/** The points in a note: one per non-blank line, without a leading "-", "•" or "*". */
export function noteLines(note?: string): string[] {
  return (note ?? '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-•*]\s*/, '').trim())
    .filter(Boolean)
}
