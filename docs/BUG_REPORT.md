# Hata raporu

29 Aralık 2026 denetimi. Taban sürüm `1a35c34`. Öncelikler: P0 sistem kullanılamaz, P1 ana özellik bozuk, P2 kullanımı
bozan hata, P3 küçük kusur. "Tekrar test", düzeltmeden sonra izole ortamda alınan sonuçtur; düzeltmeler henüz canlıda değildir.

## Düzeltilenler

P0: 0, P1: 8, P2: 13, P3: 5. Toplam 26.

| No | Öncelik | Modül | Hata | Kök neden | Düzeltilen dosyalar | Testi | Tekrar test |
|---|---|---|---|---|---|---|---|
| B-01 | P1 | CV analizi | BÜYÜK HARF başlıklı Türkçe CV 45 ATS puanı kaybediyordu | Başlık karşılaştırması Türkçe büyük harfleri (İ, Ş, Ğ) tanımıyordu | CvScoreEvaluator.cs | API-CV-015 | PASS |
| B-02 | P1 | CV analizi | Gemini hata verince günlük analiz hakkı yine de harcanıyordu | Hak istekten önce ayrılıyor, hatada geri verilmiyordu | CvAnalysisServiceImpl.cs, CvAnalysisRepository.cs, yeni SQL | API-CV-017–020 | PASS |
| B-03 | P1 | Hedefim | 1024 px genişlikte (projeksiyon, küçük dizüstü) sayfa bozuluyordu | İki sütun, yan menüyle birlikte sığmadığı genişlikte açılıyordu | CareerGoalsScreen.jsx | WEB-SCR-023, 024 | PASS |
| B-04 | P1 | Şirketim | 375–390 px telefonda şirket adı 10 px sütuna sıkışıyordu | Başlık satırı kırılmıyordu | CompanyWorkspace.jsx | WEB-SCR-045, 046 | PASS |
| B-05 | P1 | Şirket ekibi | Kendi şirketi olmayan kişi aldığı daveti hiçbir yerde göremiyordu | Davet listesi yalnız şirketi olanlara çiziliyordu | CompanyMembershipPanel.jsx, CompanyWorkspace.jsx, EmployerHomeScreen.jsx | WEB-TEM-001 | PASS |
| B-06 | P1 | Şirket ekibi | Daveti bir kez reddeden kişi yeniden davet edilemiyordu | Reddedilen kayıt benzersizlik kuralına takılıyordu | 20261230 SQL | API-COM-011 | PASS |
| B-07 | P1 | Formlar | Kaydedilmemiş bilgiler menü, Esc veya geri düğmesiyle sormadan siliniyordu | Uygulamada ortak bir kaydedilmemiş değişiklik denetimi yoktu | unsavedChanges.js, Modal.jsx, ValidatedForm.jsx, App.jsx | WEB-FRM-006, 012, 019, 032; WEB-CVB-002; WEB-ADM-002 | PASS |
| B-08 | P1 | Oturum | Bir sekmede çıkış yapılınca diğer sekme eski hesapta kalıyordu | Oturum değişikliği sekmeler arasında dinlenmiyordu | sessionStorage.js, useAuthentication.js | WEB-AUT-009 | PASS |
| B-09 | P2 | Yazı yardımı | Gemini hatasında günlük yazı hakkı harcanıyordu | B-02 ile aynı | WritingAssistantController.cs, yeni SQL | API-WRT-002 | PASS |
| B-10 | P2 | Özel meslek | Üretilemeyen meslek taslağı günlük hakkı harcıyordu | Başarısız istekler de sayılıyordu | CustomCareerServiceImpl.cs, CustomCareerRepository.cs | API-ROL-015 | PASS |
| B-11 | P2 | API | Yanlış türde veri gönderilince 500 dönüyordu | Boş dizi ve JSON türü denetlenmiyordu | InterviewController.cs, LearningContentController.cs, QuizBankValidator.cs | API-FUZ-001, 003; API-ADM-004 | PASS |
| B-12 | P2 | Yol haritası | “Muhasebeci” veya küçük harfle yazılan meslek katalogla eşleşmiyordu | Ad birebir karşılaştırılıyordu | RoadmapServiceImpl.cs | API-ROL-016, 017 | PASS |
| B-13 | P2 | Gezinme | Doğrudan açılan /privacy sayfasında logo çalışmıyordu | Oturumsuz geri dönüş yolu yoktu | App.jsx | WEB-AUT-007 | PASS |
| B-14 | P2 | İlan formu | Geçmiş son tarih yalnız genel bir hata veriyordu | Tarih alanı istemcide denetlenmiyordu | EmployerJobsScreen.jsx | WEB-JOB-001 | PASS |
| B-15 | P2 | Ana sayfa | API hata verince “kayıt yok” yazıyordu | Yükleme hatası boş listeyle aynı işleniyordu | WelcomeDashboard.jsx, InterviewPracticeScreen.jsx | WEB-NET-001 | PASS |
| B-16 | P2 | İlanlar | Kalan gün sayısı adayda ve işverende bir gün farklıydı | Biri saat farkı, diğeri takvim günü sayıyordu | CandidateJobsScreen.jsx, WelcomeDashboard.jsx | WEB-JOB-002 | PASS |
| B-17 | P2 | Ana sayfa | İlan kartı o ilanı değil listeyi açıyordu | Karta ilan kimliği geçirilmiyordu | WelcomeDashboard.jsx | WEB-JOB-002 | PASS |
| B-18 | P2 | Dil | İngilizcede bazı meslek ve kaynak adları Türkçe kalıyordu | Ekranlar ortak çeviri işlevini kullanmıyordu | catalogName.js, en.resources.json ve kullanan ekranlar | WEB-SCR (en) | PASS |
| B-19 | P2 | Yol haritası | Gece 00.00–03.00 arasında hafta başı bir gün yanlış hesaplanabiliyordu | Pazartesi UTC saatine göre bulunuyordu | RoadmapTaskServiceImpl.cs | Kod incelemesi; otomatik testi yok | NOT TESTED |
| B-20 | P2 | Mobil | 320 px genişlikte ve çok uzun sözcüklerde sayfa yana taşıyordu | Metin kırılma kuralı yoktu | CandidateJobsScreen.jsx, index.css | WEB-SCR-003, WEB-LNG-010 | PASS |
| B-21 | P2 | Klavye | Açılan pencerede odak arka plana kaçıyordu | Pencere odağı tutmuyor, kapanınca geri vermiyordu | Modal.jsx | WEB-FRM-034 | PASS |
| B-22 | P3 | Hata mesajları | Bazı hatalarda geliştirici diliyle mesaj çıkıyordu | Ağ ve 5xx hataları kullanıcı diline çevrilmiyordu | request.js | WEB-NET-001 | PASS |
| B-23 | P3 | Formlar | Giriş hataları ekran okuyucuya bildirilmiyordu | Hata alanında role=alert yoktu | FormInput.jsx | WEB-AUT-001 | PASS |
| B-24 | P3 | Dil | Yinelenen ve eksik İngilizce karşılıklar | Çeviri dosyasında denetim yoktu | en.js | UNT-LNG-001, 002 | PASS |
| B-25 | P3 | Yayın | Eski kod dosyası istenince HTML dönüyordu (beyaz ekran riski) | Nginx olmayan dosyaya index.html veriyordu | deploy/vps/nginx.conf | Yerel nginx ile elle | PASS |
| B-26 | P3 | İlanlarım | Şirketi olmayan işveren boş sayfada ne yapacağını göremiyordu | Boş durum için başlık ve düğme yoktu | EmployerJobsScreen.jsx | WEB-SCR-043, 044 | PASS |

