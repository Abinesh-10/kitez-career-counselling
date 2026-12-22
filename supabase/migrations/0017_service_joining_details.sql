-- Joining or venue details written once per service.
--
-- Until now they could only be typed into each individual time, and a one-to-one
-- service has dozens of times a day. A service now carries one set of details
-- that every confirmed booking for it shows; a single time can still have its
-- own, which wins when it is filled in.
--
-- Kept in its own table so nothing is exposed by the public read access that
-- counselling_services has: no policies and no grants for the website roles, so
-- only the server (and the function below) can read it.

create table public.counselling_service_details (
  service_id      uuid primary key references public.counselling_services (id) on delete cascade,
  meeting_details text not null default '' check (char_length(meeting_details) <= 2000),
  updated_at      timestamptz not null default now()
);

alter table public.counselling_service_details enable row level security;
revoke all on public.counselling_service_details from anon, authenticated;

-- A student sees the details of their own confirmed bookings only: the time's
-- own details if it has any, otherwise the service's.
create or replace function public.my_meeting_details()
returns table (booking_id uuid, meeting_details text)
language sql stable security definer set search_path = '' as $$
  select b.id,
         coalesce(nullif(btrim(s.meeting_details), ''), nullif(btrim(d.meeting_details), ''), '')
  from public.counselling_bookings b
  join public.counselling_slots s on s.id = b.slot_id
  left join public.counselling_service_details d on d.service_id = s.service_id
  where b.user_id = auth.uid() and b.status = 'confirmed' and s.status = 'open'
$$;
