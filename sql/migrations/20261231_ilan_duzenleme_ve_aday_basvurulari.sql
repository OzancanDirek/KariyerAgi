-- 1) İlan başlığı/açıklaması değişince eski ölçütleri geçersiz kılan tetikleyici, düzenleyen kullanıcının yetkisiyle
--    çalışıyordu. Kullanıcının ölçüt tablosunda yalnız okuma izni olduğu için bütün güncelleme 42501 (403) ile geri
--    alınıyordu. İşlev artık sahibinin yetkisiyle çalışır. Tabloya yazma izni açılmaz: ilanı kimin düzenleyebileceğine
--    yine is_ilanlari_guncelleme kuralı karar verir ve tetikleyici yalnız o kuraldan geçen satır için çalışır.
-- 2) Aday, kapanan ilanı okuyamadığı için kendi başvurusunun başlığını göremiyordu. Yeni işlev yalnız oturum sahibinin
--    başvurularını, ilanın başlığı ve şirket adıyla döner; is_ilanlari okuma kuralı değişmez.
-- 3) 20261104 tarihli iki göç is_ilanlari okuma kuralını ayrı ayrı tanımlıyor. "marketplace_soft_delete_read" sonra
--    çalıştıysa etkin ekip üyesi şirketin taslak ve kapalı ilanlarını göremez, düzenleyemez (404). docs/SIRKET_UYELIKLERI.md
--    kuralı burada kesinleşir: sahip ve etkin üye hepsini, diğer herkes yalnız yayındaki ilanı görür.
-- Veri değiştirmez, yeniden çalıştırılabilir. API'nin yeni sürümünden ÖNCE uygulanır.
begin;

create or replace function private.is_ilani_olcutlerini_gecersiz_kil()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.baslik is distinct from new.baslik or old.aciklama is distinct from new.aciklama then
    update public.is_ilani_eslestirme_olcutleri
      set is_deleted = true, guncelleme_tarihi = now()
      where ilan_id = new.id and not is_deleted;
  end if;
  return new;
end $$;
revoke all on function private.is_ilani_olcutlerini_gecersiz_kil() from public, anon, authenticated;

create or replace function public.aday_basvurulari()
returns table (
  id uuid, ilan_id uuid, aday_id uuid, cv_dosyasi_id uuid, on_yazi text, durum text,
  olusturma_tarihi timestamptz, guncelleme_tarihi timestamptz,
  ilan_basligi text, sirket_adi text, ilan_durumu text
)
language sql stable security definer set search_path = '' as $$
  select b.id, b.ilan_id, b.aday_id, b.cv_dosyasi_id, b.on_yazi, b.durum,
         b.olusturma_tarihi, b.guncelleme_tarihi, i.baslik, s.ad,
         case when i.is_deleted or s.is_deleted or i.durum <> 'yayinda' or i.son_basvuru_tarihi <= now()
              then 'kapali' else 'yayinda' end
  from public.is_basvurulari b
  join public.is_ilanlari i on i.id = b.ilan_id
  join public.sirketler s on s.id = i.sirket_id
  where b.aday_id = (select auth.uid()) and not b.is_deleted
  order by b.olusturma_tarihi desc;
$$;
revoke all on function public.aday_basvurulari() from public, anon;
grant execute on function public.aday_basvurulari() to authenticated;

drop policy if exists is_ilanlari_okuma on public.is_ilanlari;
create policy is_ilanlari_okuma on public.is_ilanlari for select to authenticated
using (
  (select private.sirket_uyesi_mi(sirket_id))
  or exists (select 1 from public.sirketler s where s.id = sirket_id and s.sahip_kullanici_id = (select auth.uid()))
  or (is_deleted = false and durum = 'yayinda'
    and exists (select 1 from public.sirketler s where s.id = sirket_id and s.is_deleted = false))
);

commit;
