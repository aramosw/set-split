// Planned-session status (DASH-2). A finished gym or swim session is done (refreshStatus in
// db/logging.ts); only a test session can be partial (db/testing.ts).
import type { LoggedState, PlannedSession, SessionStatus } from '../db/types'

/** Internal load: session RPE × duration in minutes (SPEC §8). */
export function srpe(sessionRpe?: number, durationMin?: number): number | undefined {
  if (!sessionRpe || !durationMin) return undefined
  return Math.round(sessionRpe * durationMin)
}

/** What a planned session shows: a started, unfinished log reads as in progress. */
export type ShownStatus = SessionStatus | 'in-progress'

export function shownStatus(planned: PlannedSession, logged?: LoggedState): ShownStatus {
  return logged && logged.finishedAt === undefined && planned.status === 'planned' ? 'in-progress' : planned.status
}

/** Logged sessions and test results, keyed by the planned session they belong to. */
export function loggedByPlanned(
  sessions: Array<LoggedState & { plannedSessionId?: string }>,
  tests: Array<LoggedState & { plannedSessionId: string }>,
): Record<string, LoggedState> {
  const map: Record<string, LoggedState> = {}
  for (const s of sessions) if (s.plannedSessionId) map[s.plannedSessionId] = s
  for (const t of tests) map[t.plannedSessionId] = t
  return map
}
