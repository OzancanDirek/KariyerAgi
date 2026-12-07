begin;

-- Restore the approval guard in production. RLS permits owners to update their
-- company row, so approval fields must be protected by this trigger as well.
create or replace function private.sirket_dogrulamasini_koru()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    new.dogrulama_durumu := 'beklemede';
    new.dogrulama_tarihi := null;
    new.dogrulayan_id := null;
  elsif new.dogrulama_durumu is distinct from old.dogrulama_durumu
     or new.dogrulama_tarihi is distinct from old.dogrulama_tarihi
     or new.dogrulayan_id is distinct from old.dogrulayan_id then
    if not private.rolu_var_mi('yonetici') then
      raise exception 'Şirket doğrulamasını yalnızca yönetici değiştirebilir';
    end if;
    if new.dogrulama_durumu = 'beklemede' then
      new.dogrulama_tarihi := null;
      new.dogrulayan_id := null;
    else
      new.dogrulama_tarihi := now();
      new.dogrulayan_id := auth.uid();
    end if;
  elsif old.dogrulama_durumu = 'reddedildi'
    and new.sahip_kullanici_id = auth.uid()
    and (new.ad, new.aciklama, new.sektor, new.konum, new.web_sitesi)
      is distinct from (old.ad, old.aciklama, old.sektor, old.konum, old.web_sitesi) then
    new.dogrulama_durumu := 'beklemede';
    new.dogrulama_tarihi := null;
    new.dogrulayan_id := null;
  end if;
  return new;
end;
$$;

drop trigger if exists sirket_dogrulama_koruma on public.sirketler;
create trigger sirket_dogrulama_koruma
  before insert or update on public.sirketler
  for each row execute function private.sirket_dogrulamasini_koru();

commit;
