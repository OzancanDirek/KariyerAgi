-- Register the three published Paralegal lesson banks for skill verification.
insert into public.quiz_bankali_beceriler (beceri_id, banka_kodu, aktif_mi)
select b.id, mapping.banka_kodu, true
from (values
  ('Dava dosyası yönetimi', 'case-file-management'),
  ('Hukuki yazışma', 'legal-correspondence'),
  ('Mevzuat araştırması', 'legislation-research')
) as mapping(beceri_adi, banka_kodu)
join public.beceriler b on b.ad = mapping.beceri_adi and b.aktif_mi
on conflict (beceri_id) do update
set banka_kodu = excluded.banka_kodu, aktif_mi = true, guncelleme_tarihi = now();
