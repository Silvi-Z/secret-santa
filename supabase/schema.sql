-- =====================================================================
--  Secret Santa Wishlist — database schema
--  Run this once in Supabase: Dashboard → SQL Editor → New query → Run.
--
--  Security model
--  ---------------------------------------------------------------
--  * Everyone with the site link can READ participant names, notes
--    and wishlist items (that is the whole point of the app).
--  * Only the admin (organizer) can create participants and set PINs.
--  * Nobody can write to the tables directly. All writes go through
--    the RPC functions below, which require a session token that is
--    only issued after the participant enters their personal PIN
--    (or the admin enters the admin password).
--  * PIN hashes and session token hashes live in tables with RLS
--    enabled and NO policies, so the public API cannot read them.
--  * There is deliberately no table for "who drew whom" — the draw
--    happens on paper and is never stored.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------
-- Public tables
-- ---------------------------------------------------------------------
create table if not exists public.participants (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 2 and 60),
  avatar_url  text check (avatar_url is null or avatar_url ~* '^https?://'),
  note        text check (note is null or char_length(note) <= 600),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create unique index if not exists participants_name_unique
  on public.participants (lower(btrim(name)));

create table if not exists public.wishlist_items (
  id              uuid primary key default gen_random_uuid(),
  participant_id  uuid not null references public.participants(id) on delete cascade,
  title           text not null check (char_length(btrim(title)) between 2 and 120),
  description     text check (description is null or char_length(description) <= 500),
  product_url     text check (product_url is null or product_url ~* '^https?://'),
  image_url       text check (image_url is null or image_url ~* '^https?://'),
  price           text check (price is null or char_length(price) <= 40),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists wishlist_items_participant_idx
  on public.wishlist_items (participant_id, created_at);

alter table public.participants   enable row level security;
alter table public.wishlist_items enable row level security;

drop policy if exists "participants are readable" on public.participants;
create policy "participants are readable"
  on public.participants for select to anon, authenticated using (true);

drop policy if exists "items are readable" on public.wishlist_items;
create policy "items are readable"
  on public.wishlist_items for select to anon, authenticated using (true);

-- No insert/update/delete policies: direct writes are rejected.
-- Explicit privileges too (newer Supabase projects no longer grant these by default):
-- the public API may only READ these two tables; all writes go through the functions below.
grant usage on schema public to anon, authenticated;
grant select on public.participants, public.wishlist_items to anon, authenticated;
revoke insert, update, delete, truncate on public.participants, public.wishlist_items from anon, authenticated;

-- ---------------------------------------------------------------------
-- Private tables (no policies → invisible to the public API)
-- ---------------------------------------------------------------------
create table if not exists public.participant_secrets (
  participant_id   uuid primary key references public.participants(id) on delete cascade,
  pin_hash         text not null,
  failed_attempts  int  not null default 0,
  locked_until     timestamptz
);

create table if not exists public.participant_sessions (
  token_hash      text primary key,
  participant_id  uuid not null references public.participants(id) on delete cascade,
  created_at      timestamptz not null default now()
);

alter table public.participant_secrets  enable row level security;
alter table public.participant_sessions enable row level security;
revoke all on public.participant_secrets  from anon, authenticated;
revoke all on public.participant_sessions from anon, authenticated;

-- ---------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------
create or replace function public._clean(t text)
returns text language sql immutable as $$
  select nullif(btrim(t), '')
$$;

create or replace function public._new_session(p_participant uuid)
returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_token text := encode(gen_random_bytes(32), 'hex');
begin
  insert into participant_sessions (token_hash, participant_id)
  values (encode(digest(v_token, 'sha256'), 'hex'), p_participant);
  return v_token;
end $$;

create or replace function public._participant_for_token(p_token text)
returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id uuid;
begin
  select participant_id into v_id
  from participant_sessions
  where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and created_at > now() - interval '120 days';
  if v_id is null then
    raise exception 'NOT_AUTHORIZED' using errcode = '28000';
  end if;
  return v_id;
end $$;

revoke all on function public._new_session(uuid)            from public, anon, authenticated;
revoke all on function public._participant_for_token(text)  from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Public RPC API
-- ---------------------------------------------------------------------

-- Self-registration was removed: only the admin creates participants.
drop function if exists public.register_participant(text, text, text);

-- Sign in with PIN. Returns token, or raises on failure.
-- After 5 wrong PINs the participant is locked for 10 minutes.
create or replace function public.login_participant(p_participant uuid, p_pin text)
returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  s participant_secrets%rowtype;
begin
  select * into s from participant_secrets where participant_id = p_participant for update;
  if not found then
    return json_build_object('ok', false, 'error', 'NOT_FOUND');
  end if;

  if s.locked_until is not null and s.locked_until > now() then
    return json_build_object('ok', false, 'error', 'LOCKED');
  end if;

  if s.pin_hash <> crypt(coalesce(p_pin, ''), s.pin_hash) then
    update participant_secrets
       set failed_attempts = case when s.failed_attempts + 1 >= 5 then 0 else s.failed_attempts + 1 end,
           locked_until    = case when s.failed_attempts + 1 >= 5 then now() + interval '10 minutes' else null end
     where participant_id = p_participant;
    -- Return (not raise) so the counter update is committed.
    return json_build_object('ok', false, 'error', 'WRONG_PIN');
  end if;

  update participant_secrets set failed_attempts = 0, locked_until = null
   where participant_id = p_participant;

  return json_build_object('ok', true, 'id', p_participant, 'token', _new_session(p_participant));
end $$;

-- Check that a stored token is still valid. Returns participant id or null.
create or replace function public.whoami(p_token text)
returns uuid
language plpgsql security definer set search_path = public, extensions as $$
begin
  return _participant_for_token(p_token);
exception when others then
  return null;
end $$;

create or replace function public.logout_participant(p_token text)
returns void
language sql security definer set search_path = public, extensions as $$
  delete from participant_sessions
  where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
$$;

create or replace function public.update_profile(
  p_token text, p_name text, p_avatar_url text, p_note text
) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id uuid := _participant_for_token(p_token);
begin
  if exists (select 1 from participants
             where lower(btrim(name)) = lower(btrim(p_name)) and id <> v_id) then
    raise exception 'NAME_TAKEN' using errcode = '23505';
  end if;
  update participants
     set name = btrim(p_name),
         avatar_url = _clean(p_avatar_url),
         note = _clean(p_note),
         updated_at = now()
   where id = v_id;
end $$;

create or replace function public.add_wishlist_item(
  p_token text, p_title text, p_description text,
  p_product_url text, p_image_url text, p_price text
) returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id uuid := _participant_for_token(p_token);
  v_item uuid;
begin
  if (select count(*) from wishlist_items where participant_id = v_id) >= 30 then
    raise exception 'TOO_MANY_ITEMS' using errcode = '22023';
  end if;
  insert into wishlist_items (participant_id, title, description, product_url, image_url, price)
  values (v_id, btrim(p_title), _clean(p_description), _clean(p_product_url), _clean(p_image_url), _clean(p_price))
  returning id into v_item;
  return v_item;
end $$;

create or replace function public.update_wishlist_item(
  p_token text, p_item uuid, p_title text, p_description text,
  p_product_url text, p_image_url text, p_price text
) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id uuid := _participant_for_token(p_token);
begin
  update wishlist_items
     set title = btrim(p_title),
         description = _clean(p_description),
         product_url = _clean(p_product_url),
         image_url = _clean(p_image_url),
         price = _clean(p_price),
         updated_at = now()
   where id = p_item and participant_id = v_id;
  if not found then
    raise exception 'NOT_AUTHORIZED' using errcode = '28000';
  end if;
end $$;

create or replace function public.delete_wishlist_item(p_token text, p_item uuid)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id uuid := _participant_for_token(p_token);
begin
  delete from wishlist_items where id = p_item and participant_id = v_id;
  if not found then
    raise exception 'NOT_AUTHORIZED' using errcode = '28000';
  end if;
end $$;

grant execute on function public.login_participant(uuid, text)                                  to anon, authenticated;
grant execute on function public.whoami(text)                                                   to anon, authenticated;
grant execute on function public.logout_participant(text)                                       to anon, authenticated;
grant execute on function public.update_profile(text, text, text, text)                         to anon, authenticated;
grant execute on function public.add_wishlist_item(text, text, text, text, text, text)          to anon, authenticated;
grant execute on function public.update_wishlist_item(text, uuid, text, text, text, text, text) to anon, authenticated;
grant execute on function public.delete_wishlist_item(text, uuid)                               to anon, authenticated;

-- =====================================================================
--  Admin (the organizer): creates participants and hands out PINs.
--
--  Set or change the admin password by running this in the SQL Editor
--  (it is never sent from the website):
--
--    insert into public.app_admin (id, password_hash)
--    values (1, extensions.crypt('choose-a-strong-password', extensions.gen_salt('bf', 10)))
--    on conflict (id) do update
--      set password_hash = excluded.password_hash, failed_attempts = 0, locked_until = null;
-- =====================================================================

create table if not exists public.app_admin (
  id               int primary key default 1 check (id = 1),
  password_hash    text not null,
  failed_attempts  int not null default 0,
  locked_until     timestamptz
);

create table if not exists public.admin_sessions (
  token_hash  text primary key,
  created_at  timestamptz not null default now()
);

alter table public.app_admin      enable row level security;
alter table public.admin_sessions enable row level security;
revoke all on public.app_admin      from anon, authenticated;
revoke all on public.admin_sessions from anon, authenticated;

create or replace function public._require_admin(p_token text)
returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  if not exists (
    select 1 from admin_sessions
    where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex')
      and created_at > now() - interval '7 days'
  ) then
    raise exception 'ADMIN_AUTH' using errcode = '28000';
  end if;
end $$;

revoke all on function public._require_admin(text) from public, anon, authenticated;

-- Admin sign-in. 5 wrong passwords → locked for 15 minutes.
create or replace function public.admin_login(p_password text)
returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  a app_admin%rowtype;
  v_token text := encode(gen_random_bytes(32), 'hex');
begin
  select * into a from app_admin where id = 1 for update;
  if not found then
    return json_build_object('ok', false, 'error', 'ADMIN_NOT_SET');
  end if;
  if a.locked_until is not null and a.locked_until > now() then
    return json_build_object('ok', false, 'error', 'LOCKED');
  end if;
  if a.password_hash <> crypt(coalesce(p_password, ''), a.password_hash) then
    update app_admin
       set failed_attempts = case when a.failed_attempts + 1 >= 5 then 0 else a.failed_attempts + 1 end,
           locked_until    = case when a.failed_attempts + 1 >= 5 then now() + interval '15 minutes' else null end
     where id = 1;
    return json_build_object('ok', false, 'error', 'WRONG_PASSWORD');
  end if;

  update app_admin set failed_attempts = 0, locked_until = null where id = 1;
  insert into admin_sessions (token_hash) values (encode(digest(v_token, 'sha256'), 'hex'));
  return json_build_object('ok', true, 'token', v_token);
end $$;

create or replace function public.admin_logout(p_token text)
returns void
language sql security definer set search_path = public, extensions as $$
  delete from admin_sessions
  where token_hash = encode(digest(coalesce(p_token, ''), 'sha256'), 'hex');
$$;

create or replace function public.admin_create_participant(p_token text, p_name text, p_pin text)
returns uuid
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id uuid;
begin
  perform _require_admin(p_token);
  if p_pin is null or p_pin !~ '^[0-9]{4,8}$' then
    raise exception 'INVALID_PIN' using errcode = '22023';
  end if;
  if exists (select 1 from participants where lower(btrim(name)) = lower(btrim(p_name))) then
    raise exception 'NAME_TAKEN' using errcode = '23505';
  end if;

  insert into participants (name) values (btrim(p_name)) returning id into v_id;
  insert into participant_secrets (participant_id, pin_hash)
  values (v_id, crypt(p_pin, gen_salt('bf', 8)));
  return v_id;
end $$;

-- New PIN for a participant; also signs them out everywhere.
create or replace function public.admin_reset_pin(p_token text, p_participant uuid, p_pin text)
returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform _require_admin(p_token);
  if p_pin is null or p_pin !~ '^[0-9]{4,8}$' then
    raise exception 'INVALID_PIN' using errcode = '22023';
  end if;
  update participant_secrets
     set pin_hash = crypt(p_pin, gen_salt('bf', 8)), failed_attempts = 0, locked_until = null
   where participant_id = p_participant;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  delete from participant_sessions where participant_id = p_participant;
end $$;

create or replace function public.admin_delete_participant(p_token text, p_participant uuid)
returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  perform _require_admin(p_token);
  delete from participants where id = p_participant;
  if not found then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
end $$;

grant execute on function public.admin_login(text)                             to anon, authenticated;
grant execute on function public.admin_logout(text)                            to anon, authenticated;
grant execute on function public.admin_create_participant(text, text, text)    to anon, authenticated;
grant execute on function public.admin_reset_pin(text, uuid, text)             to anon, authenticated;
grant execute on function public.admin_delete_participant(text, uuid)          to anon, authenticated;

-- =====================================================================
--  Santa ↔ grandchild chat
--
--  * Any signed-in participant (a "Santa") can write to the owner of a
--    wishlist (their "grandchild"). The thread is created by that first
--    message; after that the grandchild can reply.
--  * Only those two people can read the thread: both tables have RLS
--    with NO policies, and every read goes through the functions below.
--  * The grandchild never learns who their Santa is: nothing returned to
--    them contains santa_id, only an opaque thread id.
-- =====================================================================

create table if not exists public.chat_threads (
  id                  uuid primary key default gen_random_uuid(),
  santa_id            uuid not null references public.participants(id) on delete cascade,
  grandchild_id       uuid not null references public.participants(id) on delete cascade,
  santa_read_at       timestamptz not null default now(),
  grandchild_read_at  timestamptz not null default 'epoch',
  created_at          timestamptz not null default now(),
  unique (santa_id, grandchild_id),
  check (santa_id <> grandchild_id)
);

create index if not exists chat_threads_grandchild_idx on public.chat_threads (grandchild_id);

-- A Santa writes to exactly one grandchild. (Skipped, with a notice, if old
-- data already breaks the rule; santa_send_message still enforces it.)
do $$
begin
  if exists (select 1 from public.chat_threads group by santa_id having count(*) > 1) then
    raise notice 'Some Santas already write to several people; index chat_threads_one_per_santa not created.';
  else
    create unique index if not exists chat_threads_one_per_santa on public.chat_threads (santa_id);
  end if;
end $$;

create table if not exists public.chat_messages (
  id          uuid primary key default gen_random_uuid(),
  thread_id   uuid not null references public.chat_threads(id) on delete cascade,
  from_santa  boolean not null,
  body        text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at  timestamptz not null default now()
);

create index if not exists chat_messages_thread_idx on public.chat_messages (thread_id, created_at);

alter table public.chat_threads  enable row level security;
alter table public.chat_messages enable row level security;
revoke all on public.chat_threads  from anon, authenticated;
revoke all on public.chat_messages from anon, authenticated;

-- Messages of one thread; `mine` is relative to the caller's side.
create or replace function public._chat_json(p_thread uuid, p_as_santa boolean)
returns json
language sql stable security definer set search_path = public as $$
  select coalesce(
    json_agg(json_build_object(
      'id', m.id, 'mine', m.from_santa = p_as_santa, 'body', m.body, 'created_at', m.created_at
    ) order by m.created_at, m.id),
    '[]'::json)
  from chat_messages m
  where m.thread_id = p_thread
$$;

create or replace function public._chat_insert(p_thread uuid, p_from_santa boolean, p_body text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_body text := btrim(coalesce(p_body, ''));
begin
  if char_length(v_body) < 1 or char_length(v_body) > 1000 then
    raise exception 'INVALID_MESSAGE' using errcode = '22023';
  end if;
  if (select count(*) from chat_messages where thread_id = p_thread) >= 500 then
    raise exception 'CHAT_FULL' using errcode = '22023';
  end if;
  insert into chat_messages (thread_id, from_santa, body) values (p_thread, p_from_santa, v_body);
  if p_from_santa then
    update chat_threads set santa_read_at = now() where id = p_thread;
  else
    update chat_threads set grandchild_read_at = now() where id = p_thread;
  end if;
end $$;

revoke all on function public._chat_json(uuid, boolean)         from public, anon, authenticated;
revoke all on function public._chat_insert(uuid, boolean, text) from public, anon, authenticated;

-- Santa side: the thread with one grandchild (empty until the Santa writes).
create or replace function public.santa_chat(p_token text, p_grandchild uuid)
returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_me uuid := _participant_for_token(p_token);
  v_thread uuid;
begin
  update chat_threads set santa_read_at = now()
   where santa_id = v_me and grandchild_id = p_grandchild
  returning id into v_thread;
  if v_thread is null then
    return '[]'::json;
  end if;
  return _chat_json(v_thread, true);
end $$;

-- Santa writes; the first message opens the thread and fixes who the
-- grandchild is. After that this Santa cannot write to anyone else.
create or replace function public.santa_send_message(p_token text, p_grandchild uuid, p_body text)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_me uuid := _participant_for_token(p_token);
  v_thread uuid;
begin
  if p_grandchild = v_me then
    raise exception 'SELF_CHAT' using errcode = '22023';
  end if;
  if not exists (select 1 from participants where id = p_grandchild) then
    raise exception 'NOT_FOUND' using errcode = 'P0002';
  end if;
  if exists (select 1 from chat_threads where santa_id = v_me and grandchild_id <> p_grandchild) then
    raise exception 'SANTA_TAKEN' using errcode = '22023';
  end if;
  begin
    insert into chat_threads (santa_id, grandchild_id) values (v_me, p_grandchild)
    on conflict (santa_id, grandchild_id) do update set santa_id = excluded.santa_id
    returning id into v_thread;
  exception when unique_violation then
    -- Two first messages to different people at the same moment.
    raise exception 'SANTA_TAKEN' using errcode = '22023';
  end;
  perform _chat_insert(v_thread, true, p_body);
end $$;

-- Grandchild side: read one thread a Santa opened with me.
create or replace function public.grandchild_chat(p_token text, p_thread uuid)
returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_me uuid := _participant_for_token(p_token);
  v_thread uuid;
begin
  update chat_threads set grandchild_read_at = now()
   where id = p_thread and grandchild_id = v_me
  returning id into v_thread;
  if v_thread is null then
    raise exception 'NO_SUCH_CHAT' using errcode = 'P0002';
  end if;
  return _chat_json(v_thread, false);
end $$;

-- Grandchild replies (only inside a thread the Santa already opened).
create or replace function public.grandchild_send_message(p_token text, p_thread uuid, p_body text)
returns void
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_me uuid := _participant_for_token(p_token);
begin
  if not exists (select 1 from chat_threads where id = p_thread and grandchild_id = v_me) then
    raise exception 'NO_SUCH_CHAT' using errcode = 'P0002';
  end if;
  perform _chat_insert(p_thread, false, p_body);
end $$;

-- Overview of my threads in both roles, with unread counts.
-- `santas`: Santas who wrote to me (anonymous). `grandchildren`: people I write to.
create or replace function public.my_chats(p_token text)
returns json
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_me uuid := _participant_for_token(p_token);
begin
  return json_build_object(
    'santas', coalesce((
      select json_agg(x order by x.started_at, x.thread_id) from (
        select t.id as thread_id,
               t.created_at as started_at,
               (select count(*) from chat_messages m
                 where m.thread_id = t.id and m.from_santa and m.created_at > t.grandchild_read_at) as unread,
               l.body as last_body,
               l.created_at as last_at,
               not l.from_santa as last_mine
          from chat_threads t
          left join lateral (
            select m.body, m.created_at, m.from_santa from chat_messages m
             where m.thread_id = t.id order by m.created_at desc limit 1
          ) l on true
         where t.grandchild_id = v_me
      ) x), '[]'::json),
    'grandchildren', coalesce((
      select json_agg(x order by x.last_at desc nulls last) from (
        select p.id as grandchild_id,
               p.name,
               t.created_at as started_at,
               (select count(*) from chat_messages m
                 where m.thread_id = t.id and not m.from_santa and m.created_at > t.santa_read_at) as unread,
               l.body as last_body,
               l.created_at as last_at,
               l.from_santa as last_mine
          from chat_threads t
          join participants p on p.id = t.grandchild_id
          left join lateral (
            select m.body, m.created_at, m.from_santa from chat_messages m
             where m.thread_id = t.id order by m.created_at desc limit 1
          ) l on true
         where t.santa_id = v_me
      ) x), '[]'::json)
  );
end $$;

grant execute on function public.santa_chat(text, uuid)                    to anon, authenticated;
grant execute on function public.santa_send_message(text, uuid, text)      to anon, authenticated;
grant execute on function public.grandchild_chat(text, uuid)               to anon, authenticated;
grant execute on function public.grandchild_send_message(text, uuid, text) to anon, authenticated;
grant execute on function public.my_chats(text)                            to anon, authenticated;
