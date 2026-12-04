-- GRAFT core schema.
-- Every patient-related row carries clinic_id. Row level security keeps a patient
-- to their own rows and clinic staff to their own clinic. Photos reach the clinic
-- only while consent (a) is active. Helpers live in the private schema, which the
-- API does not expose.

create schema if not exists private;
grant usage on schema private to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.staff_role as enum ('owner', 'coordinator');
create type public.angle as enum ('front', 'crown', 'donor');
create type public.technique as enum ('FUE', 'DHI', 'FUT');
-- a: photos to the clinic for follow-up · b_blur / b_face: timelapse in clinic marketing · c: marketing messages
create type public.consent_kind as enum ('a', 'b_blur', 'b_face', 'c');
create type public.patient_language as enum ('en', 'de', 'es', 'fr', 'ar', 'tr');

-- 244 random bits from two v4 UUIDs; avoids depending on pgcrypto's schema.
create function private.random_token() returns text
language sql volatile set search_path = '' as $$
  select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
$$;

create function private.random_code(len int) returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('abcdefghjkmnpqrstuvwxyz23456789', 1 + floor(random() * 31)::int, 1), '')
  from generate_series(1, len)
$$;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  join_code text not null unique check (join_code ~ '^[A-Z0-9]{6}$'),
  primary_color text not null default '#2F4B3C' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  logo_path text,
  whatsapp text check (whatsapp ~ '^\+[0-9]{8,15}$'),
  review_google_url text check (review_google_url ~ '^https://'),
  review_trustpilot_url text check (review_trustpilot_url ~ '^https://'),
  default_language public.patient_language not null default 'en',
  status text not null default 'pilot' check (status in ('pilot', 'active', 'paused')),
  created_at timestamptz not null default now()
);

create table public.clinic_staff (
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.staff_role not null,
  created_at timestamptz not null default now(),
  primary key (clinic_id, user_id)
);
create index clinic_staff_user_idx on public.clinic_staff (user_id);

create table public.patients (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete restrict,
  user_id uuid not null unique references auth.users (id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 60),
  last_name text check (char_length(last_name) <= 60),
  country text check (country ~ '^[A-Z]{2}$'),
  language public.patient_language not null default 'en',
  created_at timestamptz not null default now(),
  last_active_at timestamptz not null default now()
);
create index patients_clinic_idx on public.patients (clinic_id);

create table public.procedures (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id),
  patient_id uuid not null references public.patients (id) on delete cascade,
  op_date date not null,
  technique public.technique not null,
  grafts integer check (grafts between 100 and 8000),
  zones text[] not null default '{}' check (zones <@ array['hairline', 'mid', 'crown']),
  created_at timestamptz not null default now(),
  unique (patient_id, op_date)
);
create index procedures_clinic_idx on public.procedures (clinic_id);

create table public.photo_sessions (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id),
  patient_id uuid not null references public.patients (id) on delete cascade,
  procedure_id uuid not null references public.procedures (id) on delete cascade,
  planned_day integer not null check (planned_day between 0 and 400),
  due_date date not null,
  taken_at timestamptz,
  unique (procedure_id, planned_day)
);
create index photo_sessions_clinic_idx on public.photo_sessions (clinic_id);
create index photo_sessions_patient_idx on public.photo_sessions (patient_id);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id),
  patient_id uuid not null references public.patients (id) on delete cascade,
  session_id uuid not null references public.photo_sessions (id) on delete cascade,
  angle public.angle not null,
  storage_path text not null unique,
  taken_at timestamptz not null,
  aligned boolean not null default false,
  width integer check (width > 0),
  height integer check (height > 0),
  created_at timestamptz not null default now(),
  unique (session_id, angle)
);
create index photos_clinic_idx on public.photos (clinic_id);
create index photos_patient_idx on public.photos (patient_id);

-- Versioned, timestamped and revocable. Only revocation may change a row.
create table public.consents (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id),
  patient_id uuid not null references public.patients (id) on delete cascade,
  kind public.consent_kind not null,
  version text not null check (version ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}(\.[0-9]+)?$'),
  language public.patient_language not null,
  text_sha256 text not null check (text_sha256 ~ '^[0-9a-f]{64}$'),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  check (revoked_at is null or revoked_at >= granted_at)
);
create unique index consents_one_active_idx on public.consents (patient_id, kind) where revoked_at is null;
create index consents_clinic_idx on public.consents (clinic_id);

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id),
  patient_id uuid not null references public.patients (id) on delete cascade,
  month smallint not null check (month in (3, 6, 9, 12)),
  score smallint not null check (score between 1 and 5),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (patient_id, month)
);
create index ratings_clinic_idx on public.ratings (clinic_id);

