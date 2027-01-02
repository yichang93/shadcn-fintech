-- Only project administrators can reserve an address. Keep email confirmation
-- enabled in Auth. A reservation is consumed once, never on subsequent sign-ins.
create schema uikb_private;
revoke all on schema uikb_private from public, anon, authenticated;
create table uikb_private.reservations (
  email text primary key check (email = lower(trim(email)) and email <> ''),
  expires_at timestamptz not null default now() + interval '7 days'
);
alter table uikb_private.reservations enable row level security;
revoke all on uikb_private.reservations from public, anon, authenticated;

create function uikb_private.claim_membership()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if new.email_confirmed_at is not null and new.email is not null
     and new.is_anonymous is false and new.deleted_at is null then
    delete from uikb_private.reservations
      where email = lower(new.email) and expires_at > now();
    if found then
      insert into public.uikb_members(user_id) values (new.id)
      on conflict (user_id) do nothing;
    end if;
  end if;
  return new;
end;
$$;
revoke all on function uikb_private.claim_membership() from public, anon, authenticated;

create trigger uikb_claim_membership
  after insert or update of email_confirmed_at, email on auth.users
  for each row execute function uikb_private.claim_membership();
