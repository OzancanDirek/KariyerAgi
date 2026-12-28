-- Yapay zekâ ile hazırlanan alıştırma testleri: kalıcı banka, günlük hak ve aynı beceri için tek üretim.
-- Tekrar çalıştırılabilir. Mevcut testlere ve sonuçlara dokunmaz.
begin;

create table if not exists public.yapay_zeka_testleri (
  beceri_id uuid primary key references public.beceriler(id) on delete cascade,
  banka_kodu text not null unique,
  banka jsonb not null check (jsonb_typeof(banka) = 'object'),
  olusturma_tarihi timestamptz not null default now()
);

create table if not exists public.beceri_testi_istekleri (
  id uuid primary key default gen_random_uuid(),
  kullanici_id uuid not null references public.sistem_kullanicilari(id) on delete cascade,
  beceri_id uuid not null references public.beceriler(id) on delete cascade,
  meslek_id uuid,
  gun date not null,
  durum text not null default 'hazirlaniyor' check (durum in ('hazirlaniyor', 'tamamlandi', 'basarisiz')),
  olusturma_tarihi timestamptz not null default now()
);
create index if not exists beceri_testi_istekleri_gun_idx on public.beceri_testi_istekleri(gun, kullanici_id);
create index if not exists beceri_testi_istekleri_beceri_idx on public.beceri_testi_istekleri(beceri_id) where durum = 'hazirlaniyor';

alter table public.yapay_zeka_testleri enable row level security;
alter table public.beceri_testi_istekleri enable row level security;
revoke all on public.yapay_zeka_testleri, public.beceri_testi_istekleri from anon, authenticated;
grant select, insert, update on public.yapay_zeka_testleri, public.beceri_testi_istekleri to service_role;

-- Kişi başına günde 3, bütün sistemde günde 40 yeni test. Hazır testi açmak hak harcamaz.
create or replace function public.beceri_testi_ayir(p_beceri_id uuid, p_meslek_id uuid default null)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare v_user uuid := auth.uid(); v_gun date := (now() at time zone 'Europe/Istanbul')::date;
begin
  if v_user is null then raise exception 'Oturum gerekli'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('skill-quiz-generation', 0));
  if exists (select 1 from public.yapay_zeka_testleri where beceri_id = p_beceri_id) then return 'hazir'; end if;
  if exists (select 1 from public.beceri_testi_istekleri where beceri_id = p_beceri_id and durum = 'hazirlaniyor'
             and olusturma_tarihi > now() - interval '4 minutes') then return 'hazirlaniyor'; end if;
  if (select count(*) from public.beceri_testi_istekleri where kullanici_id = v_user and gun = v_gun) >= 3
     or (select count(*) from public.beceri_testi_istekleri where gun = v_gun) >= 40 then return 'sinir'; end if;
  insert into public.beceri_testi_istekleri(kullanici_id, beceri_id, meslek_id, gun) values (v_user, p_beceri_id, p_meslek_id, v_gun);
  return 'ayrildi';
end; $$;
revoke all on function public.beceri_testi_ayir(uuid, uuid) from public, anon;
grant execute on function public.beceri_testi_ayir(uuid, uuid) to authenticated;

commit;