-- A red-flag symptom the patient tapped ("write to your clinic"). No diagnosis is stored.
create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id),
  patient_id uuid not null references public.patients (id) on delete cascade,
  symptom text not null check (symptom ~ '^[a-z_]{2,40}$'),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users (id) on delete set null
);
create index alerts_clinic_idx on public.alerts (clinic_id);

-- Tracking only in the MVP: no payout or reward.
create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id),
  patient_id uuid unique references public.patients (id) on delete set null,
  code text not null unique check (code ~ '^[a-z0-9]{8}$'),
  created_at timestamptz not null default now()
);
create index referrals_clinic_idx on public.referrals (clinic_id);

create table public.referral_events (
  id bigint generated always as identity primary key,
  clinic_id uuid not null references public.clinics (id),
  referral_id uuid not null references public.referrals (id) on delete cascade,
  kind text not null check (kind in ('click', 'signup')),
  created_at timestamptz not null default now()
);
create index referral_events_clinic_idx on public.referral_events (clinic_id);

-- Clinic edits to guide texts. content_key examples: phase.shedding.do, symptom.fever.text
create table public.content_overrides (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  content_key text not null check (content_key ~ '^[a-z0-9_.]{3,80}$'),
  language public.patient_language not null,
  body text not null check (char_length(body) between 1 and 600),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (clinic_id, content_key, language)
);

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  clinic_id uuid not null references public.clinics (id) on delete cascade,
  token text not null unique default private.random_token(),
  first_name text check (char_length(first_name) between 1 and 60),
  language public.patient_language not null default 'en',
  op_date date,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days',
  redeemed_at timestamptz,
  redeemed_patient_id uuid references public.patients (id) on delete set null
);
create index invites_clinic_idx on public.invites (clinic_id);

-- Product metrics the clinic panel reports on. No health data; patient_id is
-- cleared when the account is deleted, so only anonymous counts remain.
create table public.engagement_events (
  id bigint generated always as identity primary key,
  clinic_id uuid not null references public.clinics (id),
  patient_id uuid references public.patients (id) on delete set null,
  kind text not null check (kind in ('review_link_click', 'whatsapp_open', 'normal_check', 'timelapse_export')),
  created_at timestamptz not null default now()
);
create index engagement_events_clinic_idx on public.engagement_events (clinic_id);

-- Written only by triggers and functions below. No names, emails or texts.
create table public.audit_log (
  id bigint generated always as identity primary key,
  clinic_id uuid references public.clinics (id) on delete cascade,
  actor uuid,
  action text not null,
  subject_table text,
  subject_id uuid,
  details jsonb not null default '{}',
  at timestamptz not null default now()
);
create index audit_log_clinic_idx on public.audit_log (clinic_id, at desc);

-- ---------------------------------------------------------------------------
-- Helpers used by policies. Security definer so a policy can read the tables
-- it guards without recursing into their own policies.
-- ---------------------------------------------------------------------------
create function private.my_patient_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.patients where user_id = (select auth.uid())
$$;

create function private.my_patient_clinic() returns uuid
language sql stable security definer set search_path = '' as $$
  select clinic_id from public.patients where user_id = (select auth.uid())
$$;

create function private.is_staff(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.clinic_staff where clinic_id = c and user_id = (select auth.uid()))
$$;

create function private.is_owner(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.clinic_staff where clinic_id = c and user_id = (select auth.uid()) and role = 'owner')
$$;

create function private.has_consent(p uuid, k public.consent_kind) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.consents where patient_id = p and kind = k and revoked_at is null)
$$;

create function private.try_uuid(s text) returns uuid
language plpgsql immutable set search_path = '' as $$
begin
  return s::uuid;
exception when others then
  return null;
end $$;

