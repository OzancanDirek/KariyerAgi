begin;

alter table public.aday_becerileri add column if not exists gizlendi_mi boolean not null default false;
-- Existing deleted rows used both meanings; keep them hidden until candidates revisit them.
update public.aday_becerileri set gizlendi_mi = true where is_deleted and not gizlendi_mi;
create index if not exists aday_becerileri_gizlenen_idx on public.aday_becerileri(aday_id, beceri_id) where gizlendi_mi;

commit;
