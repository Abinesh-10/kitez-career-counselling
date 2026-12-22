-- Feedback from parents and students, shown on the home and counselling pages.
--
-- The counsellor adds each one herself from Admin → Profile and contact. Nothing is
-- shown until she does, and she must confirm that written permission is on file
-- (a parent or guardian's, for a student under 18): the database refuses a row
-- without it. Only the server (service role) reads and writes this table; visitors
-- never query it directly. It only adds a table, so it is safe to run on a project
-- with data.

create table public.site_testimonials (
  id                 uuid primary key default gen_random_uuid(),
  quote              text not null check (char_length(btrim(quote)) between 10 and 600),
  -- only as the person agreed to be named, e.g. "Parent of a Class 12 student, Erode"
  attribution        text not null check (char_length(btrim(attribution)) between 2 and 80),
  relation           text not null check (relation in ('Parent', 'Student')),
  permission_on_file boolean not null check (permission_on_file),
  is_published       boolean not null default true,
  created_at         timestamptz not null default now()
);

alter table public.site_testimonials enable row level security;
revoke all on public.site_testimonials from anon, authenticated;
grant all on public.site_testimonials to service_role;
