-- Content the counsellor edits herself from the admin pages: her profile, the contact
-- details, and the wording of the four policy pages. A missing row means "use the wording
-- built into the site", so this is safe to run on a project with data: it only adds.
-- Only the server (service role) reads and writes these; students and visitors never
-- query them directly.

create table public.site_profile (
  id             boolean primary key default true check (id),
  counsellor_name text not null check (char_length(counsellor_name) between 2 and 80),
  role           text not null check (char_length(role) between 2 and 80),
  -- comma-separated, e.g. "Certified Career Analyst, M.A. Psychology"
  qualifications text not null default '' check (char_length(qualifications) <= 200),
  introduction   text not null check (char_length(introduction) between 10 and 600),
  philosophy     text not null default '' check (char_length(philosophy) <= 300),
  linkedin_url   text not null default '' check (char_length(linkedin_url) <= 200),
  -- object name in the public "site-media" bucket; null means the photo built into the site
  photo_path     text check (char_length(photo_path) <= 200),
  updated_at     timestamptz not null default now()
);

create table public.site_contact (
  id             boolean primary key default true check (id),
  email          text not null default '' check (char_length(email) <= 120),
  phone          text not null default '' check (char_length(phone) <= 30),
  -- international format, digits only, e.g. 919800000000
  whatsapp       text not null default '' check (whatsapp = '' or whatsapp ~ '^[0-9]{10,15}$'),
  address        text not null default '' check (char_length(address) <= 300),
  hours          text not null default '' check (char_length(hours) <= 200),
  instagram_url  text not null default '' check (char_length(instagram_url) <= 200),
  updated_at     timestamptz not null default now()
);

create table public.policy_pages (
  slug           text primary key check (slug in ('privacy', 'terms', 'refund-policy', 'delivery')),
  summary        text not null check (char_length(summary) between 1 and 300),
  -- plain text: "## Heading" starts a section, "- " starts a bullet, other lines are paragraphs
  body           text not null check (char_length(body) between 1 and 40000),
  -- true shows the "Draft for approval" notice at the top of the page
  is_draft       boolean not null default true,
  updated_at     timestamptz not null default now()
);

alter table public.site_profile  enable row level security;
alter table public.site_contact  enable row level security;
alter table public.policy_pages  enable row level security;

revoke all on public.site_profile, public.site_contact, public.policy_pages from anon, authenticated;
grant all on public.site_profile, public.site_contact, public.policy_pages to service_role;
