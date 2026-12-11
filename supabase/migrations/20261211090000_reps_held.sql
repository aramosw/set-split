-- Set & Split: race-pace sets record how many reps were held on target before the first miss (ANA-3).
-- Additive: one new nullable column on swim_set_logs. RLS is already on.

alter table public.swim_set_logs add column reps_held integer;
