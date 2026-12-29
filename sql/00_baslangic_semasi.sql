-- ===== MODÜL 01 — aktorler, sistem_kullanicilari, roller, kullanici_roller =====
begin;

create schema if not exists private;

create or replace function private.tarih_alanlarini_ayarla()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    new.olusturma_tarihi  := now();
    new.guncelleme_tarihi := now();
  else
    new.olusturma_tarihi  := old.olusturma_tarihi;
    new.guncelleme_tarihi := now();
  end if;
  return new;
end;
$$;

create or replace function private.denetim_alanlarini_ayarla()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_kullanici uuid := (select auth.uid());
begin
  if tg_op = 'INSERT' then
    new.olusturma_tarihi  := now();
    new.guncelleme_tarihi := now();
    new.olusturan_id      := coalesce(v_kullanici, new.olusturan_id);
    new.guncelleyen_id    := new.olusturan_id;
  else
    new.olusturma_tarihi  := old.olusturma_tarihi;
    new.olusturan_id      := old.olusturan_id;
    new.guncelleme_tarihi := now();
    new.guncelleyen_id    := coalesce(
      v_kullanici,
      case when new.guncelleyen_id is distinct from old.guncelleyen_id
           then new.guncelleyen_id end
    );
  end if;
  return new;
end;
$$;

create table aktorler (
  id                 uuid primary key default gen_random_uuid(),
  aktor_no           bigint generated always as identity unique,
  aktor_tipi         text not null check (aktor_tipi in ('kullanici', 'sirket')),
  aktif_mi           boolean not null default true,
  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),

  unique (id, aktor_tipi)
);

create table sistem_kullanicilari (
  id                    uuid primary key references auth.users (id) on delete cascade,
  aktor_tipi            text not null default 'kullanici' check (aktor_tipi = 'kullanici'),
  ad                    text not null default '' check (char_length(ad)    <= 100),
  soyad                 text not null default '' check (char_length(soyad) <= 100),
  eposta                text check (char_length(eposta)  <= 254),
  telefon               text check (char_length(telefon) <= 30),
  konum                 text check (char_length(konum)   <= 150),
  profil_fotografi_url  text,
  durum                 text not null default 'aktif' check (durum in ('aktif', 'askida', 'kapali')),

  olusturma_tarihi      timestamptz not null default now(),
  guncelleme_tarihi     timestamptz not null default now(),
  olusturan_id          uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id        uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,

  foreign key (id, aktor_tipi) references aktorler (id, aktor_tipi) on delete cascade
);

create table roller (
  id                 uuid primary key default gen_random_uuid(),
  kod                text not null unique check (kod ~ '^[a-z_]+$'),
  ad                 text not null,
  aciklama           text,
  kendisi_secebilir  boolean not null default false,

  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),
  olusturan_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id     uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred
);

create table kullanici_roller (
  id                 uuid primary key default gen_random_uuid(),
  kullanici_id       uuid not null references sistem_kullanicilari (id) on delete cascade,
  rol_id             uuid not null references roller (id) on delete restrict,

  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),
  olusturan_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id     uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,

  unique (kullanici_id, rol_id)
);

create index kullanici_roller_rol_id_idx on kullanici_roller (rol_id);
create index sistem_kullanicilari_eposta_idx on sistem_kullanicilari (lower(eposta));

create trigger aktorler_tarih             before insert or update on aktorler             for each row execute function private.tarih_alanlarini_ayarla();
create trigger sistem_kullanicilari_denetim before insert or update on sistem_kullanicilari for each row execute function private.denetim_alanlarini_ayarla();
create trigger roller_denetim             before insert or update on roller               for each row execute function private.denetim_alanlarini_ayarla();
create trigger kullanici_roller_denetim   before insert or update on kullanici_roller     for each row execute function private.denetim_alanlarini_ayarla();

create or replace function private.rolu_var_mi(rol_kodu text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from kullanici_roller kr
    join roller r on r.id = kr.rol_id
    where kr.kullanici_id = (select auth.uid())
      and r.kod = rol_kodu
  );
$$;

create or replace function private.kullanici_hesabi_olustur(p_auth_id uuid, p_eposta text, p_meta jsonb)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_rol_id uuid;
begin
  insert into aktorler (id, aktor_tipi) values (p_auth_id, 'kullanici');

  insert into sistem_kullanicilari (id, ad, soyad, eposta, olusturan_id)
  values (
    p_auth_id,
    coalesce(p_meta ->> 'ad',    ''),
    coalesce(p_meta ->> 'soyad', ''),
    p_eposta,
    p_auth_id
  );

  select id into v_rol_id
  from roller
  where kod = coalesce(p_meta ->> 'rol', 'aday') and kendisi_secebilir;

  if v_rol_id is null then
    select id into v_rol_id from roller where kod = 'aday';
  end if;

  insert into kullanici_roller (kullanici_id, rol_id) values (p_auth_id, v_rol_id);
end;
$$;

create or replace function private.yeni_kullanici_olustur()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform private.kullanici_hesabi_olustur(new.id, new.email, coalesce(new.raw_user_meta_data, '{}'::jsonb));
  return new;
end;
$$;

create trigger kayit_olunca_kullanici_olustur
  after insert on auth.users
  for each row execute function private.yeni_kullanici_olustur();

create or replace function private.eposta_senkronize_et()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update sistem_kullanicilari set eposta = new.email where id = new.id;
  return new;
end;
$$;

create trigger eposta_degisince_senkronize_et
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute function private.eposta_senkronize_et();

create or replace function private.hesap_silinince_aktoru_sil()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  delete from aktorler where id = old.id;
  return old;
end;
$$;

create trigger sistem_kullanicilari_hesap_silme
  after delete on sistem_kullanicilari
  for each row execute function private.hesap_silinince_aktoru_sil();

create or replace function private.kullanici_alanlarini_koru()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.id <> old.id then
    raise exception 'kullanıcı id değiştirilemez';
  end if;
  if new.eposta is distinct from old.eposta then
    raise exception 'e-posta giriş ayarlarından değiştirilir';
  end if;
  if new.durum <> old.durum and not private.rolu_var_mi('yonetici') then
    raise exception 'hesap durumunu sadece yönetici değiştirebilir';
  end if;
  return new;
