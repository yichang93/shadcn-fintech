-- One private UIKB workspace per Supabase project. Membership is administered in SQL.
create table public.uikb_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.uikb_members enable row level security;
revoke all on public.uikb_members from public, anon, authenticated;
grant select on public.uikb_members to authenticated;
create policy "UIKB own membership" on public.uikb_members for select to authenticated
  using (user_id = (select auth.uid()));

create table public.uikb_captures (
  id uuid primary key,
  author uuid not null default auth.uid(),
  captured_at timestamptz not null,
  shared_at timestamptz not null default now(),
  flow text not null check (length(trim(flow)) between 1 and 70),
  screen text not null check (length(trim(screen)) between 1 and 70),
  state text not null check (length(trim(state)) between 1 and 70),
  viewport jsonb not null check (jsonb_typeof(viewport) = 'object'),
  record jsonb not null check (jsonb_typeof(record) = 'object'
    and record ? 'tree' and jsonb_typeof(record->'tree') = 'object'
    and not (record ? 'png') and octet_length(record::text) <= 6000000)
);
create index uikb_history on public.uikb_captures
  (lower(flow), lower(screen), lower(state), captured_at desc, id desc);
alter table public.uikb_captures enable row level security;
revoke all on public.uikb_captures from public, anon, authenticated;
grant select on public.uikb_captures to authenticated;
grant insert(id,captured_at,flow,screen,state,viewport,record) on public.uikb_captures to authenticated;
create policy "UIKB team history" on public.uikb_captures for select to authenticated
  using (exists(select 1 from public.uikb_members where user_id = (select auth.uid())));
create policy "UIKB append version" on public.uikb_captures for insert to authenticated
  with check (author = (select auth.uid())
    and exists(select 1 from public.uikb_members where user_id = (select auth.uid()))
    and exists(select 1 from storage.objects o where o.bucket_id = 'uikb-private'
      and o.name = author::text || '/' || uikb_captures.id::text || '.png'));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('uikb-private','uikb-private',false,10485760,array['image/png']);

create policy "UIKB team images" on storage.objects for select to authenticated
  using (bucket_id='uikb-private'
    and exists(select 1 from public.uikb_members where user_id = (select auth.uid())));
create policy "UIKB upload own image" on storage.objects for insert to authenticated
  with check (bucket_id='uikb-private'
    and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}[.]png$')
    and exists(select 1 from public.uikb_members where user_id = (select auth.uid())));
create policy "UIKB clean up unlinked upload" on storage.objects for delete to authenticated
  using (bucket_id='uikb-private'
    and split_part(name,'/',1)=(select auth.uid())::text
    and exists(select 1 from public.uikb_members where user_id = (select auth.uid()))
    and not exists(select 1 from public.uikb_captures c
      where storage.objects.name = c.author::text || '/' || c.id::text || '.png'));
