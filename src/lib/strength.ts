// Strength estimates shared by Analytics and the test metrics (SPEC §8).

/** e1RM (Epley, SPEC §8): load × (1 + effective reps / 30), effective reps = reps + RIR. */
export function e1rm(load: number, reps: number, rir = 0): number {
  return Math.round(load * (1 + (reps + rir) / 30) * 10) / 10
}
