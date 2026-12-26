# Pathora Web

React ve JSX tabanlı web uygulaması. API projesi `../api` klasöründedir.

## Çalıştırma

1. `npm install`
2. Ayrı terminalde `../api` projesini `dotnet run` ile başlatın.
3. `npm run dev`

Tarayıcı adresi `http://localhost:3000`. Geliştirme sunucusu `/api` isteklerini `http://localhost:5088` adresine yönlendirir. Üretim derlemesi: `npm run build`.

## Yayın

Canlı sürüm `deploy/vps` altındaki Docker Compose ile yayımlanır. Web ve API aynı alan adındadır, bu yüzden `VITE_API_URL` boş bırakılır. API başka bir adresteyse tam HTTPS adresini derlemeden önce bu değişkene yazın. Değer web dosyalarına gömülür; gizli anahtar girmeyin.

## Yapı

- `src/App.jsx`: oturuma, role ve adrese göre ekran seçimi.
- `src/features/auth`: giriş, kayıt, oturum yenileme ve şifre işlemleri.
- `src/features/onboarding`: yeni adayın ilk kurulumu.
- `src/features/dashboard`: aday ana sayfası.
- `src/features/profile`: profil, kayıtlar ve beceri kartı.
- `src/features/cv`: CV hazırlama ve değerlendirme.
- `src/features/skills`, `roadmap`, `resources`: beceriler, yol haritası ve eğitim kaynakları.
- `src/features/marketplace`: ilanlar, başvurular, ilana hazırlık ve işveren ekranları.
- `src/features/interview`: mülakat provası.
- `src/features/admin`: yönetici ekranları.
- `src/features/legal`: gizlilik ve hesap silme sayfaları.
- `src/shared/api`: ortak API isteği ve hata okuma.
- `src/shared/ui`: paylaşılan arayüz bileşenleri.
- `src/locales`: İngilizce metinler.

## Üniversite listesi

Eğitim formundaki üniversite ve bölüm seçenekleri `src/features/profile/data/universityPrograms.json` dosyasından gelir. Kaynağı ve kapsamı aynı klasördeki `DATA_SOURCE.md` dosyasında yazar. Listede olmayan okul ve bölümler için "Diğer" seçeneği vardır.
