-- Phones signed in to the Kitez counsellor app, so the server can send them push alerts
-- (new enquiry, paid booking, time request, UPI payment to check).
--
-- A row is the Expo push token of one phone, tied to the admin who signed in on it. Only the
-- server (service role) reads and writes this table; the app registers its phone through the
-- server, which first checks the caller is an admin. It only adds a table, so it is safe to run
-- on a project with data.

create table public.admin_devices (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  push_token    text not null unique check (char_length(push_token) between 10 and 300),
  platform      text not null default 'android' check (platform in ('android', 'ios')),
  device_name   text not null default '' check (char_length(device_name) <= 100),
  created_at    timestamptz not null default now(),
  last_seen_at  timestamptz not null default now()
);

create index admin_devices_user_idx on public.admin_devices (user_id);

-- so a video purchase sends one phone alert, however many times the payment is confirmed
alter table public.payments add column admin_notified_at timestamptz;

alter table public.admin_devices enable row level security;
revoke all on public.admin_devices from anon, authenticated;
grant all on public.admin_devices to service_role;
