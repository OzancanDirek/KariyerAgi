begin;

create table if not exists public.mulakat_istekleri (
  id uuid primary key default gen_random_uuid(),
  kullanici_id uuid not null references public.sistem_kullanicilari(id),
  gun date not null,
  etkin boolean not null default true,
  bitis_tarihi timestamptz not null default (now() + interval '90 seconds'),
  olusturma_tarihi timestamptz not null default now()
);

create index if not exists mulakat_istekleri_kullanici_gun_idx
  on public.mulakat_istekleri (kullanici_id, gun, bitis_tarihi);

alter table public.mulakat_istekleri enable row level security;
revoke all on public.mulakat_istekleri from anon, authenticated;

create or replace function public.mulakat_hakki_ayir()
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_kullanici uuid := auth.uid();
  v_gun date := (now() at time zone 'Europe/Istanbul')::date;
  v_id uuid;
begin
  if v_kullanici is null then
    raise exception 'Oturum gerekli';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('interview:' || v_kullanici::text, 0));

  if exists (select 1 from public.mulakat_istekleri
      where kullanici_id = v_kullanici and etkin and bitis_tarihi > now()) then
    return jsonb_build_object('result', 'busy');
  end if;
  if (select count(*) from public.mulakat_istekleri
      where kullanici_id = v_kullanici and gun = v_gun) >= 10 then
    return jsonb_build_object('result', 'daily_limit');
  end if;

  insert into public.mulakat_istekleri(kullanici_id, gun)
  values (v_kullanici, v_gun) returning id into v_id;
  return jsonb_build_object('result', 'ok', 'id', v_id);
end;
$$;

create or replace function public.mulakat_hakki_bitir(p_id uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
begin
  update public.mulakat_istekleri set etkin = false
  where id = p_id and kullanici_id = auth.uid();
end;
$$;

revoke all on function public.mulakat_hakki_ayir() from public, anon;
revoke all on function public.mulakat_hakki_bitir(uuid) from public, anon;
grant execute on function public.mulakat_hakki_ayir() to authenticated;
grant execute on function public.mulakat_hakki_bitir(uuid) to authenticated;

commit;
