# Testler

Testler canlıya bağlanmaz. `stack/up.sh`, bilgisayarında canlının küçük bir kopyasını kurar: gerçek PostgreSQL ve
PostgREST üzerinde deponun bütün SQL göçleri ve RLS kuralları, gerçek API, derlenmiş web uygulaması. Yalnız Supabase
Auth/Storage, Gemini ve Arbeitnow'un yerine sahte servisler çalışır (`stack/gateway.mjs`, `stack/gemini.mjs`).

| Komut (`tests` klasöründe) | Ne yapar |
|---|---|
| `npm ci && npx playwright install chromium` | Araçları kurar (bir kez) |
| `npm run lint` | Tanımsız ad, eksik import, yanlış hook kullanımı |
| `npm run unit` | Tarih/bağlantı kuralları, çeviri eksikleri, göç sırası, gizli anahtar taraması |
| `npm run stack` | Test ortamını sıfırdan kurar (`npm run stack:down` kapatır) |
| `npm run api` | API, yetki, veritabanı kuralları ve jüri zinciri |
| `npm run e2e` | Tarayıcı testleri: bütün ekranlar, 8 genişlik, iki dil, formlar, akışlar |
| `npm run perf` | Açılış süresi ölçümü |

Gerekenler: PostgreSQL 16 (`PGHOST`, `PGPORT`, `PGUSER`), [PostgREST](https://github.com/PostgREST/postgrest/releases) 12, .NET 8, Node 22.
Önce `npm --prefix apps/web run build` çalıştırılır. GitHub'da aynı adımlar `.github/workflows/test.yml` ile her PR'da çalışır.

## Yeni özellik eklerken

1. **Hata düzeltiyorsan** önce hatayı üreten testi yaz, başarısız olduğunu gör, sonra düzelt.
2. **Yeni API ucu:** `api/` altına başarılı, hatalı ve yetkisiz istek testi ekle. Yetki ve bozuk veri taramaları (`05-…`) yeni ucu
   OpenAPI'den kendiliğinden bulur; adaya özelse yolu `Program.cs` içindeki `candidateOnlyPaths` listesine yaz.
3. **Yeni ekran:** `e2e/helpers.mjs` içindeki `SCREENS` listesine ekle; hata, taşma ve dil taramasına kendiliğinden girer.
4. **Yeni form:** `ValidatedForm` + `FieldError` kullan. Boş, sınır, çift tıklama ve bağlantı kesilmesi testleri `e2e/02-…` içindedir.
5. **Yeni metin:** iki dilde yaz; eksik çeviriyi `UNT-LNG-001` bulur.
6. **Yeni SQL göçü:** dosya adını `stack/migration_order.txt` sonuna ekle.
7. Test adı `KOD [rol] ÖNCELİK açıklama` biçimindedir. `npm run report` bu adlardan `docs/QA_MASTER_CHECKLIST.md` dosyasını üretir.
