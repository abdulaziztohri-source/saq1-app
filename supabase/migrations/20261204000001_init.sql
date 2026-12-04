-- SPACE++ — النسخة التجريبية الأولى
-- الجداول، الصلاحيات (RLS)، والدعوات.
-- لا توجد أي جداول أو حقول لبيانات اللاعبين.

create extension if not exists pgcrypto with schema extensions;

create type public.member_role as enum ('coach', 'admin');
create type public.drill_status as enum ('draft', 'pending_review', 'verified');

-- ───────────────────────── الأعضاء ─────────────────────────
-- صف هنا = المستخدم يملك دخولًا. لا يُنشأ إلا عبر redeem_invite.
create table public.members (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  role        public.member_role not null default 'coach',
  invite_id   uuid,
  joined_at   timestamptz not null default now()
);

-- ───────────────────────── الدعوات ─────────────────────────
-- الرمز نفسه لا يُخزَّن أبدًا، فقط بصمته (SHA-256).
create table public.invites (
  id          uuid primary key default gen_random_uuid(),
  code_hash   text not null unique,
  email       text check (email is null or email = lower(email)),
  max_uses    int  not null default 1 check (max_uses between 1 and 100),
  used_count  int  not null default 0 check (used_count >= 0),
  expires_at  timestamptz not null default now() + interval '30 days',
  revoked_at  timestamptz,
  note        text check (char_length(note) <= 200),
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now()
);

-- محاولات استخدام الرموز (لتحديد عدد المحاولات الخاطئة).
create table public.invite_attempts (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references auth.users (id) on delete cascade,
  success      boolean not null,
  attempted_at timestamptz not null default now()
);
create index invite_attempts_user_time on public.invite_attempts (user_id, attempted_at);

-- طلبات الدعوة: تُحفظ فقط، ولا تمنح أي دخول.
create table public.invite_requests (
  id          uuid primary key default gen_random_uuid(),
  email       text not null check (char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  name        text check (char_length(name) <= 80),
  note        text check (char_length(note) <= 500),
  status      text not null default 'new' check (status in ('new', 'invited', 'declined')),
  created_at  timestamptz not null default now()
);

-- ───────────────────────── المحتوى ─────────────────────────
create table public.drills (
  id               uuid primary key default gen_random_uuid(),
  number           int  not null unique,
  title            text not null check (char_length(title) <= 120),
  positions        text[] not null default '{}',
  goals            text[] not null default '{}',
  is_closing       boolean not null default false,
  age_min          int  not null check (age_min between 6 and 21),
  age_max          int  not null check (age_max between 6 and 21),
  players_min      int  not null check (players_min >= 1),
  players_max      int  not null,
  players_text     text not null,
  area             text not null,
  duration_min     int  not null check (duration_min > 0),
  duration_text    text not null,
  intensity        text not null,
  setup            text[] not null default '{}',
  coaching_points  text[] not null default '{}',
  easier           text,
  harder           text,
  notes            text[] not null default '{}',
  diagram_kind     smallint not null default 0 check (diagram_kind between 0 and 3),
  status           public.drill_status not null default 'draft',
  reviewer_name    text check (char_length(reviewer_name) <= 120),
  reviewed_at      date,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (age_min <= age_max),
  check (players_min <= players_max),
  -- «موثّق» يُرفض دون اسم المراجع وتاريخ المراجعة.
  constraint verified_needs_review check (
    status <> 'verified' or (reviewer_name is not null and btrim(reviewer_name) <> '' and reviewed_at is not null)
  )
);

create table public.templates (
  id            uuid primary key default gen_random_uuid(),
  sort          int  not null default 0,
  title         text not null,
  age_min       int  not null check (age_min between 6 and 21),
  age_max       int  not null check (age_max between 6 and 21),
  duration_min  int  not null,
  phases        jsonb not null default '[]',
  created_at    timestamptz not null default now()
);

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
create trigger drills_touch before update on public.drills
  for each row execute function public.touch_updated_at();

-- ───────────────────────── دوال الصلاحيات ─────────────────────────
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m where m.user_id = auth.uid());
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members m where m.user_id = auth.uid() and m.role = 'admin');
$$;