end;
$$;

create trigger sistem_kullanicilari_alan_koruma
  before update on sistem_kullanicilari
  for each row
  when (current_user in ('authenticated', 'anon'))
  execute function private.kullanici_alanlarini_koru();

grant usage on schema private to authenticated, service_role;
grant execute on function private.rolu_var_mi(text) to authenticated, service_role;

grant select                 on roller               to anon, authenticated;
grant select, update         on aktorler             to authenticated;
grant select, update         on sistem_kullanicilari to authenticated;
grant select, insert, delete on kullanici_roller     to authenticated;

grant all on aktorler, sistem_kullanicilari, roller, kullanici_roller to service_role;

alter table aktorler             enable row level security;
alter table sistem_kullanicilari enable row level security;
alter table roller               enable row level security;
alter table kullanici_roller     enable row level security;

create policy "roller: herkes okuyabilir"
  on roller for select
  to anon, authenticated
  using (true);

create policy "aktorler: kendi aktorunu veya yonetici hepsini okur"
  on aktorler for select
  to authenticated
  using (id = (select auth.uid()) or (select private.rolu_var_mi('yonetici')));

create policy "aktorler: sadece yonetici gunceller"
  on aktorler for update
  to authenticated
  using      ((select private.rolu_var_mi('yonetici')))
  with check ((select private.rolu_var_mi('yonetici')));

create policy "sistem_kullanicilari: kendi kaydini veya yonetici hepsini okur"
  on sistem_kullanicilari for select
  to authenticated
  using (id = (select auth.uid()) or (select private.rolu_var_mi('yonetici')));

create policy "sistem_kullanicilari: kendi kaydini veya yonetici gunceller"
  on sistem_kullanicilari for update
  to authenticated
  using      (id = (select auth.uid()) or (select private.rolu_var_mi('yonetici')))
  with check (id = (select auth.uid()) or (select private.rolu_var_mi('yonetici')));

create policy "kullanici_roller: kendi rollerini veya yonetici hepsini okur"
  on kullanici_roller for select
  to authenticated
  using (kullanici_id = (select auth.uid()) or (select private.rolu_var_mi('yonetici')));

create policy "kullanici_roller: sadece yonetici ekler"
  on kullanici_roller for insert
  to authenticated
  with check ((select private.rolu_var_mi('yonetici')));

create policy "kullanici_roller: sadece yonetici siler"
  on kullanici_roller for delete
  to authenticated
  using ((select private.rolu_var_mi('yonetici')));

insert into roller (kod, ad, aciklama, kendisi_secebilir) values
  ('aday',     'Aday',     'İş arayan, CV yükleyen ve kariyer önerisi alan kullanıcı',    true),
  ('isveren',  'İşveren',  'Şirket adına ilan açan ve adayları değerlendiren kullanıcı', true),
  ('yonetici', 'Yönetici', 'Platform yöneticisi',                                          false);

do $$
declare
  u record;
begin
  for u in
    select au.id, au.email, au.raw_user_meta_data
    from auth.users au
    where not exists (select 1 from sistem_kullanicilari sk where sk.id = au.id)
  loop
    perform private.kullanici_hesabi_olustur(u.id, u.email, coalesce(u.raw_user_meta_data, '{}'::jsonb));
  end loop;
end;
$$;

commit;

-- ===== MODÜL 02 — aday_profilleri, deneyimler, egitimler, projeler, sertifikalar =====
begin;

create or replace function private.id_degistirilemez()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.id <> old.id then
    raise exception '% tablosunda id değiştirilemez', tg_table_name;
  end if;
  return new;
end;
$$;

create table aday_profilleri (
  id                      uuid primary key references sistem_kullanicilari (id) on delete cascade,
  unvan                   text check (char_length(unvan) <= 150),
  ozet                    text check (char_length(ozet) <= 2000),
  deneyim_seviyesi        text check (deneyim_seviyesi in ('stajyer', 'baslangic', 'orta', 'kidemli', 'lider')),
  linkedin_url            text check (char_length(linkedin_url)  <= 300),
  github_url              text check (char_length(github_url)    <= 300),
  portfolyo_url           text check (char_length(portfolyo_url) <= 300),
  hedef_unvan             text check (char_length(hedef_unvan)  <= 150),
  hedef_sektor            text check (char_length(hedef_sektor) <= 150),
  calisma_modelleri       text[] not null default '{}'
                          check (calisma_modelleri <@ array['uzaktan', 'hibrit', 'ofis']),
  tercih_edilen_konumlar  text[] not null default '{}',
  hedef_kidem             text check (hedef_kidem in ('stajyer', 'baslangic', 'orta', 'kidemli', 'lider')),
  kariyer_notlari         text check (char_length(kariyer_notlari) <= 2000),
  profil_gorunurlugu      text not null default 'basvurulanlar'
                          check (profil_gorunurlugu in ('gizli', 'basvurulanlar', 'herkese_acik')),

  olusturma_tarihi        timestamptz not null default now(),
  guncelleme_tarihi       timestamptz not null default now(),
  olusturan_id            uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id          uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred
);

create table deneyimler (
  id                 uuid primary key default gen_random_uuid(),
  aday_id            uuid not null references aday_profilleri (id) on delete cascade,
  pozisyon           text not null check (char_length(pozisyon)   between 1 and 150),
  sirket_adi         text not null check (char_length(sirket_adi) between 1 and 150),
  calisma_tipi       text check (calisma_tipi in ('tam_zamanli', 'yari_zamanli', 'staj', 'serbest', 'gonullu', 'proje_bazli')),
  calisma_modeli     text check (calisma_modeli in ('uzaktan', 'hibrit', 'ofis')),
  konum              text check (char_length(konum) <= 150),
  baslangic_tarihi   date not null,
  bitis_tarihi       date,
  aciklama           text check (char_length(aciklama) <= 5000),
  sira               smallint not null default 0,
  kaynak             text not null default 'manuel' check (kaynak in ('manuel', 'cv_analizi')),
  onaylandi_mi       boolean not null default true,

  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),
  olusturan_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id     uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,

  check (bitis_tarihi is null or bitis_tarihi >= baslangic_tarihi)
);

