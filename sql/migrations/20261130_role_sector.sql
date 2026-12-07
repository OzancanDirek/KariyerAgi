alter table public.meslekler add column if not exists sektor_kodu text;
create index if not exists meslekler_sektor_kodu_idx on public.meslekler(sektor_kodu);
