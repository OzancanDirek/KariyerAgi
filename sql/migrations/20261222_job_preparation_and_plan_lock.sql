-- 1) İlana hazırlık adımları hesapta saklanır (web ve mobil aynı ilerlemeyi görür).
-- 2) Aynı yol haritası isteği aynı anda iki kez gelirse tek plan kalır.
begin;

create table if not exists public.ilan_hazirliklari (
  kullanici_id uuid not null references public.sistem_kullanicilari(id) on delete cascade,
  -- Pathora ilanında ilanın kimliği, yurt dışı ilanında "arbeitnow:..." biçimindeki kaynak kimliği.
  ilan_kimligi text not null check (char_length(ilan_kimligi) between 3 and 260),
  beceri_tamam boolean not null default false,
  ogrenilen_beceri text check (char_length(ogrenilen_beceri) <= 80),
  cv_hazir boolean not null default false,
  prova_yapildi boolean not null default false,
  basvuruldu boolean not null default false,
  olusturma_tarihi timestamptz not null default now(),
  guncelleme_tarihi timestamptz not null default now(),
  primary key (kullanici_id, ilan_kimligi)
);

alter table public.ilan_hazirliklari enable row level security;
revoke all on public.ilan_hazirliklari from anon, authenticated;
grant select, insert, update on public.ilan_hazirliklari to authenticated;

drop policy if exists ilan_hazirliklari_okur on public.ilan_hazirliklari;
create policy ilan_hazirliklari_okur on public.ilan_hazirliklari
  for select to authenticated using (kullanici_id = (select auth.uid()));
drop policy if exists ilan_hazirliklari_ekler on public.ilan_hazirliklari;
create policy ilan_hazirliklari_ekler on public.ilan_hazirliklari
  for insert to authenticated with check (kullanici_id = (select auth.uid()));
drop policy if exists ilan_hazirliklari_gunceller on public.ilan_hazirliklari;
create policy ilan_hazirliklari_gunceller on public.ilan_hazirliklari
  for update to authenticated using (kullanici_id = (select auth.uid())) with check (kullanici_id = (select auth.uid()));

-- Boş (null) gelen alan değişmez; böylece iki cihaz birbirinin adımını silmez.
create or replace function public.ilan_hazirligi_kaydet(
  p_ilan text, p_beceri boolean default null, p_ogrenilen text default null,
  p_cv boolean default null, p_prova boolean default null, p_basvuruldu boolean default null
)
returns setof public.ilan_hazirliklari
language plpgsql security invoker set search_path = '' as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Oturum gereklidir'; end if;
  return query
  insert into public.ilan_hazirliklari as h
    (kullanici_id, ilan_kimligi, beceri_tamam, ogrenilen_beceri, cv_hazir, prova_yapildi, basvuruldu)
  values (v_user, p_ilan, coalesce(p_beceri, false), p_ogrenilen, coalesce(p_cv, false),
          coalesce(p_prova, false), coalesce(p_basvuruldu, false))
  on conflict (kullanici_id, ilan_kimligi) do update set
    beceri_tamam = coalesce(p_beceri, h.beceri_tamam),
    ogrenilen_beceri = coalesce(p_ogrenilen, h.ogrenilen_beceri),
    cv_hazir = coalesce(p_cv, h.cv_hazir),
    prova_yapildi = coalesce(p_prova, h.prova_yapildi),
    basvuruldu = coalesce(p_basvuruldu, h.basvuruldu),
    guncelleme_tarihi = now()
  returning h.*;
end;
$$;
revoke all on function public.ilan_hazirligi_kaydet(text, boolean, text, boolean, boolean, boolean) from public, anon;
grant execute on function public.ilan_hazirligi_kaydet(text, boolean, text, boolean, boolean, boolean) to authenticated;

