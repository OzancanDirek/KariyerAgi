begin;
alter table public.aday_yol_haritasi_gorevleri add column if not exists detay jsonb not null default '{}'::jsonb;
alter table public.aday_ozel_meslek_gorevleri add column if not exists detay jsonb not null default '{}'::jsonb;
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
