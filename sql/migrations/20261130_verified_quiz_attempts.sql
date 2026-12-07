begin;

create table if not exists public.dogrulanmis_quiz_sonuclari (
  id uuid primary key default gen_random_uuid(),
  kullanici_id uuid not null references public.sistem_kullanicilari(id) on delete cascade,
  beceri_id uuid references public.beceriler(id),
  banka_kodu text not null,
  sinav_turu text not null check (sinav_turu in ('tutorial', 'skill_gate', 'weekly')),
  bolum_kodu text,
  meslek_id uuid,
  hafta integer check (hafta between 1 and 52),
  dogru_sayisi integer not null,
  soru_sayisi integer not null,
  gecti_mi boolean not null,
  olusturma_tarihi timestamptz not null default now(),
  constraint dogrulanmis_quiz_sonuc_araligi check (soru_sayisi between 5 and 8 and dogru_sayisi between 0 and soru_sayisi)
);

create index if not exists dogrulanmis_quiz_user_idx on public.dogrulanmis_quiz_sonuclari (kullanici_id, olusturma_tarihi desc);
create index if not exists dogrulanmis_quiz_gate_idx on public.dogrulanmis_quiz_sonuclari (kullanici_id, beceri_id, sinav_turu, gecti_mi);
alter table public.dogrulanmis_quiz_sonuclari enable row level security;
revoke all on public.dogrulanmis_quiz_sonuclari from anon, authenticated;
grant select on public.dogrulanmis_quiz_sonuclari to authenticated;
grant select, insert on public.dogrulanmis_quiz_sonuclari to service_role;
create policy dogrulanmis_quiz_own_read on public.dogrulanmis_quiz_sonuclari
  for select to authenticated using (kullanici_id = (select auth.uid()));

commit;