create table egitimler (
  id                 uuid primary key default gen_random_uuid(),
  aday_id            uuid not null references aday_profilleri (id) on delete cascade,
  kurum              text not null check (char_length(kurum) between 1 and 200),
  derece             text check (derece in ('lise', 'onlisans', 'lisans', 'yuksek_lisans', 'doktora', 'diger')),
  bolum              text check (char_length(bolum) <= 200),
  baslangic_tarihi   date,
  bitis_tarihi       date,
  not_ortalamasi     numeric(5, 2),
  not_olcegi         smallint check (not_olcegi in (4, 5, 100)),
  aciklama           text check (char_length(aciklama) <= 2000),
  sira               smallint not null default 0,
  kaynak             text not null default 'manuel' check (kaynak in ('manuel', 'cv_analizi')),
  onaylandi_mi       boolean not null default true,

  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),
  olusturan_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id     uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,

  check (bitis_tarihi is null or baslangic_tarihi is null or bitis_tarihi >= baslangic_tarihi),
  check (not_ortalamasi is null or (not_olcegi is not null and not_ortalamasi between 0 and not_olcegi))
);

create table projeler (
  id                 uuid primary key default gen_random_uuid(),
  aday_id            uuid not null references aday_profilleri (id) on delete cascade,
  ad                 text not null check (char_length(ad) between 1 and 200),
  aciklama           text check (char_length(aciklama) <= 5000),
  rol                text check (char_length(rol) <= 150),
  teknolojiler       text[] not null default '{}',
  proje_url          text check (char_length(proje_url) <= 300),
  kod_url            text check (char_length(kod_url)   <= 300),
  baslangic_tarihi   date,
  bitis_tarihi       date,
  sira               smallint not null default 0,
  kaynak             text not null default 'manuel' check (kaynak in ('manuel', 'cv_analizi')),
  onaylandi_mi       boolean not null default true,

  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),
  olusturan_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id     uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,

  check (bitis_tarihi is null or baslangic_tarihi is null or bitis_tarihi >= baslangic_tarihi)
);

create table sertifikalar (
  id                       uuid primary key default gen_random_uuid(),
  aday_id                  uuid not null references aday_profilleri (id) on delete cascade,
  ad                       text not null check (char_length(ad) between 1 and 200),
  veren_kurum              text not null check (char_length(veren_kurum) between 1 and 200),
  verilis_tarihi           date,
  gecerlilik_bitis_tarihi  date,
  sertifika_no             text check (char_length(sertifika_no)  <= 100),
  dogrulama_url            text check (char_length(dogrulama_url) <= 300),
  sira                     smallint not null default 0,
  kaynak                   text not null default 'manuel' check (kaynak in ('manuel', 'cv_analizi')),
  onaylandi_mi             boolean not null default true,

  olusturma_tarihi         timestamptz not null default now(),
  guncelleme_tarihi        timestamptz not null default now(),
  olusturan_id             uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id           uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,

  check (gecerlilik_bitis_tarihi is null or verilis_tarihi is null or gecerlilik_bitis_tarihi >= verilis_tarihi)
);

create index deneyimler_aday_id_idx   on deneyimler   (aday_id, sira);
create index egitimler_aday_id_idx    on egitimler    (aday_id, sira);
create index projeler_aday_id_idx     on projeler     (aday_id, sira);
create index sertifikalar_aday_id_idx on sertifikalar (aday_id, sira);

create trigger aday_profilleri_denetim before insert or update on aday_profilleri for each row execute function private.denetim_alanlarini_ayarla();
create trigger deneyimler_denetim      before insert or update on deneyimler      for each row execute function private.denetim_alanlarini_ayarla();
create trigger egitimler_denetim       before insert or update on egitimler       for each row execute function private.denetim_alanlarini_ayarla();
create trigger projeler_denetim        before insert or update on projeler        for each row execute function private.denetim_alanlarini_ayarla();
create trigger sertifikalar_denetim    before insert or update on sertifikalar    for each row execute function private.denetim_alanlarini_ayarla();

create trigger aday_profilleri_id_koruma before update on aday_profilleri for each row execute function private.id_degistirilemez();
create trigger deneyimler_id_koruma      before update on deneyimler      for each row execute function private.id_degistirilemez();
create trigger egitimler_id_koruma       before update on egitimler       for each row execute function private.id_degistirilemez();
create trigger projeler_id_koruma        before update on projeler        for each row execute function private.id_degistirilemez();
create trigger sertifikalar_id_koruma    before update on sertifikalar    for each row execute function private.id_degistirilemez();

create or replace function private.aday_rolunde_profil_olustur()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if exists (select 1 from roller where id = new.rol_id and kod = 'aday') then
    insert into aday_profilleri (id, olusturan_id)
    values (new.kullanici_id, new.kullanici_id)
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;

create trigger aday_rolu_ataninca_profil_olustur
  after insert on kullanici_roller
  for each row execute function private.aday_rolunde_profil_olustur();

insert into aday_profilleri (id, olusturan_id)
select kr.kullanici_id, kr.kullanici_id
from kullanici_roller kr
join roller r on r.id = kr.rol_id and r.kod = 'aday'
on conflict (id) do nothing;

set constraints all immediate;

grant select, update                on aday_profilleri to authenticated;
grant select, insert, update, delete on deneyimler, egitimler, projeler, sertifikalar to authenticated;
grant all on aday_profilleri, deneyimler, egitimler, projeler, sertifikalar to service_role;

alter table aday_profilleri enable row level security;
alter table deneyimler      enable row level security;
alter table egitimler       enable row level security;
alter table projeler        enable row level security;
alter table sertifikalar    enable row level security;

create policy "aday_profilleri: kendi profilini veya yonetici hepsini okur"
  on aday_profilleri for select
  to authenticated
  using (id = (select auth.uid()) or (select private.rolu_var_mi('yonetici')));

