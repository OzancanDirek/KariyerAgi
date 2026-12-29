# Pathora

Kariyer gelişimi ve beceri takip platformu. Canlı adres: [pathora.com.tr](https://pathora.com.tr)

Adaylar profilini ve CV'sini hazırlar, hedeflediği role göre eksik becerilerini görür, öğrenme planını izler ve ilanlara başvurur. İşverenler ilan yayımlar, başvuruları aşama aşama yönetir. Yöneticiler şirketleri inceler, dersleri ve eğitim kaynaklarını düzenler. Arayüz Türkçe ve İngilizcedir.

Projenin ilk adı CareerPath'tir; bazı klasör, ad alanı ve hizmet adlarında bu ad durur.

## Özellikler

**Aday**
- Profil, deneyim, eğitim, proje ve sertifika kayıtları
- CV yükleme, CV hazırlama ve yapay zekâ destekli CV değerlendirmesi
- Beceri haritası, hedef role göre yol haritası, dersler ve testler
- Şirket ilanları ve uluslararası ilanlar, ilana hazırlık adımları, mülakat provası

**İşveren**
- Şirket kaydı ve ekip üyelikleri
- İlan oluşturma, başvuru aşamaları, aday karşılaştırma ve ilan ölçütlerine göre eşleşme

**Yönetici**
- Şirket incelemesi, ders ve soru yönetimi, eğitim kaynakları

## Teknolojiler

| Katman | Kullanılan |
| --- | --- |
| Web | React 19, Vite, Tailwind CSS, i18next |
| API | ASP.NET Core 8 (C#) |
| Veritabanı, kimlik ve dosyalar | Supabase (PostgreSQL, Auth, Storage) |
| Yapay zekâ | Google Gemini API; yalnızca sunucudan çağrılır |
| Yayın | Docker Compose, Nginx, Caddy |

## Klasörler

| Klasör | İçerik |
| --- | --- |
| `apps/web` | Web uygulaması |
| `apps/api` | API |
| `apps/api.contractchecks` | API ve veri kurallarını denetleyen kontroller |
| `tests` | Birim, API ve tarayıcı testleri; canlıya bağlanmayan test ortamı |
| `sql/migrations` | Tarih sırasıyla veritabanı değişiklikleri |
| `supabase/functions` | Hesap imha işi |
| `deploy/vps` | Sunucu kurulumu |
| `tools` | Beceri kataloğu ve soru yükleme betikleri |
| `docs` | Özellik ve sözleşme belgeleri |

## Yerelde çalıştırma

Gerekenler: .NET 8 SDK, Node.js 22 ve bir Supabase projesi.

1. Önce `sql/00_baslangic_semasi.sql` dosyasını, sonra `sql/migrations` içindeki dosyaları tarih sırasıyla Supabase projesine uygulayın.
2. `apps/api/appsettings.Development.example.json` dosyasını `appsettings.Development.json` adıyla kopyalayıp Supabase adresinizi ve publishable anahtarınızı yazın. Bu dosya Git'e eklenmez.
3. API'yi başlatın. Adresi `http://localhost:5088`:

   ```sh
   cd apps/api
   dotnet run
   ```

4. Ayrı bir terminalde web uygulamasını başlatın. Adresi `http://localhost:3000`:

   ```sh
   cd apps/web
   npm install
   npm run dev
   ```

Yapay zekâ özellikleri için API sürecinde `Gemini__ApiKey` gerekir. Gizli anahtarlar yalnızca sunucuda tutulur; web uygulamasına veya Git'e yazılmaz.

## Kontroller

```sh
dotnet run --project apps/api.contractchecks/CareerPath.ContractChecks.csproj
npm run build --prefix apps/web
```

Birim, API ve tarayıcı testleri ile yeni özellikte uyulacak kurallar [tests/README.md](tests/README.md) dosyasındadır. GitHub aynı kontrolleri her gönderimde çalıştırır.

## Belgeler

- [API](apps/api/README.md) ve [web](apps/web/README.md) ayrıntıları
- [Mobil ekip için API sözleşmesi](docs/MOBIL_API_20261130.md)
- [Başvuru ve ilan eşleşmesi](docs/ORTAK_ESLESME_VE_BASVURU_SOZLESMESI.md)
- [CV puanlama ölçütleri](docs/CV_PUANLAMA.md)
- [Veritabanı envanteri](docs/VERITABANI_ENVANTERI.md)
- [Silme kuralları](docs/SOFT_DELETE.md) ve [hesap kapatma](docs/HESAP_KAPATMA_VE_IMHA.md)
- [Sunucu kurulumu](deploy/vps/README.md)
- [Test listesi](docs/QA_MASTER_CHECKLIST.md), [hata raporu](docs/BUG_REPORT.md), [regresyon testleri](docs/REGRESSION_TESTS.md) ve [denetim durumu](docs/QA_PROGRESS.md)

## Git akışı

`main` canlıdaki sürümü tutar. Yeni işler ayrı bir dalda geliştirilir, canlıya alındıktan sonra `main` dalına birleştirilir.
