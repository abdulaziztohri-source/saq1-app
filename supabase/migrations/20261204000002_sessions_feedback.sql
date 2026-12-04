-- SPACE++ — المرحلة الثانية: الوحدات التدريبية والملاحظات على التمارين.
-- لا توجد أي حقول لبيانات اللاعبين.

-- الزائر لا يحتاج دالتي العضوية (تنبيه فاحص الأمان).
revoke execute on function public.is_member() from public, anon;
revoke execute on function public.is_admin() from public, anon;

-- ───────────────────────── الوحدات التدريبية ─────────────────────────
create table public.sessions (
  id           uuid primary key default gen_random_uuid(),
  owner        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title        text not null check (char_length(btrim(title)) between 1 and 120),
  age_min      int check (age_min between 6 and 21),
  age_max      int check (age_max between 6 and 21),
  session_date date,
  notes        text check (char_length(notes) <= 2000),
  template_id  uuid references public.templates (id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (age_min is null or age_max is null or age_min <= age_max)
);
create index sessions_owner on public.sessions (owner, updated_at desc);

create table public.session_items (
  id            uuid primary key default gen_random_uuid(),
  session_id    uuid not null references public.sessions (id) on delete cascade,
  phase         text not null check (phase in ('warmup', 'main', 'closing')),
  position      int  not null check (position >= 0),
  drill_id      uuid references public.drills (id) on delete set null,
  custom_title  text check (char_length(custom_title) <= 120),
  minutes       int  not null check (minutes between 1 and 120),
  note          text check (char_length(note) <= 300),
  check (drill_id is not null or (custom_title is not null and btrim(custom_title) <> ''))
);
create index session_items_session on public.session_items (session_id, phase, position);

create trigger sessions_touch before update on public.sessions
  for each row execute function public.touch_updated_at();

alter table public.sessions      enable row level security;
alter table public.session_items enable row level security;

-- كل مدرب يرى وحداته فقط، ويجب أن يكون عضوًا.
create policy sessions_own on public.sessions for all to authenticated
  using (owner = auth.uid() and public.is_member())
  with check (owner = auth.uid() and public.is_member());

-- العناصر تتبع الوحدة. التمرين المضاف يجب أن يكون مرئيًا للمدرب (لا مسودات).
create policy items_own on public.session_items for all to authenticated
  using (exists (select 1 from public.sessions s where s.id = session_id and s.owner = auth.uid()) and public.is_member())
  with check (
    exists (select 1 from public.sessions s where s.id = session_id and s.owner = auth.uid())
    and public.is_member()
    and (drill_id is null or exists (select 1 from public.drills d where d.id = drill_id))
  );

grant select, insert, update, delete on public.sessions, public.session_items to authenticated;

-- حفظ الوحدة وعناصرها في عملية واحدة. تعمل بصلاحيات المستخدم نفسه (RLS يطبَّق).
create or replace function public.save_session(
  p_id uuid, p_title text, p_age_min int, p_age_max int, p_date date, p_notes text,
  p_template uuid, p_items jsonb
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare
  v_id uuid := p_id;
  v_item jsonb;
  v_pos int := 0;
begin
  if auth.uid() is null or not public.is_member() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if jsonb_typeof(coalesce(p_items, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_items, '[]'::jsonb)) > 30 then
    raise exception 'too_many_items';
  end if;

  if v_id is null then
    if (select count(*) from public.sessions where owner = auth.uid()) >= 200 then
      raise exception 'too_many_sessions';
    end if;
    insert into public.sessions (title, age_min, age_max, session_date, notes, template_id)
    values (p_title, p_age_min, p_age_max, p_date, nullif(btrim(p_notes), ''), p_template)
    returning id into v_id;
  else
    update public.sessions
       set title = p_title, age_min = p_age_min, age_max = p_age_max, session_date = p_date,
           notes = nullif(btrim(p_notes), ''), template_id = p_template
     where id = v_id;
    if not found then
      raise exception 'not_found' using errcode = 'P0002';
    end if;
    delete from public.session_items where session_id = v_id;
  end if;

  for v_item in select * from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) loop
    insert into public.session_items (session_id, phase, position, drill_id, custom_title, minutes, note)
    values (v_id, v_item ->> 'phase', v_pos, nullif(v_item ->> 'drill_id', '')::uuid,
            nullif(btrim(v_item ->> 'custom_title'), ''), (v_item ->> 'minutes')::int,
            nullif(btrim(v_item ->> 'note'), ''));
    v_pos := v_pos + 1;
  end loop;
  return v_id;
end $$;

-- نسخ وحدة يملكها المستخدم.
create or replace function public.duplicate_session(p_id uuid) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare v_new uuid;
begin
  if (select count(*) from public.sessions where owner = auth.uid()) >= 200 then
    raise exception 'too_many_sessions';
  end if;
  insert into public.sessions (title, age_min, age_max, session_date, notes, template_id)
  select left('نسخة من ' || title, 120), age_min, age_max, null, notes, template_id
    from public.sessions where id = p_id
  returning id into v_new;
  if v_new is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  insert into public.session_items (session_id, phase, position, drill_id, custom_title, minutes, note)
  select v_new, phase, position, drill_id, custom_title, minutes, note
    from public.session_items where session_id = p_id;
  return v_new;
end $$;

revoke all on function public.save_session(uuid, text, int, int, date, text, uuid, jsonb) from public, anon;
revoke all on function public.duplicate_session(uuid) from public, anon;
grant execute on function public.save_session(uuid, text, int, int, date, text, uuid, jsonb) to authenticated;
grant execute on function public.duplicate_session(uuid) to authenticated;

-- ───────────────────────── الملاحظات على التمارين ─────────────────────────
create table public.drill_feedback (
  id          uuid primary key default gen_random_uuid(),
  drill_id    uuid not null references public.drills (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('suggestion', 'error', 'safety', 'other')),
  message     text not null check (char_length(btrim(message)) between 3 and 1000),
  status      text not null default 'new' check (status in ('new', 'read')),
  created_at  timestamptz not null default now()
);
create index drill_feedback_created on public.drill_feedback (created_at desc);
create index drill_feedback_user_time on public.drill_feedback (user_id, created_at);

-- حد يومي لكل مستخدم لمنع الإغراق.
create or replace function public.feedback_rate_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.drill_feedback
       where user_id = new.user_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'too_many_feedback';
  end if;
  return new;
end $$;
create trigger drill_feedback_limit before insert on public.drill_feedback
  for each row execute function public.feedback_rate_limit();

alter table public.drill_feedback enable row level security;

create policy feedback_insert on public.drill_feedback for insert to authenticated
  with check (
    user_id = auth.uid() and status = 'new' and public.is_member()
    and exists (select 1 from public.drills d where d.id = drill_id)
  );
create policy feedback_read on public.drill_feedback for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy feedback_admin_update on public.drill_feedback for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

grant select, insert on public.drill_feedback to authenticated;
grant update (status) on public.drill_feedback to authenticated;