create policy "aday_profilleri: kendi profilini gunceller"
  on aday_profilleri for update
  to authenticated
  using      (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "deneyimler: kendi kayitlarini veya yonetici hepsini okur"
  on deneyimler for select
  to authenticated
  using (aday_id = (select auth.uid()) or (select private.rolu_var_mi('yonetici')));

create policy "deneyimler: kendi profiline ekler"
  on deneyimler for insert
  to authenticated
  with check (aday_id = (select auth.uid()));

create policy "deneyimler: kendi kayitlarini gunceller"
  on deneyimler for update
  to authenticated
  using      (aday_id = (select auth.uid()))
  with check (aday_id = (select auth.uid()));

create policy "deneyimler: kendi kayitlarini siler"
  on deneyimler for delete
  to authenticated
  using (aday_id = (select auth.uid()));

create policy "egitimler: kendi kayitlarini veya yonetici hepsini okur"
  on egitimler for select
  to authenticated
  using (aday_id = (select auth.uid()) or (select private.rolu_var_mi('yonetici')));

create policy "egitimler: kendi profiline ekler"
  on egitimler for insert
  to authenticated
  with check (aday_id = (select auth.uid()));

create policy "egitimler: kendi kayitlarini gunceller"
  on egitimler for update
  to authenticated
  using      (aday_id = (select auth.uid()))
  with check (aday_id = (select auth.uid()));

create policy "egitimler: kendi kayitlarini siler"
  on egitimler for delete
  to authenticated
  using (aday_id = (select auth.uid()));

create policy "projeler: kendi kayitlarini veya yonetici hepsini okur"
  on projeler for select
  to authenticated
  using (aday_id = (select auth.uid()) or (select private.rolu_var_mi('yonetici')));

create policy "projeler: kendi profiline ekler"
  on projeler for insert
  to authenticated
  with check (aday_id = (select auth.uid()));

create policy "projeler: kendi kayitlarini gunceller"
  on projeler for update
  to authenticated
  using      (aday_id = (select auth.uid()))
  with check (aday_id = (select auth.uid()));

create policy "projeler: kendi kayitlarini siler"
  on projeler for delete
  to authenticated
  using (aday_id = (select auth.uid()));

create policy "sertifikalar: kendi kayitlarini veya yonetici hepsini okur"
  on sertifikalar for select
  to authenticated
  using (aday_id = (select auth.uid()) or (select private.rolu_var_mi('yonetici')));

create policy "sertifikalar: kendi profiline ekler"
  on sertifikalar for insert
  to authenticated
  with check (aday_id = (select auth.uid()));

create policy "sertifikalar: kendi kayitlarini gunceller"
  on sertifikalar for update
  to authenticated
  using      (aday_id = (select auth.uid()))
  with check (aday_id = (select auth.uid()));

create policy "sertifikalar: kendi kayitlarini siler"
  on sertifikalar for delete
  to authenticated
  using (aday_id = (select auth.uid()));

commit;

-- ===== MODÜL 02b — sadeleştirme (sira/onaylandi_mi kaldırıldı) =====
begin;

alter table deneyimler   drop column sira, drop column onaylandi_mi;
alter table egitimler    drop column sira, drop column onaylandi_mi;
alter table projeler     drop column onaylandi_mi;
alter table sertifikalar drop column onaylandi_mi;

create index deneyimler_aday_id_idx on deneyimler (aday_id, baslangic_tarihi desc);
create index egitimler_aday_id_idx  on egitimler  (aday_id, baslangic_tarihi desc nulls last);

commit;

-- ===== MODÜL 03 — beceri sözlüğü (CV tarzı kategorilerle) =====
begin;

do $$
begin
  if exists (select 1 from projeler where cardinality(teknolojiler) > 0) then
    raise exception 'projeler.teknolojiler alanında veri var. Bu geçiş o alanı kaldırıyor; önce verileri proje_becerileri tablosuna taşıyın.';
  end if;
end;
$$;

create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;

create table beceri_kategorileri (
  id                 uuid primary key default gen_random_uuid(),
  kod                text not null unique check (kod ~ '^[a-z_]+$'),
  ad                 text not null check (char_length(ad) between 1 and 100),
  sira               smallint not null default 0,

  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),
  olusturan_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id     uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred
);

create table beceriler (
  id                 uuid primary key default gen_random_uuid(),
  kategori_id        uuid references beceri_kategorileri (id) on delete restrict,
  esco_uri           text unique check (esco_uri like 'http://data.europa.eu/esco/skill/%'),
  ad                 text check (char_length(ad)    between 1 and 300),
  ad_en              text check (char_length(ad_en) between 1 and 300),
  aciklama           text check (char_length(aciklama)    <= 4000),
  aciklama_en        text check (char_length(aciklama_en) <= 4000),
  aktif_mi           boolean not null default true,

  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),
  olusturan_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id     uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,

  check (ad is not null or ad_en is not null)
);

create table beceri_esanlamlilari (
  id                 uuid primary key default gen_random_uuid(),
  beceri_id          uuid not null references beceriler (id) on delete cascade,
  esanlamli          text not null check (char_length(esanlamli) between 1 and 300),
  dil                text not null check (dil in ('tr', 'en')),

  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),
  olusturan_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id     uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred
);

create table beceri_iliskileri (
  id                 uuid primary key default gen_random_uuid(),
  kaynak_beceri_id   uuid not null references beceriler (id) on delete cascade,
  hedef_beceri_id    uuid not null references beceriler (id) on delete cascade,
  iliski_tipi        text not null check (iliski_tipi in ('ust_beceri', 'iliskili', 'on_kosul')),

  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),
  olusturan_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id     uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,

  check (kaynak_beceri_id <> hedef_beceri_id),
  check (iliski_tipi <> 'iliskili' or kaynak_beceri_id < hedef_beceri_id),
  unique (kaynak_beceri_id, hedef_beceri_id, iliski_tipi)
);

create table meslekler (
  id                 uuid primary key default gen_random_uuid(),
  esco_uri           text unique check (esco_uri like 'http://data.europa.eu/esco/occupation/%'),
  isco_kodu          text check (isco_kodu ~ '^[0-9]{1,4}$'),
  ad                 text check (char_length(ad)    between 1 and 300),
  ad_en              text check (char_length(ad_en) between 1 and 300),
  aciklama           text check (char_length(aciklama)    <= 4000),
  aciklama_en        text check (char_length(aciklama_en) <= 4000),
  aktif_mi           boolean not null default true,

  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),
  olusturan_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id     uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,

  check (ad is not null or ad_en is not null)
);

