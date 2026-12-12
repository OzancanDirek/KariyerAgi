-- AI içeriğinin iki dilde gösterilebilmesi: kaynak dil + çeviri önbelleği.
-- Yol haritası görevleri için ek kolon gerekmez (detay jsonb içinde lang / translations tutulur).
begin;

alter table public.cv_analizleri
  add column if not exists icerik_dili text not null default 'tr' check (icerik_dili in ('tr', 'en')),
  add column if not exists cevirileri jsonb not null default '{}'::jsonb;

-- Kullanıcıya genel UPDATE vermeden yalnızca kendi analizinin çeviri önbelleğini yazar.
create or replace function public.cv_analizi_cevirisi_kaydet(p_analiz_id uuid, p_dil text, p_icerik jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Oturum gereklidir';
  end if;
  if p_dil not in ('tr', 'en') or p_icerik is null or jsonb_typeof(p_icerik) <> 'object' or octet_length(p_icerik::text) > 20000 then
    raise exception 'Geçersiz çeviri';
  end if;
  update public.cv_analizleri
  set cevirileri = jsonb_set(coalesce(cevirileri, '{}'::jsonb), array[p_dil], p_icerik, true)
  where id = p_analiz_id and aday_id = auth.uid() and is_deleted = false and icerik_dili <> p_dil;
end;
$$;
revoke all on function public.cv_analizi_cevirisi_kaydet(uuid, text, jsonb) from public;
grant execute on function public.cv_analizi_cevirisi_kaydet(uuid, text, jsonb) to authenticated;

commit;
