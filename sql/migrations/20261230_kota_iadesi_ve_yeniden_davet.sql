begin;

-- 1) Sonuç üretilemeyen CV analizi günlük hakkı harcamaz. Kötüye kullanımı önlemek için günde en çok 6 iade yapılır.
create or replace function public.cv_analizi_hakki_birak(p_istek_id uuid)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
declare v_istek public.cv_analiz_istekleri%rowtype;
begin
  select * into v_istek from public.cv_analiz_istekleri where id = p_istek_id for update;
  if not found or v_istek.bitis_tarihi <= now()
     or exists (select 1 from public.cv_analizleri where kota_istegi_id = p_istek_id)
     or (select count(*) from public.cv_analiz_istekleri where aday_id = v_istek.aday_id and gun = v_istek.gun) > 8 then
    return false;
  end if;
  update public.cv_analiz_istekleri set bitis_tarihi = now() where id = p_istek_id;
  return true;
end; $$;
revoke all on function public.cv_analizi_hakki_birak(uuid) from public, anon, authenticated;
grant execute on function public.cv_analizi_hakki_birak(uuid) to service_role;

-- 2) Metin üretilemeyen yazı isteğinin son hakkı geri verilir.
create or replace function public.yazi_hakki_birak(p_kullanici_id uuid)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  delete from public.yazi_istekleri where id = (
    select id from public.yazi_istekleri
    where kullanici_id = p_kullanici_id and olusturma_tarihi > now() - interval '5 minutes'
    order by olusturma_tarihi desc limit 1);
  return found;
end; $$;
revoke all on function public.yazi_hakki_birak(uuid) from public, anon, authenticated;
grant execute on function public.yazi_hakki_birak(uuid) to service_role;

-- 3) Daveti reddeden kişi yeniden davet edilebilir. Reddedilen eski kayıt silinmiş olarak saklanır.
create or replace function public.sirket_calisani_davet_et(p_sirket_id uuid, p_eposta text)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_kullanici_id uuid;
  v_uyelik_id uuid;
begin
  if not private.sirket_sahibi_mi(p_sirket_id) then
    raise exception 'Şirket sahibi değilsiniz';
  end if;
  select k.id into v_kullanici_id
  from public.sistem_kullanicilari k
  join public.kullanici_roller kr on kr.kullanici_id = k.id
  join public.roller r on r.id = kr.rol_id and r.kod = 'isveren'
  where lower(k.eposta) = lower(btrim(p_eposta))
  limit 1;
  if v_kullanici_id is null then
    raise exception 'Bu e-posta ile işveren hesabı bulunamadı';
  end if;
  update public.sirket_uyelikleri set is_deleted = true
  where sirket_id = p_sirket_id and kullanici_id = v_kullanici_id
    and gorev = 'ise_alim' and durum = 'reddedildi' and not is_deleted;
  insert into public.sirket_uyelikleri(sirket_id, kullanici_id, gorev)
  values (p_sirket_id, v_kullanici_id, 'ise_alim')
  returning id into v_uyelik_id;
  return v_uyelik_id;
end;
$$;
revoke all on function public.sirket_calisani_davet_et(uuid, text) from public, anon;
grant execute on function public.sirket_calisani_davet_et(uuid, text) to authenticated;

commit;