-- استخدام رمز الدعوة. يعيد دور العضو.
create or replace function public.redeem_invite(p_code text) returns public.member_role
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_role  public.member_role;
  v_inv   public.invites%rowtype;
  v_fails int;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select role into v_role from public.members where user_id = v_uid;
  if found then return v_role; end if;

  select count(*) into v_fails from public.invite_attempts
   where user_id = v_uid and not success and attempted_at > now() - interval '1 hour';
  if v_fails >= 5 then
    raise exception 'too_many_attempts' using errcode = 'P0001';
  end if;

  select * into v_inv from public.invites
   where code_hash = encode(extensions.digest(upper(btrim(coalesce(p_code, ''))), 'sha256'), 'hex')
   for update;

  if not found
     or v_inv.revoked_at is not null
     or v_inv.expires_at <= now()
     or v_inv.used_count >= v_inv.max_uses
     or (v_inv.email is not null and v_inv.email <> v_email) then
    insert into public.invite_attempts (user_id, success) values (v_uid, false);
    -- رسالة واحدة لكل الحالات حتى لا نكشف سبب الرفض.
    return null;
  end if;

  insert into public.members (user_id, role, invite_id) values (v_uid, 'coach', v_inv.id);
  update public.invites set used_count = used_count + 1 where id = v_inv.id;
  insert into public.invite_attempts (user_id, success) values (v_uid, true);
  return 'coach';
end $$;

-- إنشاء دعوة (للمدير فقط). يعيد الرمز مرة واحدة ولا يُخزَّن.
create or replace function public.create_invite(
  p_email text default null, p_max_uses int default 1, p_days int default 30, p_note text default null
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea := extensions.gen_random_bytes(8);
  v_code  text := 'SPACE-';
  i int;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_days is null or p_days < 1 or p_days > 90 then
    raise exception 'invalid_days';
  end if;
  for i in 0..7 loop
    v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, i) % 32) + 1, 1);
  end loop;
  insert into public.invites (code_hash, email, max_uses, expires_at, note, created_by)
  values (encode(extensions.digest(v_code, 'sha256'), 'hex'),
          nullif(lower(btrim(p_email)), ''), coalesce(p_max_uses, 1),
          now() + make_interval(days => p_days), p_note, auth.uid());
  return v_code;
end $$;

revoke all on function public.redeem_invite(text) from public, anon;
revoke all on function public.create_invite(text, int, int, text) from public, anon;
grant execute on function public.redeem_invite(text) to authenticated;
grant execute on function public.create_invite(text, int, int, text) to authenticated;
grant execute on function public.is_member() to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- ───────────────────────── RLS ─────────────────────────
alter table public.members          enable row level security;
alter table public.invites          enable row level security;
alter table public.invite_attempts  enable row level security;
alter table public.invite_requests  enable row level security;
alter table public.drills           enable row level security;
alter table public.templates        enable row level security;

-- الأعضاء: كل مستخدم يرى صفه فقط، والمدير يرى الجميع. لا إضافة ولا تعديل من الواجهة.
create policy members_read on public.members for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- الدعوات: المدير فقط (قراءة وإلغاء). الإنشاء عبر create_invite.
create policy invites_admin_read on public.invites for select to authenticated using (public.is_admin());
create policy invites_admin_update on public.invites for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- invite_attempts: لا سياسات = لا وصول من الواجهة.

-- طلبات الدعوة: أي زائر يضيف طلبًا جديدًا فقط، والمدير وحده يقرأ ويعدّل.
create policy requests_insert on public.invite_requests for insert to anon, authenticated
  with check (status = 'new');
create policy requests_admin_read on public.invite_requests for select to authenticated using (public.is_admin());
create policy requests_admin_update on public.invite_requests for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- التمارين: الأعضاء يقرؤون غير المسودات، والمدير يقرأ ويكتب كل شيء.
create policy drills_member_read on public.drills for select to authenticated
  using ((public.is_member() and status <> 'draft') or public.is_admin());
create policy drills_admin_insert on public.drills for insert to authenticated with check (public.is_admin());
create policy drills_admin_update on public.drills for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy drills_admin_delete on public.drills for delete to authenticated using (public.is_admin());

-- القوالب: الأعضاء يقرؤون، والمدير يكتب.
create policy templates_member_read on public.templates for select to authenticated using (public.is_member());
create policy templates_admin_write on public.templates for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- صلاحيات الجداول (RLS يحدد الصفوف).
revoke all on public.members, public.invites, public.invite_attempts, public.invite_requests,
              public.drills, public.templates from anon, authenticated;
grant select on public.members to authenticated;
grant select, update on public.invites to authenticated;
grant insert on public.invite_requests to anon, authenticated;
grant select, update on public.invite_requests to authenticated;
grant select, insert, update, delete on public.drills, public.templates to authenticated;