-- Plan kaydı eski görevleri kapatıp yenilerini ekler. Aynı anda gelen iki istek ikisi de ekleyebiliyordu.
-- Kilit, kapatma adımından önce alınır; ikinci istek birinciyi bekler ve onun görevlerini de kapatır.
-- Fonksiyonların geri kalanı 20261130_roadmap_task_detail.sql ile aynıdır.
create or replace function public.aday_yol_haritasi_plani_kaydet(p_meslek_id uuid, p_gorevler jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Oturum gereklidir';
  end if;
  if jsonb_typeof(p_gorevler) <> 'array' or jsonb_array_length(p_gorevler) < 1 or jsonb_array_length(p_gorevler) > 32 then
    raise exception 'Geçersiz görev listesi';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_gorevler) as task(beceri_id uuid)
    where not exists (select 1 from public.meslek_becerileri mb where mb.meslek_id = p_meslek_id and mb.beceri_id = task.beceri_id)
  ) then
    raise exception 'Görev becerisi seçilen mesleğe ait değil';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('plan:' || auth.uid()::text || ':' || p_meslek_id::text, 0));
  update public.aday_yol_haritasi_gorevleri
  set is_deleted = true
  where aday_id = auth.uid() and meslek_id = p_meslek_id and is_deleted = false;
  insert into public.aday_yol_haritasi_gorevleri
    (aday_id, meslek_id, beceri_id, hafta, son_tarih, baslik, aciklama, tur, oncelik, tahmini_saat, detay)
  select auth.uid(), p_meslek_id, task.beceri_id, task.hafta, task.son_tarih,
         task.baslik, task.aciklama, task.tur, task.oncelik, task.tahmini_saat, coalesce(task.detay, '{}'::jsonb)
  from jsonb_to_recordset(p_gorevler) as task(
    beceri_id uuid, hafta integer, son_tarih date, baslik text, aciklama text, tur text, oncelik text, tahmini_saat smallint, detay jsonb
  );
end;
$$;
revoke all on function public.aday_yol_haritasi_plani_kaydet(uuid, jsonb) from public;
grant execute on function public.aday_yol_haritasi_plani_kaydet(uuid, jsonb) to authenticated;

create or replace function public.aday_ozel_meslek_plani_kaydet(p_taslak_id uuid, p_gorevler jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  approved_skills jsonb;
begin
  select onaylananlar into approved_skills
  from public.aday_ozel_meslek_taslaklari
  where id = p_taslak_id and aday_id = auth.uid() and durum = 'confirmed';

  if approved_skills is null then
    raise exception 'Onaylanmis meslek bulunamadi';
  end if;
  if p_gorevler is null or jsonb_typeof(p_gorevler) <> 'array' or jsonb_array_length(p_gorevler) < 1 or jsonb_array_length(p_gorevler) > 32 then
    raise exception 'Gecersiz gorev listesi';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_gorevler) as task(beceri_adi text)
    where not exists (
      select 1 from jsonb_array_elements(approved_skills) as skill(value)
      where lower(trim(skill.value->>'name')) = lower(trim(task.beceri_adi))
    )
  ) then
    raise exception 'Gorev becerisi onaylanan meslege ait degil';
  end if;

  perform pg_advisory_xact_lock(hashtextextended('plan:' || auth.uid()::text || ':' || p_taslak_id::text, 0));
  update public.aday_ozel_meslek_gorevleri
  set is_deleted = true
  where aday_id = auth.uid() and taslak_id = p_taslak_id and is_deleted = false;

  insert into public.aday_ozel_meslek_gorevleri
    (aday_id, taslak_id, beceri_id, beceri_adi, hafta, son_tarih, baslik, aciklama, tur, oncelik, tahmini_saat, detay)
  select auth.uid(), p_taslak_id, task.beceri_id, task.beceri_adi, task.hafta, task.son_tarih,
         task.baslik, task.aciklama, task.tur, task.oncelik, task.tahmini_saat, coalesce(task.detay, '{}'::jsonb)
  from jsonb_to_recordset(p_gorevler) as task(
    beceri_id uuid, beceri_adi text, hafta integer, son_tarih date, baslik text,
    aciklama text, tur text, oncelik text, tahmini_saat smallint, detay jsonb
  );
end;
$$;
revoke all on function public.aday_ozel_meslek_plani_kaydet(uuid, jsonb) from public;
grant execute on function public.aday_ozel_meslek_plani_kaydet(uuid, jsonb) to authenticated;

commit;
