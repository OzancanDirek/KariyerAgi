begin;
create table if not exists public.yazi_istekleri (
  id uuid primary key default gen_random_uuid(),
  kullanici_id uuid not null references public.sistem_kullanicilari(id) on delete cascade,
  gun date not null,
  olusturma_tarihi timestamptz not null default now()
);
create index if not exists yazi_istekleri_user_day_idx on public.yazi_istekleri(kullanici_id,gun);
alter table public.yazi_istekleri enable row level security;
revoke all on public.yazi_istekleri from anon, authenticated;
create or replace function public.yazi_hakki_ayir()
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_gun date := (now() at time zone 'Europe/Istanbul')::date;
begin
  if v_user is null then raise exception 'Oturum gerekli'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('writing:' || v_user::text, 0));
  if (select count(*) from public.yazi_istekleri where kullanici_id=v_user and gun=v_gun) >= 10 then return false; end if;
  insert into public.yazi_istekleri(kullanici_id,gun) values(v_user,v_gun);
  return true;
end; $$;
revoke all on function public.yazi_hakki_ayir() from public, anon;
grant execute on function public.yazi_hakki_ayir() to authenticated;
commit;