B-02, B-06 ve B-09'un tam çalışması için `sql/migrations/20261230_kota_iadesi_ve_yeniden_davet.sql` gerekir. SQL
çalıştırılmadan yeni kod eskisi gibi davranır: hata oluşmaz, yalnız hak iadesi ve yeniden davet olmaz.

## Açık kalanlar

| No | Öncelik | Durum | Etkisi |
|---|---|---|---|
| A-01 | P2 | `mobil_quiz_sonuclari` tablosunun göç dosyası depoda yok | Veritabanı yalnız depodan kurulursa bu tablo eksik kalır |
| A-02 | P2 | Yapay zekâ testi eksik soruyla dönerse kendiliğinden yeniden istenmiyor | Kullanıcı hata görür ve düğmeye yeniden basar |
| A-03 | P3 | Web kodu tek dosyada (970 KB, sıkıştırılmış yaklaşık 270 KB) | 4 Mbit bağlantıda ilk açılış yaklaşık 2,7 saniye |
| A-04 | P3 | "İşletmeci" katalogda yok | Özel meslek akışıyla çalışır, hazır planı yoktur |
| A-05 | P3 | Web sunucusu `X-Frame-Options` gibi güvenlik başlıkları göndermiyor | Bilinen bir açık değil, ek koruma eksikliği |
