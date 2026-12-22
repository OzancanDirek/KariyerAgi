-- CV önerilerinin isteğe bağlı ayrıntısı: ilgili bölüm, CV'deki mevcut cümle, önerilen cümle.
-- "oneriler" listesiyle aynı sıradadır; eski analizlerde boş dizidir.
begin;

alter table public.cv_analizleri
  add column if not exists oneri_detaylari jsonb not null default '[]'::jsonb
  check (jsonb_typeof(oneri_detaylari) = 'array');

-- 20261222 ile eklenen tablo da kapatılan hesap kuralına uyar (bkz. 20261116_account_closure_retention.sql).
drop policy if exists hesap_acikligi on public.ilan_hazirliklari;
create policy hesap_acikligi on public.ilan_hazirliklari as restrictive for all to authenticated
  using ((select public.hesap_acik_mi())) with check ((select public.hesap_acik_mi()));

commit;
