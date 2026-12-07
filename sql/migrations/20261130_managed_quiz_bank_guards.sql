begin;

create table if not exists public.quiz_bankali_beceriler (
  beceri_id uuid primary key references public.beceriler(id) on delete cascade,
  banka_kodu text not null unique,
  aktif_mi boolean not null default true,
  guncelleme_tarihi timestamptz not null default now()
);
alter table public.quiz_bankali_beceriler enable row level security;
revoke all on public.quiz_bankali_beceriler from anon, authenticated;
grant select, insert, update on public.quiz_bankali_beceriler to service_role;

insert into public.quiz_bankali_beceriler (beceri_id, banka_kodu)
select id, case lower(ad)
  when 'proje planlama' then 'project-planning'
  when 'pazar araştırması' then 'market-research'
  when 'aktif dinleme' then 'communication'
  else lower(ad) end
from public.beceriler
where lower(ad) in ('sql', 'dart', 'git', 'docker', 'proje planlama', 'pazar araştırması', 'aktif dinleme')
on conflict (beceri_id) do update set banka_kodu = excluded.banka_kodu, aktif_mi = true;

create or replace function private.dogrulanmis_beceri_ekleme_koruma()
returns trigger language plpgsql security definer set search_path = public, private as $$
begin
  if new.is_deleted or new.beceri_id is null then return new; end if;
  if exists (select 1 from public.quiz_bankali_beceriler where beceri_id = new.beceri_id and aktif_mi)
     and not exists (
       select 1 from public.dogrulanmis_quiz_sonuclari q
       where q.kullanici_id = new.aday_id and q.beceri_id = new.beceri_id
         and q.sinav_turu = 'skill_gate' and q.gecti_mi
     ) then
    raise exception 'SKL-003: Beceri testi geçilmeden bu beceri eklenemez';
  end if;
  return new;
end $$;

create or replace function private.yol_haritasi_hafta_koruma()
returns trigger language plpgsql security definer set search_path = public, private as $$
declare v_onceki_tamam integer; v_onceki_bekleyen integer; v_bankali integer; v_rol uuid;
begin
  if not new.tamamlandi_mi or old.tamamlandi_mi or new.hafta <= 1 then return new; end if;
  if tg_table_name = 'aday_yol_haritasi_gorevleri' then
    v_rol := new.meslek_id;
    select count(*), count(*) filter (where not g.tamamlandi_mi), count(*) filter (where qb.aktif_mi)
    into v_onceki_tamam, v_onceki_bekleyen, v_bankali
    from public.aday_yol_haritasi_gorevleri g
    left join public.quiz_bankali_beceriler qb on qb.beceri_id = g.beceri_id
    where g.aday_id = new.aday_id and g.meslek_id = new.meslek_id
      and g.hafta = new.hafta - 1 and not g.is_deleted;
  else
    v_rol := new.taslak_id;
    select count(*), count(*) filter (where not g.tamamlandi_mi), count(*) filter (where qb.aktif_mi)
    into v_onceki_tamam, v_onceki_bekleyen, v_bankali
    from public.aday_ozel_meslek_gorevleri g
    left join public.quiz_bankali_beceriler qb on qb.beceri_id = g.beceri_id
    where g.aday_id = new.aday_id and g.taslak_id = new.taslak_id
      and g.hafta = new.hafta - 1 and not g.is_deleted;
  end if;
  if v_onceki_tamam > 0 and v_onceki_bekleyen > 0 then
    raise exception 'RDM-004: Önceki haftanın görevleri tamamlanmalı';
  end if;
  if v_bankali > 0 and not exists (
    select 1 from public.dogrulanmis_quiz_sonuclari q
    where q.kullanici_id = new.aday_id and q.meslek_id = v_rol and q.hafta = new.hafta - 1
      and q.sinav_turu = 'weekly' and q.gecti_mi
  ) then
    raise exception 'RDM-005: Önceki haftanın mini testi geçilmeli';
  end if;
  return new;
end $$;

commit;
notify pgrst, 'reload schema';
