-- Public bucket for pictures the counsellor uploads herself (her photo). Public because the
-- photo appears on the public home page; only the server (service role) can write to it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
