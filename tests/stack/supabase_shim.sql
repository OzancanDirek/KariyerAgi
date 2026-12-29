-- Yalnız yerel testler içindir: Supabase'in hazır getirdiği rol, şema ve işlevlerin sade karşılıkları.
do $$ begin
  if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname='service_role') then create role service_role nologin bypassrls; end if;
  if not exists (select 1 from pg_roles where rolname='supabase_auth_admin') then create role supabase_auth_admin nologin; end if;
end $$;
alter role service_role bypassrls;
create schema if not exists extensions;
create schema auth; create schema storage; create schema cron; create schema net; create schema vault;
create extension if not exists pg_trgm with schema extensions;
create extension if not exists pgcrypto with schema extensions;
grant usage on schema public, auth, storage, extensions to anon, authenticated, service_role;
-- Supabase varsayılanı: public şemasındaki yeni nesneler üç role de açıktır, erişimi RLS sınırlar.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;

create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text unique, encrypted_password text, email_confirmed_at timestamptz,
  raw_user_meta_data jsonb default '{}', raw_app_meta_data jsonb default '{}',
  banned_until timestamptz, created_at timestamptz default now(), updated_at timestamptz default now(), deleted_at timestamptz
);
create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users on delete cascade, created_at timestamptz default now());
create table auth.refresh_tokens (id bigserial primary key, token text unique, user_id text, session_id uuid references auth.sessions on delete cascade, revoked boolean default false);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt()->>'role' $$;
grant execute on all functions in schema auth to anon, authenticated, service_role;

create table storage.buckets (id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[]);
create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets, name text, owner uuid, metadata jsonb, created_at timestamptz default now(), unique (bucket_id, name));
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select (string_to_array(name,'/'))[1:array_length(string_to_array(name,'/'),1)-1] $$;
grant all on storage.objects, storage.buckets to authenticated, service_role;

create function cron.schedule(text, text, text) returns bigint language sql as $$ select 1::bigint $$;
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 1000) returns bigint language sql as $$ select 1::bigint $$;
create table vault.decrypted_secrets (name text, decrypted_secret text);

-- Mobil uygulamanın eski test sonuçları: canlıda vardır, göç dosyası depoda yoktur. API yalnız okur.
create table if not exists public.mobil_quiz_sonuclari (id uuid primary key default gen_random_uuid(), kullanici_id uuid default auth.uid(), sinav_kodu text, sinav_turu text, dogru_sayisi int, soru_sayisi int, cozulme_tarihi timestamptz default now());
alter table public.mobil_quiz_sonuclari enable row level security;
create policy kendi on public.mobil_quiz_sonuclari for select to authenticated using (kullanici_id = auth.uid());
