-- Joining details for one student's booking.
--
-- The counsellor can now write the link or venue for a single paid booking, from
-- the Bookings page. It reaches that student only, and wins over the details
-- written for the time or for the service (which stay as the common default).
-- Private session notes are a separate thing and never reach a student.
--
-- Same shape as counselling_service_details: no policies and no grants for the
-- website roles, so only the server and the function below can read it.

create table public.counselling_booking_details (
  booking_id      uuid primary key references public.counselling_bookings (id) on delete cascade,
  meeting_details text not null default '' check (char_length(meeting_details) <= 2000),
  updated_at      timestamptz not null default now()
);

alter table public.counselling_booking_details enable row level security;
revoke all on public.counselling_booking_details from anon, authenticated;

-- A student sees the details of their own confirmed (paid) bookings only:
-- the booking's own details first, then the time's, then the service's.
create or replace function public.my_meeting_details()
returns table (booking_id uuid, meeting_details text)
language sql stable security definer set search_path = '' as $$
  select b.id,
         coalesce(nullif(btrim(bd.meeting_details), ''), nullif(btrim(s.meeting_details), ''), nullif(btrim(d.meeting_details), ''), '')
  from public.counselling_bookings b
  join public.counselling_slots s on s.id = b.slot_id
  left join public.counselling_service_details d on d.service_id = s.service_id
  left join public.counselling_booking_details bd on bd.booking_id = b.id
  where b.user_id = auth.uid() and b.status = 'confirmed' and s.status = 'open'
$$;
