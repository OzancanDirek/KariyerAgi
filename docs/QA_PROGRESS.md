# Kalite denetimi: ilerleme

## 29 Aralık 2026

**Ortam.** Taban sürüm `1a35c34` (canlıdaki sürüm). Bütün testler canlının izole kopyasında çalıştı: gerçek PostgreSQL ve
PostgREST, deponun bütün göçleri, gerçek API ve web derlemesi; Supabase Auth/Storage, Gemini ve Arbeitnow sahte. Canlı
veriye ve üretim anahtarlarına dokunulmadı.

| Denetim | Sonuç |
|---|---|
| API ve web derlemesi | Hatasız |
| API sözleşme denetimleri | Geçti (318 beceri, 90 meslek) |
| Kaynak denetimi (ESLint) | Hatasız |
| Birim ve API testleri | 220 / 220 |
| Tarayıcı testleri | 130 / 130 |
| Eşleşme önerisi birim testi | 3 / 3 |
| Ana zincir (`WEB-JRY-001`) | Geçti |

26 hata düzeltildi (P0: 0, P1: 8, P2: 13, P3: 5). Ayrıntı: [BUG_REPORT.md](BUG_REPORT.md). Test listesi ve çalıştırılamayan
maddeler: [QA_MASTER_CHECKLIST.md](QA_MASTER_CHECKLIST.md).

**Performans.** 4 Mbit ve 100 ms gecikmede ana sayfanın ilk açılışı ortanca 2,7 saniye, önbellekli ikinci açılışı 0,4–0,5
saniye. Yerelde ekran açılışları 0,2–0,4 saniye. Bu denetimde hız iyileştirmesi yapılmadı.

**Aynı gün, ikinci bölüm.** Pathora yükleme göstergesi eklendi (`apps/web/src/shared/ui/loader`): ilk açılışta tam ekran,
sayfa geçişinde içerik alanında, dar yerlerde satır içi. 14 yeni test (`WEB-YUK-001` – `014`). Tarayıcı testleri artık
canlıdaki yazı tipleriyle çalışır: 144 / 144. GitHub'daki ilk çalışmada tarayıcı adımı başarısız oldu; sonraki
çalışmada hangi testin takıldığı özet sayfasında görünür.

**Aynı gün, üçüncü bölüm: yeni aday tasarımı** (dal `feature/yeni-tasarim`, canlıda değil). Giriş, kayıt ve bütün aday
ekranları yeni tasarıma geçti; işveren ve yönetici ekranları eski görünümünde kaldı. Yalnız `apps/web` ve `tests` değişti.
Yeni bağımlılık: `three` (3D sahneler, ayrı dosyada, sayfa çizildikten sonra iner). 3D desteklenmeyen cihazda resim görünür.

| Denetim | Sonuç |
|---|---|
| Birim ve API testleri | 220 / 220 |
| Tarayıcı testleri | 149 / 149 (`WEB-TAS-001` – `005` yeni) |
| İşveren ve yönetici ekranları, 1440 ve 390 | 24 sayfa ve 8 pencere görüntüsü eskisiyle piksel piksel aynı |
| CV PDF'i | Metin ve sayfa sayısı aynı |

Denenmedi: gerçek telefon, Safari ve Firefox, ekran okuyucu, canlı sunucu. 3D sahneler yalnız yazılımla çizen bir
tarayıcıda denendi; gerçek cihazdaki akıcılığı ölçülmedi.

## Yayın bekleyenler

1. `sql/migrations/20261230_kota_iadesi_ve_yeniden_davet.sql` Supabase'de çalıştırılacak. Yalnız işlev ekler ve
   `sirket_calisani_davet_et` işlevini yeniler; tablo ve kayıt değiştirmez.
2. Web, API ve `deploy/vps/nginx.conf` sunucuya gönderilecek.

Sıra önemli değildir. SQL olmadan yeni kod çalışır, yalnız hak iadesi ve yeniden davet olmaz (yerelde denendi).

**Geri alma.** Kod: dağıtım betiğinin aldığı yedek ve `rollback <ZAMAN>`. SQL: aşağıdaki iki satır, ardından
`sql/migrations/20261104_company_memberships.sql` içindeki `sirket_calisani_davet_et` tanımının yeniden çalıştırılması.

```sql
drop function if exists public.cv_analizi_hakki_birak(uuid);
drop function if exists public.yazi_hakki_birak(uuid);
```

## Sıradaki oturum

- Yayından sonra [REGRESSION_TESTS.md](REGRESSION_TESTS.md) sonundaki beş canlı kontrol.
- GitHub Actions'ın ilk çalışması; kırmızıysa iş akışı düzeltilir.
- Açık maddeler A-01 – A-05 ve listedeki BLOCKED / NOT TESTED satırları.
