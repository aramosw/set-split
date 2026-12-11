-- Set & Split: race-pace sets record the reps missed, in order (ANA-3, SWIM-3). Three lives: a miss
-- sits out the next rep, the third miss ends the set. An empty array means none were missed.
-- Additive: one new nullable column on swim_set_logs. RLS is already on.

alter table public.swim_set_logs add column rep_misses jsonb;