create table meslek_becerileri (
  id                 uuid primary key default gen_random_uuid(),
  meslek_id          uuid not null references meslekler (id) on delete cascade,
  beceri_id          uuid not null references beceriler (id) on delete cascade,
  onem               text not null check (onem in ('temel', 'istege_bagli')),

  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),
  olusturan_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id     uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,

  unique (meslek_id, beceri_id)
);

create table proje_becerileri (
  id                 uuid primary key default gen_random_uuid(),
  proje_id           uuid not null references projeler (id) on delete cascade,
  beceri_id          uuid not null references beceriler (id) on delete restrict,

  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),
  olusturan_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id     uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,

  unique (proje_id, beceri_id)
);

alter table projeler drop column teknolojiler;

create unique index beceriler_ozel_ad_tekil_idx
  on beceriler (lower(coalesce(ad, ad_en))) where esco_uri is null;
create index beceriler_kategori_id_idx on beceriler (kategori_id);
create index beceriler_ad_trgm_idx     on beceriler using gin (ad    extensions.gin_trgm_ops);
create index beceriler_ad_en_trgm_idx  on beceriler using gin (ad_en extensions.gin_trgm_ops);

create unique index beceri_esanlamlilari_tekil_idx
  on beceri_esanlamlilari (beceri_id, dil, lower(esanlamli));
create index beceri_esanlamlilari_trgm_idx
  on beceri_esanlamlilari using gin (esanlamli extensions.gin_trgm_ops);

create index beceri_iliskileri_hedef_idx on beceri_iliskileri (hedef_beceri_id);

create index meslekler_isco_kodu_idx  on meslekler (isco_kodu);
create index meslekler_ad_trgm_idx    on meslekler using gin (ad    extensions.gin_trgm_ops);
create index meslekler_ad_en_trgm_idx on meslekler using gin (ad_en extensions.gin_trgm_ops);

create index meslek_becerileri_beceri_idx on meslek_becerileri (beceri_id);
create index proje_becerileri_beceri_idx  on proje_becerileri  (beceri_id);

create trigger beceri_kategorileri_denetim  before insert or update on beceri_kategorileri  for each row execute function private.denetim_alanlarini_ayarla();
create trigger beceriler_denetim            before insert or update on beceriler            for each row execute function private.denetim_alanlarini_ayarla();
create trigger beceri_esanlamlilari_denetim before insert or update on beceri_esanlamlilari for each row execute function private.denetim_alanlarini_ayarla();
create trigger beceri_iliskileri_denetim    before insert or update on beceri_iliskileri    for each row execute function private.denetim_alanlarini_ayarla();
create trigger meslekler_denetim            before insert or update on meslekler            for each row execute function private.denetim_alanlarini_ayarla();
create trigger meslek_becerileri_denetim    before insert or update on meslek_becerileri    for each row execute function private.denetim_alanlarini_ayarla();
create trigger proje_becerileri_denetim     before insert or update on proje_becerileri     for each row execute function private.denetim_alanlarini_ayarla();

create trigger beceri_kategorileri_id_koruma  before update on beceri_kategorileri  for each row execute function private.id_degistirilemez();
create trigger beceriler_id_koruma            before update on beceriler            for each row execute function private.id_degistirilemez();
create trigger beceri_esanlamlilari_id_koruma before update on beceri_esanlamlilari for each row execute function private.id_degistirilemez();
create trigger beceri_iliskileri_id_koruma    before update on beceri_iliskileri    for each row execute function private.id_degistirilemez();
create trigger meslekler_id_koruma            before update on meslekler            for each row execute function private.id_degistirilemez();
create trigger meslek_becerileri_id_koruma    before update on meslek_becerileri    for each row execute function private.id_degistirilemez();
create trigger proje_becerileri_id_koruma     before update on proje_becerileri     for each row execute function private.id_degistirilemez();

