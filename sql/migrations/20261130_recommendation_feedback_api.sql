begin;

create or replace function public.oneri_geri_bildirimi_kaydet(
  p_type text, p_target_id uuid, p_useful boolean
)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Oturum gerekli'; end if;
  if p_type not in ('meslek', 'ilan') or p_target_id is null then
    raise exception 'Geçersiz öneri hedefi';
  end if;

  if p_useful is null then
    update public.oneri_geri_bildirimleri
    set is_deleted = true
    where kullanici_id = v_user and oneri_turu = p_type and oneri_hedef_id = p_target_id;
  else
    insert into public.oneri_geri_bildirimleri
      (kullanici_id, oneri_turu, oneri_hedef_id, faydali_mi, is_deleted)
    values (v_user, p_type, p_target_id, p_useful, false)
    on conflict (kullanici_id, oneri_turu, oneri_hedef_id)
    do update set faydali_mi = excluded.faydali_mi, is_deleted = false;
  end if;
end;
$$;

revoke all on function public.oneri_geri_bildirimi_kaydet(text, uuid, boolean) from public, anon;
grant execute on function public.oneri_geri_bildirimi_kaydet(text, uuid, boolean) to authenticated;

commit;
