begin;

create or replace function private.dogrulanmis_beceri_ekleme_koruma()
returns trigger language plpgsql set search_path = public, private as $$
declare v_ad text;
begin
  if new.is_deleted or new.beceri_id is null then return new; end if;
  select ad into v_ad from public.beceriler where id = new.beceri_id;
  if lower(v_ad) in ('sql', 'dart', 'git', 'docker', 'proje planlama', 'pazar araştırması', 'aktif dinleme')
     and not exists (
       select 1 from public.dogrulanmis_quiz_sonuclari q
       where q.kullanici_id = new.aday_id and q.beceri_id = new.beceri_id
         and q.sinav_turu = 'skill_gate' and q.gecti_mi
     ) then
    raise exception 'SKL-003: Beceri testi geçilmeden bu beceri eklenemez';
  end if;
  return new;
end $$;

drop trigger if exists dogrulanmis_beceri_ekleme on public.aday_becerileri;
create trigger dogrulanmis_beceri_ekleme before insert or update of is_deleted, beceri_id
on public.aday_becerileri for each row execute function private.dogrulanmis_beceri_ekleme_koruma();

create or replace function private.yol_haritasi_hafta_koruma()
returns trigger language plpgsql set search_path = public, private as $$
declare v_onceki_tamam integer; v_onceki_bekleyen integer; v_bankali integer; v_rol uuid;
begin
  if not new.tamamlandi_mi or old.tamamlandi_mi or new.hafta <= 1 then return new; end if;
  if tg_table_name = 'aday_yol_haritasi_gorevleri' then
    v_rol := new.meslek_id;
    select count(*), count(*) filter (where not tamamlandi_mi),
           count(*) filter (where lower(b.ad) in ('sql', 'dart', 'git', 'docker', 'proje planlama', 'pazar araştırması', 'aktif dinleme'))
    into v_onceki_tamam, v_onceki_bekleyen, v_bankali
    from public.aday_yol_haritasi_gorevleri g
    left join public.beceriler b on b.id = g.beceri_id
    where g.aday_id = new.aday_id and g.meslek_id = new.meslek_id
      and g.hafta = new.hafta - 1 and not g.is_deleted;
  else
    v_rol := new.taslak_id;
    select count(*), count(*) filter (where not tamamlandi_mi),
           count(*) filter (where lower(b.ad) in ('sql', 'dart', 'git', 'docker', 'proje planlama', 'pazar araştırması', 'aktif dinleme'))
    into v_onceki_tamam, v_onceki_bekleyen, v_bankali
    from public.aday_ozel_meslek_gorevleri g
    left join public.beceriler b on b.id = g.beceri_id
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

drop trigger if exists yol_haritasi_hafta_koruma on public.aday_yol_haritasi_gorevleri;
create trigger yol_haritasi_hafta_koruma before update of tamamlandi_mi
on public.aday_yol_haritasi_gorevleri for each row execute function private.yol_haritasi_hafta_koruma();
drop trigger if exists ozel_yol_haritasi_hafta_koruma on public.aday_ozel_meslek_gorevleri;
create trigger ozel_yol_haritasi_hafta_koruma before update of tamamlandi_mi
on public.aday_ozel_meslek_gorevleri for each row execute function private.yol_haritasi_hafta_koruma();

commit;