create or replace function beceri_ara(p_metin text, p_limit int default 20)
returns table (beceri_id uuid, gorunen_ad text, eslesen_metin text, kategori_id uuid)
language sql
stable
set search_path = public, pg_temp
as $$
  with girdi as (
    select trim(p_metin) as metin,
           replace(replace(replace(trim(p_metin), '\', '\\'), '%', '\%'), '_', '\_') as kacisli
  ),
  adaylar as (
    select b.id, b.ad as eslesen, b.kategori_id
      from beceriler b, girdi g
     where b.aktif_mi and b.ad ilike '%' || g.kacisli || '%'
    union all
    select b.id, b.ad_en, b.kategori_id
      from beceriler b, girdi g
     where b.aktif_mi and b.ad_en ilike '%' || g.kacisli || '%'
    union all
    select b.id, e.esanlamli, b.kategori_id
      from beceri_esanlamlilari e
      join beceriler b on b.id = e.beceri_id
     cross join girdi g
     where b.aktif_mi and e.esanlamli ilike '%' || g.kacisli || '%'
  ),
  puanli as (
    select a.id, a.eslesen, a.kategori_id,
           case when lower(a.eslesen) = lower(g.metin)            then 0
                when a.eslesen ilike g.kacisli || '%'             then 1
                else 2 end as derece
      from adaylar a, girdi g
  ),
  en_iyi as (
    select distinct on (id) id, eslesen, kategori_id, derece
      from puanli
     order by id, derece, char_length(eslesen)
  )
  select e.id, coalesce(b.ad, b.ad_en), e.eslesen, e.kategori_id
    from en_iyi e
    join beceriler b on b.id = e.id
   where char_length((select metin from girdi)) >= 2
   order by e.derece, char_length(e.eslesen), coalesce(b.ad, b.ad_en)
   limit least(greatest(p_limit, 1), 50);
$$;

grant execute on function beceri_ara(text, int) to anon, authenticated, service_role;

grant select on beceri_kategorileri, beceriler, beceri_esanlamlilari, beceri_iliskileri, meslekler, meslek_becerileri to anon, authenticated;
grant insert, update, delete on beceri_kategorileri, beceriler, beceri_esanlamlilari, beceri_iliskileri, meslekler, meslek_becerileri to authenticated;
grant select, insert, delete on proje_becerileri to authenticated;
grant all on beceri_kategorileri, beceriler, beceri_esanlamlilari, beceri_iliskileri, meslekler, meslek_becerileri, proje_becerileri to service_role;

alter table beceri_kategorileri  enable row level security;
alter table beceriler            enable row level security;
alter table beceri_esanlamlilari enable row level security;
alter table beceri_iliskileri    enable row level security;
alter table meslekler            enable row level security;
alter table meslek_becerileri    enable row level security;
alter table proje_becerileri     enable row level security;

create policy "beceri_kategorileri: herkes okur"         on beceri_kategorileri for select to anon, authenticated using (true);
create policy "beceri_kategorileri: sadece yonetici ekler"    on beceri_kategorileri for insert to authenticated with check ((select private.rolu_var_mi('yonetici')));
create policy "beceri_kategorileri: sadece yonetici gunceller" on beceri_kategorileri for update to authenticated using ((select private.rolu_var_mi('yonetici'))) with check ((select private.rolu_var_mi('yonetici')));
create policy "beceri_kategorileri: sadece yonetici siler"    on beceri_kategorileri for delete to authenticated using ((select private.rolu_var_mi('yonetici')));

create policy "beceriler: herkes okur"                   on beceriler for select to anon, authenticated using (true);
create policy "beceriler: sadece yonetici ekler"         on beceriler for insert to authenticated with check ((select private.rolu_var_mi('yonetici')));
create policy "beceriler: sadece yonetici gunceller"     on beceriler for update to authenticated using ((select private.rolu_var_mi('yonetici'))) with check ((select private.rolu_var_mi('yonetici')));
create policy "beceriler: sadece yonetici siler"         on beceriler for delete to authenticated using ((select private.rolu_var_mi('yonetici')));

create policy "beceri_esanlamlilari: herkes okur"               on beceri_esanlamlilari for select to anon, authenticated using (true);
create policy "beceri_esanlamlilari: sadece yonetici ekler"     on beceri_esanlamlilari for insert to authenticated with check ((select private.rolu_var_mi('yonetici')));
create policy "beceri_esanlamlilari: sadece yonetici gunceller" on beceri_esanlamlilari for update to authenticated using ((select private.rolu_var_mi('yonetici'))) with check ((select private.rolu_var_mi('yonetici')));
create policy "beceri_esanlamlilari: sadece yonetici siler"     on beceri_esanlamlilari for delete to authenticated using ((select private.rolu_var_mi('yonetici')));

create policy "beceri_iliskileri: herkes okur"               on beceri_iliskileri for select to anon, authenticated using (true);
create policy "beceri_iliskileri: sadece yonetici ekler"     on beceri_iliskileri for insert to authenticated with check ((select private.rolu_var_mi('yonetici')));
create policy "beceri_iliskileri: sadece yonetici gunceller" on beceri_iliskileri for update to authenticated using ((select private.rolu_var_mi('yonetici'))) with check ((select private.rolu_var_mi('yonetici')));
create policy "beceri_iliskileri: sadece yonetici siler"     on beceri_iliskileri for delete to authenticated using ((select private.rolu_var_mi('yonetici')));

create policy "meslekler: herkes okur"               on meslekler for select to anon, authenticated using (true);
create policy "meslekler: sadece yonetici ekler"     on meslekler for insert to authenticated with check ((select private.rolu_var_mi('yonetici')));
create policy "meslekler: sadece yonetici gunceller" on meslekler for update to authenticated using ((select private.rolu_var_mi('yonetici'))) with check ((select private.rolu_var_mi('yonetici')));
create policy "meslekler: sadece yonetici siler"     on meslekler for delete to authenticated using ((select private.rolu_var_mi('yonetici')));

create policy "meslek_becerileri: herkes okur"               on meslek_becerileri for select to anon, authenticated using (true);
create policy "meslek_becerileri: sadece yonetici ekler"     on meslek_becerileri for insert to authenticated with check ((select private.rolu_var_mi('yonetici')));
create policy "meslek_becerileri: sadece yonetici gunceller" on meslek_becerileri for update to authenticated using ((select private.rolu_var_mi('yonetici'))) with check ((select private.rolu_var_mi('yonetici')));
create policy "meslek_becerileri: sadece yonetici siler"     on meslek_becerileri for delete to authenticated using ((select private.rolu_var_mi('yonetici')));

create policy "proje_becerileri: kendi projelerini veya yonetici hepsini okur"
  on proje_becerileri for select
  to authenticated
  using (
    exists (select 1 from projeler p where p.id = proje_id and p.aday_id = (select auth.uid()))
    or (select private.rolu_var_mi('yonetici'))
  );

create policy "proje_becerileri: kendi projesine ekler"
  on proje_becerileri for insert
  to authenticated
  with check (exists (select 1 from projeler p where p.id = proje_id and p.aday_id = (select auth.uid())));

create policy "proje_becerileri: kendi projesinden siler"
  on proje_becerileri for delete
  to authenticated
  using (exists (select 1 from projeler p where p.id = proje_id and p.aday_id = (select auth.uid())));

insert into beceri_kategorileri (kod, ad, sira) values
  ('programlama_dilleri', 'Programlama Dilleri',       1),
  ('frontend',            'Frontend',                  2),
  ('backend',             'Backend',                   3),
  ('mobil',               'Mobil',                     4),
  ('veritabanlari',       'Veritabanları',             5),
  ('devops_bulut',        'DevOps & Bulut',            6),
  ('yapay_zeka_veri',     'Yapay Zeka & Veri Bilimi',  7),
  ('test',                'Test',                      8),
  ('ui_ux',               'UI/UX Tasarım',             9),
  ('araclar',             'Araçlar',                  10),
  ('metodolojiler',       'Metodolojiler',            11),
  ('yabanci_diller',      'Yabancı Diller',           12),
  ('kisisel_beceriler',   'Kişisel Beceriler',        13),
  ('diger',               'Diğer',                    14);

commit;

-- ===== MODÜL 04 — CV dosyaları, KVKK rıza, Storage =====
begin;

create table riza_metinleri (
  id                 uuid primary key default gen_random_uuid(),
  tur                text not null check (tur in ('aydinlatma_metni', 'kullanim_kosullari', 'acik_riza_yurt_disi_aktarim')),
  surum              smallint not null check (surum > 0),
  baslik             text not null check (char_length(baslik) between 1 and 200),
  icerik             text not null check (char_length(icerik) between 1 and 50000),
  yururluk_tarihi    timestamptz not null,

  olusturma_tarihi   timestamptz not null default now(),
  guncelleme_tarihi  timestamptz not null default now(),
  olusturan_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id     uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,

  unique (tur, surum)
);

create table riza_kayitlari (
  id                  uuid primary key default gen_random_uuid(),
  kullanici_id        uuid not null references sistem_kullanicilari (id) on delete cascade,
  riza_metni_id       uuid not null references riza_metinleri (id) on delete restrict,
  ip_adresi           inet,
  geri_alinma_tarihi  timestamptz,

  olusturma_tarihi    timestamptz not null default now(),
  guncelleme_tarihi   timestamptz not null default now(),
  olusturan_id        uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id      uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred
);

create table cv_dosyalari (
  id                   uuid primary key default gen_random_uuid(),
  aday_id              uuid not null references aday_profilleri (id) on delete cascade,
  depolama_yolu        text not null unique,
  orijinal_dosya_adi   text not null check (char_length(orijinal_dosya_adi) between 1 and 255),
  mime_tipi            text not null check (mime_tipi in ('application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')),
  boyut_bayt           bigint not null check (boyut_bayt between 1 and 10485760),
  birincil_mi          boolean not null default false,

  olusturma_tarihi     timestamptz not null default now(),
  guncelleme_tarihi    timestamptz not null default now(),
  olusturan_id         uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,
  guncelleyen_id       uuid references sistem_kullanicilari (id) on delete set null deferrable initially deferred,

  check (depolama_yolu like aday_id::text || '/%')
);

create unique index riza_kayitlari_aktif_tekil_idx
  on riza_kayitlari (kullanici_id, riza_metni_id) where geri_alinma_tarihi is null;
create index riza_kayitlari_riza_metni_idx on riza_kayitlari (riza_metni_id);

create unique index cv_dosyalari_birincil_tekil_idx on cv_dosyalari (aday_id) where birincil_mi;
create index cv_dosyalari_aday_idx on cv_dosyalari (aday_id, olusturma_tarihi desc);

create view guncel_riza_metinleri
with (security_invoker = true) as
select distinct on (tur) id, tur, surum, baslik, icerik, yururluk_tarihi
from riza_metinleri
where yururluk_tarihi <= now()
order by tur, surum desc;

create trigger riza_metinleri_denetim before insert or update on riza_metinleri for each row execute function private.denetim_alanlarini_ayarla();
create trigger riza_kayitlari_denetim before insert or update on riza_kayitlari for each row execute function private.denetim_alanlarini_ayarla();
create trigger cv_dosyalari_denetim   before insert or update on cv_dosyalari   for each row execute function private.denetim_alanlarini_ayarla();

create trigger riza_metinleri_id_koruma before update on riza_metinleri for each row execute function private.id_degistirilemez();
create trigger riza_kayitlari_id_koruma before update on riza_kayitlari for each row execute function private.id_degistirilemez();
create trigger cv_dosyalari_id_koruma   before update on cv_dosyalari   for each row execute function private.id_degistirilemez();

create or replace function private.riza_metni_degismez()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if (new.tur, new.surum, new.baslik, new.icerik, new.yururluk_tarihi)
     is distinct from (old.tur, old.surum, old.baslik, old.icerik, old.yururluk_tarihi)
     and exists (select 1 from riza_kayitlari where riza_metni_id = old.id) then
    raise exception 'Bu metne rıza verilmiş; içeriği değiştirilemez. Yeni bir sürüm ekleyin.';
  end if;
  return new;
end;
$$;

create trigger riza_metinleri_degismez
  before update on riza_metinleri
  for each row execute function private.riza_metni_degismez();

create or replace function private.riza_kaydi_degismez()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if (new.kullanici_id, new.riza_metni_id, new.ip_adresi, new.olusturma_tarihi)
     is distinct from (old.kullanici_id, old.riza_metni_id, old.ip_adresi, old.olusturma_tarihi) then
    raise exception 'Rıza kaydı değiştirilemez.';
  end if;
  if old.geri_alinma_tarihi is not null then
    raise exception 'Geri alınmış rıza kaydı değiştirilemez.';
  end if;
  return new;
end;
$$;

create trigger riza_kayitlari_degismez
  before update on riza_kayitlari
  for each row execute function private.riza_kaydi_degismez();

create or replace function private.yurt_disi_rizasi_var_mi()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from riza_kayitlari rk
    join guncel_riza_metinleri g on g.id = rk.riza_metni_id
    where g.tur = 'acik_riza_yurt_disi_aktarim'
      and rk.kullanici_id = (select auth.uid())
      and rk.geri_alinma_tarihi is null
  );
$$;

create or replace function private.aday_profili_var_mi()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from aday_profilleri where id = (select auth.uid()));
$$;

create or replace function riza_ver(p_riza_metni_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_kullanici uuid := (select auth.uid());
  v_ip        inet;
  v_id        uuid;
begin
  if v_kullanici is null then
    raise exception 'Rıza vermek için giriş yapılmalı.';
  end if;

  if not exists (select 1 from guncel_riza_metinleri where id = p_riza_metni_id) then
    raise exception 'Bu metin yürürlükteki güncel sürüm değil.';
  end if;

  select id into v_id
  from riza_kayitlari
  where kullanici_id = v_kullanici
    and riza_metni_id = p_riza_metni_id
    and geri_alinma_tarihi is null;

  if v_id is not null then
    return v_id;
  end if;

  begin
    v_ip := nullif(trim(split_part(
              coalesce(current_setting('request.headers', true), '{}')::json ->> 'x-forwarded-for',
              ',', 1)), '')::inet;
  exception when others then
    v_ip := null;
  end;

  insert into riza_kayitlari (kullanici_id, riza_metni_id, ip_adresi)
  values (v_kullanici, p_riza_metni_id, v_ip)
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function riza_geri_al(p_tur text)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_adet integer;
begin
  if (select auth.uid()) is null then
    raise exception 'Rızayı geri almak için giriş yapılmalı.';
  end if;

  update riza_kayitlari rk
     set geri_alinma_tarihi = now()
    from riza_metinleri m
   where m.id = rk.riza_metni_id
     and m.tur = p_tur
     and rk.kullanici_id = (select auth.uid())
     and rk.geri_alinma_tarihi is null;

  get diagnostics v_adet = row_count;
  return v_adet;
end;
$$;

create or replace function private.cv_dosya_bilgisini_doldur()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_meta jsonb;
begin
  select o.metadata into v_meta
  from storage.objects o
  where o.bucket_id = 'cv-dosyalari'
    and o.name = new.depolama_yolu;

  if v_meta is null then
    raise exception 'CV dosyası depoda bulunamadı: %', new.depolama_yolu;
  end if;

  new.mime_tipi   := v_meta ->> 'mimetype';
  new.boyut_bayt  := (v_meta ->> 'size')::bigint;
  new.birincil_mi := not exists (select 1 from cv_dosyalari where aday_id = new.aday_id);
  return new;
end;
$$;

create trigger cv_dosyalari_bilgi_doldur
  before insert on cv_dosyalari
  for each row execute function private.cv_dosya_bilgisini_doldur();

create or replace function private.cv_alanlarini_koru()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if (new.aday_id, new.depolama_yolu, new.orijinal_dosya_adi, new.mime_tipi, new.boyut_bayt)
     is distinct from (old.aday_id, old.depolama_yolu, old.orijinal_dosya_adi, old.mime_tipi, old.boyut_bayt) then
    raise exception 'CV dosya bilgileri değiştirilemez; yeni dosya yükleyin.';
  end if;
  if old.birincil_mi and not new.birincil_mi and pg_trigger_depth() = 1 then
    raise exception 'Birincil CV''yi değiştirmek için başka bir CV''yi birincil yapın.';
  end if;
  if new.birincil_mi and not old.birincil_mi then
    update cv_dosyalari
       set birincil_mi = false
     where aday_id = new.aday_id
       and id <> new.id
       and birincil_mi;
  end if;
  return new;
end;
$$;

create trigger cv_dosyalari_alan_koruma
  before update on cv_dosyalari
  for each row execute function private.cv_alanlarini_koru();

create or replace function private.birincil_cv_silinince_yenisini_sec()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if old.birincil_mi then
    update cv_dosyalari
       set birincil_mi = true
     where id = (
       select id from cv_dosyalari
        where aday_id = old.aday_id
        order by olusturma_tarihi desc
        limit 1
     );
  end if;
  return old;
end;
$$;

create trigger cv_dosyalari_birincil_devri
  after delete on cv_dosyalari
  for each row execute function private.birincil_cv_silinince_yenisini_sec();

grant execute on function private.yurt_disi_rizasi_var_mi() to authenticated, service_role;
grant execute on function private.aday_profili_var_mi()    to authenticated, service_role;
revoke execute on function riza_ver(uuid)     from public, anon;
revoke execute on function riza_geri_al(text) from public, anon;
grant  execute on function riza_ver(uuid)     to authenticated, service_role;
grant  execute on function riza_geri_al(text) to authenticated, service_role;

grant select on riza_metinleri, guncel_riza_metinleri to anon, authenticated;
grant insert, update, delete on riza_metinleri to authenticated;
grant select on riza_kayitlari to authenticated;
grant select, insert, delete on cv_dosyalari to authenticated;
grant update (birincil_mi) on cv_dosyalari to authenticated;
grant all on riza_metinleri, riza_kayitlari, cv_dosyalari to service_role;
grant select on guncel_riza_metinleri to service_role;

alter table riza_metinleri enable row level security;
alter table riza_kayitlari enable row level security;
alter table cv_dosyalari   enable row level security;

create policy "riza_metinleri: herkes okur"
  on riza_metinleri for select to anon, authenticated using (true);
create policy "riza_metinleri: sadece yonetici ekler"
  on riza_metinleri for insert to authenticated with check ((select private.rolu_var_mi('yonetici')));
create policy "riza_metinleri: sadece yonetici gunceller"
  on riza_metinleri for update to authenticated using ((select private.rolu_var_mi('yonetici'))) with check ((select private.rolu_var_mi('yonetici')));
create policy "riza_metinleri: sadece yonetici siler"
  on riza_metinleri for delete to authenticated using ((select private.rolu_var_mi('yonetici')));

create policy "riza_kayitlari: kendi kayitlarini veya yonetici hepsini okur"
  on riza_kayitlari for select to authenticated
  using (kullanici_id = (select auth.uid()) or (select private.rolu_var_mi('yonetici')));

create policy "cv_dosyalari: kendi dosyalarini okur"
  on cv_dosyalari for select to authenticated
  using (aday_id = (select auth.uid()));

create policy "cv_dosyalari: rizasi olan aday kendi dosyasini kaydeder"
  on cv_dosyalari for insert to authenticated
  with check (aday_id = (select auth.uid()) and (select private.yurt_disi_rizasi_var_mi()));

create policy "cv_dosyalari: kendi dosyasini birincil yapar"
  on cv_dosyalari for update to authenticated
  using (aday_id = (select auth.uid()))
  with check (aday_id = (select auth.uid()));

create policy "cv_dosyalari: depodan silinmis dosyanin kaydini siler"
  on cv_dosyalari for delete to authenticated
  using (
    aday_id = (select auth.uid())
    and not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'cv-dosyalari' and o.name = depolama_yolu
    )
  );

create policy "cv-dosyalari: rizasi olan aday kendi klasorune yukler"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'cv-dosyalari'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.aday_profili_var_mi())
    and (select private.yurt_disi_rizasi_var_mi())
  );

create policy "cv-dosyalari: aday kendi dosyalarini gorur"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'cv-dosyalari'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "cv-dosyalari: aday kendi dosyalarini siler"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'cv-dosyalari'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'cv-dosyalari',
  'cv-dosyalari',
  false,
  10485760,
  array['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
);

commit;
