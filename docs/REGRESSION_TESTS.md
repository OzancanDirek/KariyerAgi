# Regresyon testleri

Bir hata düzeltildiğinde onu üreten test burada yerini alır ve her çalıştırmada yeniden denenir. Kurulum ve komutlar
`tests/README.md` dosyasındadır.

## Ne zaman hangisi

| Değişen yer | Çalıştırılacak |
|---|---|
| Her değişiklik | `npm run lint`, `npm run unit`, web ve API derlemesi |
| `apps/api` | Sözleşme denetimleri, `npm run api` |
| `apps/web` | `npm run e2e` |
| `sql/migrations` | `npm run stack` (bütün göçler boş veritabanına kurulur), `npm run api` |
| Yayından önce | Hepsi. GitHub'da `.github/workflows/test.yml` her PR'da ve `main`e her gönderimde çalıştırır |

## Hata ile testinin eşleşmesi

| Hata | Test |
|---|---|
| B-01 BÜYÜK HARF başlıklı Türkçe CV 45 ATS puanı kaybediyordu | API-CV-015 |
| B-02 Gemini hata verince günlük analiz hakkı yine de harcanıyordu | API-CV-017–020 |
| B-03 1024 px genişlikte (projeksiyon, küçük dizüstü) sayfa bozuluyordu | WEB-SCR-023, 024 |
| B-04 375–390 px telefonda şirket adı 10 px sütuna sıkışıyordu | WEB-SCR-045, 046 |
| B-05 Kendi şirketi olmayan kişi aldığı daveti hiçbir yerde göremiyordu | WEB-TEM-001 |
| B-06 Daveti bir kez reddeden kişi yeniden davet edilemiyordu | API-COM-011 |
| B-07 Kaydedilmemiş bilgiler menü, Esc veya geri düğmesiyle sormadan siliniyordu | WEB-FRM-006, 012, 019, 032; WEB-CVB-002; WEB-ADM-002 |
| B-08 Bir sekmede çıkış yapılınca diğer sekme eski hesapta kalıyordu | WEB-AUT-009 |
| B-09 Gemini hatasında günlük yazı hakkı harcanıyordu | API-WRT-002 |
| B-10 Üretilemeyen meslek taslağı günlük hakkı harcıyordu | API-ROL-015 |
| B-11 Yanlış türde veri gönderilince 500 dönüyordu | API-FUZ-001, 003; API-ADM-004 |
| B-12 “Muhasebeci” veya küçük harfle yazılan meslek katalogla eşleşmiyordu | API-ROL-016, 017 |
| B-13 Doğrudan açılan /privacy sayfasında logo çalışmıyordu | WEB-AUT-007 |
| B-14 Geçmiş son tarih yalnız genel bir hata veriyordu | WEB-JOB-001 |
| B-15 API hata verince “kayıt yok” yazıyordu | WEB-NET-001 |
| B-16 Kalan gün sayısı adayda ve işverende bir gün farklıydı | WEB-JOB-002 |
| B-17 İlan kartı o ilanı değil listeyi açıyordu | WEB-JOB-002 |
| B-18 İngilizcede bazı meslek ve kaynak adları Türkçe kalıyordu | WEB-SCR (en) |
| B-19 Gece 00.00–03.00 arasında hafta başı bir gün yanlış hesaplanabiliyordu | Kod incelemesi; otomatik testi yok |
| B-20 320 px genişlikte ve çok uzun sözcüklerde sayfa yana taşıyordu | WEB-SCR-003, WEB-LNG-010 |
| B-21 Açılan pencerede odak arka plana kaçıyordu | WEB-FRM-034 |
| B-22 Bazı hatalarda geliştirici diliyle mesaj çıkıyordu | WEB-NET-001 |
| B-23 Giriş hataları ekran okuyucuya bildirilmiyordu | WEB-AUT-001 |
| B-24 Yinelenen ve eksik İngilizce karşılıklar | UNT-LNG-001, 002 |
| B-25 Eski kod dosyası istenince HTML dönüyordu (beyaz ekran riski) | Yerel nginx ile elle |
| B-26 Şirketi olmayan işveren boş sayfada ne yapacağını göremiyordu | WEB-SCR-043, 044 |

## Ana zincir

`WEB-JRY-001`, jürinin izleyeceği yolu tarayıcıda baştan sona yapar: şirket, yönetici onayı, ilan, aday kaydı, CV, analiz,
beceri, plan, başvuru, aşama değişikliği ve adayın sonucu görmesi. Bu test başarısızsa yayın yapılmaz.

## Yayından sonra canlıda elle bakılacaklar

1. Giriş, çıkış ve sayfa yenileme.
2. Test hesabıyla bir CV analizi: sonuç gelir, hak bir azalır.
3. Hedefim sayfası 1024 px genişlikte düzgün görünür.
4. Bir işverenden diğerine ekip daveti: davet genel bakışta görünür.
5. Yarım kalmış bir formdan çıkarken uyarı gelir.
