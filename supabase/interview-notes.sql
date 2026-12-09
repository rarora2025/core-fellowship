-- Interview notes: what the board writes down about an applicant during
-- and after their interview. One row per applicant. Board only: students
-- can never read it (the site's server is the only thing that can).
--
-- Run this once in the Supabase SQL Editor, after schema.sql. Safe to run twice.

create table if not exists public.interview_notes (
  application_id uuid primary key references public.applications(id) on delete cascade,
  -- { strengths, fascination, environment, notes, granola, shape, decision }
  notes jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.interview_notes enable row level security;

grant select, insert, update, delete on public.interview_notes to service_role;
revoke all on public.interview_notes from anon, authenticated;