-- Storage paths are <clinic_id>/<patient_id>/<file>.
create function private.staff_can_read_photo(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_staff(private.try_uuid(split_part(path, '/', 1)))
     and private.has_consent(private.try_uuid(split_part(path, '/', 2)), 'a')
$$;

grant execute on all functions in schema private to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------
-- clinic_id always comes from the patient, whatever the client sent.
create function private.stamp_clinic() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.patient_id is null then
    raise exception 'patient_id is required';
  end if;
  select clinic_id into new.clinic_id from public.patients where id = new.patient_id;
  if new.clinic_id is null then
    raise exception 'unknown patient';
  end if;
  return new;
end $$;

create trigger stamp_clinic before insert or update of patient_id, clinic_id on public.procedures
  for each row execute function private.stamp_clinic();
create trigger stamp_clinic before insert or update of patient_id, clinic_id on public.photo_sessions
  for each row execute function private.stamp_clinic();
create trigger stamp_clinic before insert or update of patient_id, clinic_id on public.photos
  for each row execute function private.stamp_clinic();
create trigger stamp_clinic before insert or update of patient_id, clinic_id on public.consents
  for each row execute function private.stamp_clinic();
create trigger stamp_clinic before insert or update of patient_id, clinic_id on public.ratings
  for each row execute function private.stamp_clinic();
create trigger stamp_clinic before insert or update of patient_id, clinic_id on public.alerts
  for each row execute function private.stamp_clinic();
create trigger stamp_clinic before insert on public.engagement_events
  for each row execute function private.stamp_clinic();

-- Server time for consent records; only revocation can change one.
create function private.guard_consent() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.granted_at := now();
    new.revoked_at := null;
    return new;
  end if;
  if old.revoked_at is not null then
    raise exception 'consent already revoked';
  end if;
  if new.revoked_at is null
     or (new.kind, new.version, new.language, new.text_sha256, new.granted_at, new.patient_id)
        is distinct from (old.kind, old.version, old.language, old.text_sha256, old.granted_at, old.patient_id) then
    raise exception 'consents are immutable; only revocation is allowed';
  end if;
  new.revoked_at := now();
  return new;
end $$;

create trigger guard_consent before insert or update on public.consents
  for each row execute function private.guard_consent();

create function private.stamp_editor() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_by := (select auth.uid());
  new.updated_at := now();
  return new;
end $$;

create trigger stamp_editor before insert or update on public.content_overrides
  for each row execute function private.stamp_editor();

create function private.stamp_resolver() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.resolved_at is not null and old.resolved_at is null then
    new.resolved_by := (select auth.uid());
    new.resolved_at := now();
  end if;
  return new;
end $$;

create trigger stamp_resolver before update on public.alerts
  for each row execute function private.stamp_resolver();

create function private.stamp_invite() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.created_by := (select auth.uid());
  new.redeemed_at := null;
  new.redeemed_patient_id := null;
  return new;
end $$;

create trigger stamp_invite before insert on public.invites
  for each row execute function private.stamp_invite();

create function private.audit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  row_data jsonb := to_jsonb(coalesce(new, old));
  action text := tg_argv[0];
begin
  if tg_table_name = 'consents' and tg_op = 'UPDATE' then
    action := 'consent.revoked';
  end if;
  insert into public.audit_log (clinic_id, actor, action, subject_table, subject_id, details)
  values (
    private.try_uuid(row_data ->> 'clinic_id'),
    (select auth.uid()),
    action,
    tg_table_name,
    private.try_uuid(coalesce(row_data ->> 'id', row_data ->> 'user_id')),
    case tg_table_name
      when 'consents' then jsonb_build_object('kind', row_data ->> 'kind', 'version', row_data ->> 'version')
      when 'clinic_staff' then jsonb_build_object('role', row_data ->> 'role')
      else '{}'::jsonb
    end
  );
  return null;
end $$;

create trigger audit_consent_grant after insert on public.consents
  for each row execute function private.audit('consent.granted');
create trigger audit_consent_revoke after update on public.consents
  for each row execute function private.audit('consent.revoked');
create trigger audit_staff_add after insert on public.clinic_staff
  for each row execute function private.audit('staff.added');
create trigger audit_staff_remove after delete on public.clinic_staff
  for each row execute function private.audit('staff.removed');
create trigger audit_invite after insert on public.invites
  for each row execute function private.audit('invite.created');
create trigger audit_patient_delete after delete on public.patients
  for each row execute function private.audit('patient.deleted');

-- ---------------------------------------------------------------------------
-- Privileges. Granted explicitly, so the schema does not depend on the project's
-- "grant API access to new tables automatically" setting (off for GRAFT). Signed-in
-- users get table rights, row level security decides which rows; anonymous gets none.
-- ---------------------------------------------------------------------------
grant select, insert, update, delete on all tables in schema public to authenticated, service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;

revoke update on public.clinics from authenticated;
grant update (name, primary_color, logo_path, whatsapp, review_google_url, review_trustpilot_url, default_language)
  on public.clinics to authenticated;

revoke update on public.patients from authenticated;
grant update (first_name, last_name, country, language, last_active_at) on public.patients to authenticated;

revoke update on public.alerts from authenticated;
grant update (resolved_at) on public.alerts to authenticated;

revoke update on public.consents from authenticated;
grant update (revoked_at) on public.consents to authenticated;

revoke update on public.photo_sessions from authenticated;
grant update (taken_at, due_date) on public.photo_sessions to authenticated;

revoke insert, update, delete on public.audit_log from authenticated;
revoke insert, update, delete on public.referrals from authenticated;
revoke insert, update, delete on public.referral_events from authenticated;
revoke update on public.invites from authenticated;
revoke update, delete on public.ratings from authenticated;
revoke update, delete on public.engagement_events from authenticated;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.clinics enable row level security;
alter table public.clinic_staff enable row level security;
alter table public.patients enable row level security;
alter table public.procedures enable row level security;
alter table public.photo_sessions enable row level security;
alter table public.photos enable row level security;
alter table public.consents enable row level security;
alter table public.ratings enable row level security;
alter table public.alerts enable row level security;
alter table public.referrals enable row level security;
alter table public.referral_events enable row level security;
alter table public.content_overrides enable row level security;
alter table public.invites enable row level security;
alter table public.engagement_events enable row level security;
alter table public.audit_log enable row level security;

-- clinics
create policy clinics_read on public.clinics for select to authenticated
  using (private.is_staff(id) or id = private.my_patient_clinic());
create policy clinics_owner_update on public.clinics for update to authenticated
  using (private.is_owner(id)) with check (private.is_owner(id));

-- clinic_staff
create policy staff_read on public.clinic_staff for select to authenticated
  using (private.is_staff(clinic_id));
create policy staff_owner_insert on public.clinic_staff for insert to authenticated
  with check (private.is_owner(clinic_id));
create policy staff_owner_update on public.clinic_staff for update to authenticated
  using (private.is_owner(clinic_id)) with check (private.is_owner(clinic_id));
create policy staff_owner_delete on public.clinic_staff for delete to authenticated
  using (private.is_owner(clinic_id) and user_id <> (select auth.uid()));

-- patients: created only through redeem_invite / join_clinic, deleted with the account
create policy patients_read on public.patients for select to authenticated
  using (user_id = (select auth.uid()) or private.is_staff(clinic_id));
create policy patients_self_update on public.patients for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- procedures and photo sessions: the patient keeps them, staff read them
create policy procedures_read on public.procedures for select to authenticated
  using (patient_id = private.my_patient_id() or private.is_staff(clinic_id));
create policy procedures_self_insert on public.procedures for insert to authenticated
  with check (patient_id = private.my_patient_id());
create policy procedures_self_update on public.procedures for update to authenticated
  using (patient_id = private.my_patient_id()) with check (patient_id = private.my_patient_id());

create policy sessions_read on public.photo_sessions for select to authenticated
  using (patient_id = private.my_patient_id() or private.is_staff(clinic_id));
create policy sessions_self_insert on public.photo_sessions for insert to authenticated
  with check (patient_id = private.my_patient_id());
create policy sessions_self_update on public.photo_sessions for update to authenticated
  using (patient_id = private.my_patient_id()) with check (patient_id = private.my_patient_id());

-- photos: uploaded only with consent (a); staff see them only while it is active
create policy photos_self_read on public.photos for select to authenticated
  using (patient_id = private.my_patient_id());
create policy photos_staff_read on public.photos for select to authenticated
  using (private.is_staff(clinic_id) and private.has_consent(patient_id, 'a'));
create policy photos_self_insert on public.photos for insert to authenticated
  with check (
    patient_id = private.my_patient_id()
    and private.has_consent(patient_id, 'a')
    and storage_path like clinic_id::text || '/' || patient_id::text || '/%'
  );
create policy photos_self_delete on public.photos for delete to authenticated
  using (patient_id = private.my_patient_id());

-- consents
create policy consents_read on public.consents for select to authenticated
  using (patient_id = private.my_patient_id() or private.is_staff(clinic_id));
create policy consents_self_insert on public.consents for insert to authenticated
  with check (patient_id = private.my_patient_id());
create policy consents_self_revoke on public.consents for update to authenticated
  using (patient_id = private.my_patient_id()) with check (patient_id = private.my_patient_id());

-- ratings: shown to every patient at months 3, 6, 9 and 12; never filtered by score
create policy ratings_read on public.ratings for select to authenticated
  using (patient_id = private.my_patient_id() or private.is_staff(clinic_id));
create policy ratings_self_insert on public.ratings for insert to authenticated
  with check (patient_id = private.my_patient_id());

-- alerts
create policy alerts_read on public.alerts for select to authenticated
  using (patient_id = private.my_patient_id() or private.is_staff(clinic_id));
create policy alerts_self_insert on public.alerts for insert to authenticated
  with check (patient_id = private.my_patient_id());
create policy alerts_staff_resolve on public.alerts for update to authenticated
  using (private.is_staff(clinic_id)) with check (private.is_staff(clinic_id));

-- referrals
create policy referrals_read on public.referrals for select to authenticated
  using (patient_id = private.my_patient_id() or private.is_staff(clinic_id));
create policy referral_events_staff_read on public.referral_events for select to authenticated
  using (private.is_staff(clinic_id));

-- content overrides: staff edit, the clinic's patients read
create policy content_read on public.content_overrides for select to authenticated
  using (private.is_staff(clinic_id) or clinic_id = private.my_patient_clinic());
create policy content_staff_insert on public.content_overrides for insert to authenticated
  with check (private.is_staff(clinic_id));
create policy content_staff_update on public.content_overrides for update to authenticated
  using (private.is_staff(clinic_id)) with check (private.is_staff(clinic_id));
create policy content_staff_delete on public.content_overrides for delete to authenticated
  using (private.is_staff(clinic_id));

-- invites
create policy invites_staff_read on public.invites for select to authenticated
  using (private.is_staff(clinic_id));
create policy invites_staff_insert on public.invites for insert to authenticated
  with check (private.is_staff(clinic_id));
create policy invites_staff_delete on public.invites for delete to authenticated
  using (private.is_staff(clinic_id) and redeemed_at is null);

-- engagement events
create policy events_self_insert on public.engagement_events for insert to authenticated
  with check (patient_id = private.my_patient_id());
create policy events_staff_read on public.engagement_events for select to authenticated
  using (private.is_staff(clinic_id));

-- audit log: owners only
create policy audit_owner_read on public.audit_log for select to authenticated
  using (private.is_owner(clinic_id));

-- ---------------------------------------------------------------------------
-- Functions the apps call
-- ---------------------------------------------------------------------------
create function private.record_signup(p_clinic uuid, p_ref text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.referrals;
begin
  if p_ref is null then
    return;
  end if;
  select * into r from public.referrals where code = lower(p_ref) and clinic_id = p_clinic;
  if found then
    insert into public.referral_events (clinic_id, referral_id, kind) values (r.clinic_id, r.id, 'signup');
  end if;
end $$;

-- Patient signs up from an invite link or QR.
create function public.redeem_invite(p_token text, p_first_name text default null,
  p_language public.patient_language default null, p_ref text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  inv public.invites;
  pid uuid;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if exists (select 1 from public.patients where user_id = uid) then
    raise exception 'already_registered';
  end if;
  select * into inv from public.invites where token = p_token for update;
  if not found or inv.redeemed_at is not null or inv.expires_at < now() then
    raise exception 'invite_invalid';
  end if;
  insert into public.patients (clinic_id, user_id, first_name, language)
  values (inv.clinic_id, uid, coalesce(nullif(trim(p_first_name), ''), inv.first_name, 'Patient'), coalesce(p_language, inv.language))
  returning id into pid;
  update public.invites set redeemed_at = now(), redeemed_patient_id = pid where id = inv.id;
  insert into public.audit_log (clinic_id, actor, action, subject_table, subject_id)
  values (inv.clinic_id, uid, 'invite.redeemed', 'invites', inv.id);
  perform private.record_signup(inv.clinic_id, p_ref);
  return pid;
end $$;

-- Patient signs up with the clinic's six-character code.
create function public.join_clinic(p_code text, p_first_name text,
  p_language public.patient_language default null, p_ref text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := (select auth.uid());
  c public.clinics;
  pid uuid;
begin
  if uid is null then
    raise exception 'not_authenticated';
  end if;
  if exists (select 1 from public.patients where user_id = uid) then
    raise exception 'already_registered';
  end if;
  select * into c from public.clinics where join_code = upper(trim(p_code)) and status <> 'paused';
  if not found then
    raise exception 'code_invalid';
  end if;
  insert into public.patients (clinic_id, user_id, first_name, language)
  values (c.id, uid, coalesce(nullif(trim(p_first_name), ''), 'Patient'), coalesce(p_language, c.default_language))
  returning id into pid;
  perform private.record_signup(c.id, p_ref);
  return pid;
end $$;

-- The patient's personal referral code, created on first use.
create function public.my_referral_code() returns text
language plpgsql security definer set search_path = '' as $$
declare
  pid uuid := private.my_patient_id();
  existing text;
  fresh text;
begin
  if pid is null then
    raise exception 'not_a_patient';
  end if;
  select code into existing from public.referrals where patient_id = pid;
  if existing is not null then
    return existing;
  end if;
  loop
    fresh := private.random_code(8);
    begin
      insert into public.referrals (clinic_id, patient_id, code)
      values (private.my_patient_clinic(), pid, fresh);
      return fresh;
    exception when unique_violation then
      -- another code collided; try again
    end;
  end loop;
end $$;

-- Called by the public referral landing page. Unknown codes are ignored.
create function public.track_referral_click(p_code text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  r public.referrals;
begin
  select * into r from public.referrals where code = lower(p_code);
  if found then
    insert into public.referral_events (clinic_id, referral_id, kind) values (r.clinic_id, r.id, 'click');
  end if;
end $$;

revoke execute on function public.redeem_invite(text, text, public.patient_language, text) from public, anon;
revoke execute on function public.join_clinic(text, text, public.patient_language, text) from public, anon;
revoke execute on function public.my_referral_code() from public, anon;
revoke execute on function public.track_referral_click(text) from public;
grant execute on function public.redeem_invite(text, text, public.patient_language, text) to authenticated;
grant execute on function public.join_clinic(text, text, public.patient_language, text) to authenticated;
grant execute on function public.my_referral_code() to authenticated;
grant execute on function public.track_referral_click(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storage: patient photos are private; clinic logos are public files.
-- Paths: patient-photos/<clinic_id>/<patient_id>/<photo_id>.jpg, clinic-assets/<clinic_id>/<file>
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public) values ('patient-photos', 'patient-photos', false)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('clinic-assets', 'clinic-assets', true)
  on conflict (id) do nothing;

create policy "patient uploads own photo with consent a" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'patient-photos'
    and split_part(name, '/', 1) = private.my_patient_clinic()::text
    and split_part(name, '/', 2) = private.my_patient_id()::text
    and private.has_consent(private.my_patient_id(), 'a')
  );
create policy "patient reads own photos" on storage.objects for select to authenticated
  using (bucket_id = 'patient-photos' and split_part(name, '/', 2) = private.my_patient_id()::text);
create policy "staff read consented photos" on storage.objects for select to authenticated
  using (bucket_id = 'patient-photos' and private.staff_can_read_photo(name));
create policy "patient deletes own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'patient-photos' and split_part(name, '/', 2) = private.my_patient_id()::text);

-- Public bucket: files are served by URL; this lets staff list them in the panel.
create policy "staff list clinic assets" on storage.objects for select to authenticated
  using (bucket_id = 'clinic-assets' and private.is_staff(private.try_uuid(split_part(name, '/', 1))));
create policy "owner uploads clinic assets" on storage.objects for insert to authenticated
  with check (bucket_id = 'clinic-assets' and private.is_owner(private.try_uuid(split_part(name, '/', 1))));
create policy "owner replaces clinic assets" on storage.objects for update to authenticated
  using (bucket_id = 'clinic-assets' and private.is_owner(private.try_uuid(split_part(name, '/', 1))))
  with check (bucket_id = 'clinic-assets' and private.is_owner(private.try_uuid(split_part(name, '/', 1))));
create policy "owner deletes clinic assets" on storage.objects for delete to authenticated
  using (bucket_id = 'clinic-assets' and private.is_owner(private.try_uuid(split_part(name, '/', 1))));
