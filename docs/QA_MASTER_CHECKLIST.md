# Test envanteri ve sonuçlar

Bu dosyayı `tests/report.mjs` son test sonuçlarından üretir; elle düzenlenmez. Otomatik testler canlıda değil, canlının
izole kopyasında çalışır (bkz. `tests/README.md`). Otomatikleştirilemeyen maddeler `tests/checklist-ek.json` dosyasındadır.

| Durum | Sayı |
|---|---|
| PASS | 370 |
| FAIL | 0 |
| BLOCKED | 7 |
| NOT TESTED | 4 |
| **Toplam** | **381** |

## Otomatik testler

| Test ID | Modül | Kullanıcı rolü | Test senaryosu | Beklenen sonuç | Gerçek sonuç | Durum | Öncelik | Kanıt | Düzeltme | Retest |
|---|---|---|---|---|---|---|---|---|---|---|
| API-AUT-001 | Giriş ve hesap | ziyaretçi | Geçerli bilgilerle kayıt e-posta onayı ister | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-AUT-002 | Giriş ve hesap | ziyaretçi | Onaysız hesap giriş yapamaz, onaydan sonra girer | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-AUT-003 | Giriş ve hesap | ziyaretçi | Kayıt reddedilir: Boş ad | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-004 | Giriş ve hesap | ziyaretçi | Kayıt reddedilir: Yalnız boşluktan oluşan soyad | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-005 | Giriş ve hesap | ziyaretçi | Kayıt reddedilir: Harf içermeyen ad | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-006 | Giriş ve hesap | ziyaretçi | Kayıt reddedilir: 101 karakterlik ad | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-007 | Giriş ve hesap | ziyaretçi | Kayıt reddedilir: Boş telefon | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-008 | Giriş ve hesap | ziyaretçi | Kayıt reddedilir: Sabit hat numarası | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-009 | Giriş ve hesap | ziyaretçi | Kayıt reddedilir: Biçimi bozuk e-posta | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-010 | Giriş ve hesap | ziyaretçi | Kayıt reddedilir: Boş e-posta | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-011 | Giriş ve hesap | ziyaretçi | Kayıt reddedilir: 5 karakterlik şifre | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-012 | Giriş ve hesap | ziyaretçi | Kayıt reddedilir: Yönetici rolüyle kayıt denemesi | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-013 | Giriş ve hesap | ziyaretçi | Kayıt reddedilir: Rol verilmemesi | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-014 | Giriş ve hesap | ziyaretçi | Kayıt reddedilir: Görünmez karakterlerden oluşan ad | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-015 | Giriş ve hesap | ziyaretçi | 100 karakterlik ad, Türkçe harf ve boşluklu telefon kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-016 | Giriş ve hesap | ziyaretçi | Aynı telefonla ikinci kayıt reddedilir (farklı yazımla bile) | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-AUT-017 | Giriş ve hesap | ziyaretçi | Kayıtlı e-posta ile yeniden kayıt ikinci hesap açmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-AUT-018 | Giriş ve hesap | ziyaretçi | Yanlış şifre ve olmayan hesap aynı genel hatayı verir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-AUT-019 | Giriş ve hesap | aday | Çıkıştan sonra eski oturum kullanılamaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-AUT-020 | Giriş ve hesap | aday | Oturum yenilenir, kullanılmış yenileme anahtarı ikinci kez çalışmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-AUT-021 | Giriş ve hesap | ziyaretçi | Boş veya bozuk yenileme anahtarı 4xx döner | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-AUT-022 | Giriş ve hesap | aday | Süresi dolmuş veya kurcalanmış oturum 401 döner | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-AUT-023 | Giriş ve hesap | ziyaretçi | Şifre sıfırlama isteği hesabın var olup olmadığını belli etmez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-AUT-024 | Giriş ve hesap | ziyaretçi | Bağlantıdan gelen oturumla şifre değişir; eskisi geçersiz, aynı ve kısa şifre reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-AUT-025 | Giriş ve hesap | aday | Hesap kapatma: yanlış onay reddedilir, doğru onaydan sonra giriş ve eski oturum kapanır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-AUT-026 | Giriş ve hesap | işveren | Şirket sahibi sahipliği devretmeden hesabını kapatamaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-REC-001 | Profil kayıtları | aday | experiences: ekle, listele, düzenle, sil; silinen geri gelmez; başka aday göremez ve değiştiremez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-REC-002 | Profil kayıtları | aday | educations: ekle, listele, düzenle, sil; silinen geri gelmez; başka aday göremez ve değiştiremez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-REC-003 | Profil kayıtları | aday | certificates: ekle, listele, düzenle, sil; silinen geri gelmez; başka aday göremez ve değiştiremez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-REC-004 | Profil kayıtları | aday | projects: ekle, listele, düzenle, sil; silinen geri gelmez; başka aday göremez ve değiştiremez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-REC-005 | Profil kayıtları | aday | experiences: gelecekte başlayan iş reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-006 | Profil kayıtları | aday | experiences: başlangıçtan önce biten iş reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-007 | Profil kayıtları | aday | experiences: aynı gün başlayıp biten iş kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-008 | Profil kayıtları | aday | experiences: başlangıç tarihi olmayan iş reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-009 | Profil kayıtları | aday | experiences: gelecekte biten iş reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-010 | Profil kayıtları | aday | experiences: devam eden iş kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-011 | Profil kayıtları | aday | experiences: 29 Şubat 2024 kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-012 | Profil kayıtları | aday | experiences: 29 Şubat 2025 (olmayan gün) reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-013 | Profil kayıtları | aday | experiences: 1949 yılı reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-014 | Profil kayıtları | aday | experiences: boş pozisyon reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-015 | Profil kayıtları | aday | experiences: 150 karakter pozisyon kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-016 | Profil kayıtları | aday | experiences: 151 karakter pozisyon reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-017 | Profil kayıtları | aday | experiences: 5001 karakter açıklama reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-018 | Profil kayıtları | aday | experiences: geçersiz çalışma türü reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-019 | Profil kayıtları | aday | educations: gelecekte planlanan mezuniyet kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-020 | Profil kayıtları | aday | educations: 11 yıl sonra mezuniyet reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-021 | Profil kayıtları | aday | educations: başlangıçtan önce mezuniyet reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-022 | Profil kayıtları | aday | educations: gelecekte başlayan eğitim reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-023 | Profil kayıtları | aday | educations: 4,01 / 4 not reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-024 | Profil kayıtları | aday | educations: 4 / 4 not kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-025 | Profil kayıtları | aday | educations: ölçeksiz not reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-026 | Profil kayıtları | aday | educations: eksi not reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-027 | Profil kayıtları | aday | educations: 100 ölçeğinde 87,5 kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-028 | Profil kayıtları | aday | certificates: gelecekte alınmış sertifika reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-029 | Profil kayıtları | aday | certificates: verilmeden önce biten sertifika reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-030 | Profil kayıtları | aday | certificates: veriliş tarihi olmadan bitiş reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-031 | Profil kayıtları | aday | certificates: http bağlantı reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-032 | Profil kayıtları | aday | certificates: süresiz sertifika kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-033 | Profil kayıtları | aday | projects: gelecekte başlayan proje reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-034 | Profil kayıtları | aday | projects: 21 teknoloji reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-035 | Profil kayıtları | aday | projects: 20 teknoloji kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-036 | Profil kayıtları | aday | projects: javascript: bağlantısı reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-037 | Profil kayıtları | aday | projects: tekrarlı teknoloji tekilleşir kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-REC-038 | Profil kayıtları | aday | projects: boş ad reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-PRF-001 | Profil | aday | Kişisel bilgiler kaydedilir ve yeniden okunur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-PRF-002 | Profil | aday | Başkasının telefonu profile yazılamaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-PRF-003 | Profil | aday | Boş ad, uzun konum ve bozuk telefon reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-PRF-004 | Profil | aday | Kariyer profili bütün alanlarıyla saklanır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-PRF-005 | Profil | aday | Kariyer profili reddeder: LinkedIn alanına başka site | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-PRF-006 | Profil | aday | Kariyer profili reddeder: linkedin.com taklidi alan adı | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-PRF-007 | Profil | aday | Kariyer profili reddeder: GitHub alanına LinkedIn | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-PRF-008 | Profil | aday | Kariyer profili reddeder: 11 konum | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-PRF-009 | Profil | aday | Kariyer profili reddeder: geçersiz çalışma modeli | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-PRF-010 | Profil | aday | Kariyer profili reddeder: 2001 karakter özet | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-PRF-011 | Profil | aday | Kariyer profili reddeder: geçersiz seviye | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-PRF-012 | Profil | aday | İlk kurulum tamamlandı bilgisi kalıcıdır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-PRF-013 | Profil | aday | Profil fotoğrafı: yükle, indir, sil; metin dosyası ve 3 MB üstü reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-REC-101 | Profil kayıtları | aday | Sertifika belgesi: PDF ve görsel yüklenir, indirilen dosya aynıdır, başkası indiremez, silinir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-001 | CV dosyası ve analiz | aday | CV yükleme, listeleme, birincil seçme, indirme, silme ve başka adaydan yalıtım | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-002 | CV dosyası ve analiz | aday | CV yükleme denetimi: Türkçe CV kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-003 | CV dosyası ve analiz | aday | CV yükleme denetimi: İngilizce CV kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-004 | CV dosyası ve analiz | aday | CV yükleme denetimi: BÜYÜK HARF başlıklı Türkçe CV kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-005 | CV dosyası ve analiz | aday | CV yükleme denetimi: deneyimsiz öğrenci CV’si kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-006 | CV dosyası ve analiz | aday | CV yükleme denetimi: üç sayfalı CV kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-007 | CV dosyası ve analiz | aday | CV yükleme denetimi: ders notu reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-008 | CV dosyası ve analiz | aday | CV yükleme denetimi: sınav kâğıdı reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-009 | CV dosyası ve analiz | aday | CV yükleme denetimi: fatura reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-010 | CV dosyası ve analiz | aday | CV yükleme denetimi: sertifika belgesi reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-011 | CV dosyası ve analiz | aday | CV yükleme denetimi: bozuk PDF reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-012 | CV dosyası ve analiz | aday | CV yükleme denetimi: metin dosyası (.pdf adıyla) reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-013 | CV dosyası ve analiz | aday | PDF dışı uzantı, boş dosya ve 10 MB üstü reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-CV-014 | CV dosyası ve analiz | aday | Analiz onaysız başlamaz; onayla puanlar gelir, hak azalır, sonuç saklanır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-015 | CV dosyası ve analiz | aday | BÜYÜK HARF başlıklı Türkçe CV, başlık puanlarını kaybetmez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | B-01: CvScoreEvaluator.cs | PASS |
| API-CV-016 | CV dosyası ve analiz | aday | Üçüncü analiz günlük sınıra takılır ve anlaşılır hata verir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-017 | CV dosyası ve analiz | aday | Model belgeye "CV değil" derse puan verilmez ve hak harcanmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | B-02: CvAnalysisServiceImpl.cs, CvAnalysisRepository.cs, 20261230 SQL | PASS |
| API-CV-018 | CV dosyası ve analiz | aday | Gemini down iken analiz 5xx hata verir, çökmez ve hak harcanmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | B-02: CvAnalysisServiceImpl.cs, CvAnalysisRepository.cs, 20261230 SQL | PASS |
| API-CV-019 | CV dosyası ve analiz | aday | Gemini broken iken analiz 5xx hata verir, çökmez ve hak harcanmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | B-02: CvAnalysisServiceImpl.cs, CvAnalysisRepository.cs, 20261230 SQL | PASS |
| API-CV-020 | CV dosyası ve analiz | aday | Gemini empty iken analiz 5xx hata verir, çökmez ve hak harcanmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | B-02: CvAnalysisServiceImpl.cs, CvAnalysisRepository.cs, 20261230 SQL | PASS |
| API-CV-021 | CV dosyası ve analiz | aday | Türkçe analiz İngilizce istenince çevrilir, asıl metin bozulmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-CV-022 | CV dosyası ve analiz | aday | Başka adayın CV’si analiz edilemez ve sonucu okunamaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CV-023 | CV dosyası ve analiz | aday | Boş (metinsiz) PDF’e CV puanı verilmez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-CVB-001 | CV hazırlama | aday | CV taslağı: oluştur, düzenle, listele, sil, başkasına kapalı | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-CVB-002 | CV hazırlama | aday | CV taslağı reddeder: boş ad | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-CVB-003 | CV hazırlama | aday | CV taslağı reddeder: bilinmeyen şablon | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-CVB-004 | CV hazırlama | aday | CV taslağı reddeder: gelecekte başlayan deneyim | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-CVB-005 | CV hazırlama | aday | CV taslağı reddeder: ters tarih | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-CVB-006 | CV hazırlama | aday | CV taslağı kabul eder: yalnız yıl 2024 - 2024 | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-CVB-007 | CV hazırlama | aday | CV taslağı reddeder: yanlış alan adlı LinkedIn | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-CVB-008 | CV hazırlama | aday | CV taslağı reddeder: 150 bin karakterden büyük içerik | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-CVB-009 | CV hazırlama | aday | CV taslağı reddeder: içerik dizi | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-CVB-010 | CV hazırlama | aday | CV taslağı kabul eder: gelecek mezuniyet | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-CVB-011 | CV hazırlama | aday | Aynı kaydın çift tıklamayla iki kez gönderilmesi sistemi bozmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-SKL-001 | Beceriler | aday | Katalog 318 beceri ve 90 mesleği döner, adlar iki dilde doludur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-SKL-002 | Beceriler | aday | Testi olmayan beceri eklenir, tekrar eklemek ikilemez, kaldırılınca geri gelmez, yeniden eklenebilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-SKL-003 | Beceriler | aday | Hızlı çift tıklamada beceri iki kez eklenmez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-SKL-004 | Beceriler | aday | Testi olan beceri testi geçmeden eklenmez; 5/8 yetmez, 6/8 yeter | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-SKL-005 | Beceriler | aday | İngilizce ad veya boşluk farkı test şartını atlatmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-SKL-006 | Beceriler | aday | Özel beceri eklenir; boş, tek harf ve çok uzun ad reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-SKL-007 | Beceriler | aday | CV önerisi gizlenir ve gizli kalır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-QUZ-001 | Ders ve test | ziyaretçi | Test bankası cevap anahtarını ve açıklamayı sızdırmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-QUZ-002 | Ders ve test | yönetici | Bütün hazır testler geçerli: tekil kodlar, 4 seçenek, iki dilde metin, cevap 0-3 | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-QUZ-003 | Ders ve test | aday | Hatalı sınav isteği reddedilir: eksik, tekrarlı, uydurma soru ve aralık dışı seçenek | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-QUZ-004 | Ders ve test | aday | Test sonucu geçmişe yazılır, başka adayda görünmez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-QUZ-005 | Ders ve test | aday | Yapay zekâ testi üretilir, ikinci istekte yeniden üretilmez, onaysız test beceri şartı olmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-QUZ-006 | Ders ve test | aday | Gemini kapalıyken test üretimi anlaşılır hata verir, sonra yeniden denenebilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-001 | Meslek ilişkileri | aday | Full-Stack Geliştirici: beceriler, kaynaklar ve hazır plan mesleğe uygundur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-002 | Meslek ilişkileri | aday | Maden Mühendisi: beceriler, kaynaklar ve hazır plan mesleğe uygundur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-003 | Meslek ilişkileri | aday | Avukat Asistanı: beceriler, kaynaklar ve hazır plan mesleğe uygundur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-004 | Meslek ilişkileri | aday | Yönetim Danışmanı: beceriler, kaynaklar ve hazır plan mesleğe uygundur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-005 | Meslek ilişkileri | aday | Muhasebe Uzmanı: beceriler, kaynaklar ve hazır plan mesleğe uygundur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-006 | Meslek ilişkileri | aday | İnsan Kaynakları Uzmanı: beceriler, kaynaklar ve hazır plan mesleğe uygundur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-007 | Meslek ilişkileri | aday | Grafik Tasarımcı: beceriler, kaynaklar ve hazır plan mesleğe uygundur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-008 | Meslek ilişkileri | aday | Pazarlama Uzmanı: beceriler, kaynaklar ve hazır plan mesleğe uygundur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-009 | Meslek ilişkileri | aday | Veri Analisti: beceriler, kaynaklar ve hazır plan mesleğe uygundur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-010 | Meslek ilişkileri | aday | 90 mesleğin tamamında hazır plan vardır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-011 | Meslek ilişkileri | aday | Hedef mesleği değiştirmek becerileri ve test geçmişini silmez, yol haritası yeni mesleğe geçer | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-016 | Meslek ilişkileri | aday | "Muhasebeci" yazılınca Muhasebe Uzmanı yol haritası açılır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | B-12: RoadmapServiceImpl.cs | PASS |
| API-ROL-017 | Meslek ilişkileri | aday | "insan kaynakları uzmanı" yazılınca İnsan Kaynakları Uzmanı yol haritası açılır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | B-12: RoadmapServiceImpl.cs | PASS |
| API-ROL-018 | Meslek ilişkileri | aday | "FULL STACK DEVELOPER" yazılınca Full-Stack Geliştirici yol haritası açılır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-ROL-019 | Meslek ilişkileri | aday | "IK uzmanı" yazılınca İnsan Kaynakları Uzmanı yol haritası açılır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-ROL-020 | Meslek ilişkileri | aday | "maden muhendisi" yazılınca Maden Mühendisi yol haritası açılır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-ROL-012 | Meslek ilişkileri | aday | Hedef meslek İngilizce yazılsa da katalogdaki mesleğe bağlanır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-013 | Meslek ilişkileri | aday | Katalogda olmayan meslek: öneri, onay, beceri, plan ve görev zinciri | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ROL-014 | Meslek ilişkileri | aday | Özel meslek adı: boş, 2 harf ve 101 karakter reddedilir; günde ikiden fazla üretilmez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-ROL-015 | Meslek ilişkileri | aday | Özel meslek üretimi Gemini hatasında günlük hakkı tüketmez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | B-10: CustomCareerServiceImpl.cs, CustomCareerRepository.cs | PASS |
| API-RDM-001 | Yol haritası | aday | Yapay zekâ planı: haftalara dağılır, görev tamamlanır ve geri alınır, silinir, başkası dokunamaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-RDM-002 | Yol haritası | aday | Önceki hafta bitmeden sonraki hafta görevi tamamlanamaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-RDM-003 | Yol haritası | aday | Testi olan beceride hafta kilidi haftalık testle açılır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-RDM-004 | Yol haritası | aday | Geçersiz süreler reddedilir; Gemini hatasında eski plan silinmez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-RDM-005 | Yol haritası | aday | Plan İngilizce istenince çevrilir, Türkçeye dönünce asıl metin gelir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-RDM-006 | Yol haritası | aday | Olmayan meslek kimliği 500 vermez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-COM-001 | Şirket | işveren | Şirket oluşturulur, onay bekler, düzenlenir ve listelenir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-COM-002 | Şirket | işveren | Şirket reddedilir: boş ad | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-COM-003 | Şirket | işveren | Şirket reddedilir: 1 karakter ad | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-COM-004 | Şirket | işveren | Şirket reddedilir: 161 karakter ad | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-COM-005 | Şirket | işveren | Şirket reddedilir: 2001 karakter açıklama | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-COM-006 | Şirket | işveren | Şirket reddedilir: http site | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-COM-007 | Şirket | işveren | Şirket reddedilir: noktasız site | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-COM-008 | Şirket | işveren | Onaysız şirket taslak açar ama ilan yayımlayamaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-COM-009 | Şirket | yönetici | Ret ve yeniden inceleme: bilgi düzeltilince şirket kuyruğa döner, sonra onaylanır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-COM-010 | Şirket | işveren | İşveren kendi şirketini onaylayamaz, başkasının şirketini göremez ve değiştiremez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-COM-011 | Şirket | işveren | Ekip: davet, ret, kabul, ilanlara erişim, çıkarma ve sahiplik devri | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | B-06: 20261230 SQL | PASS |
| API-JOB-001 | İlan | işveren | İlan reddedilir: 4 karakter başlık | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-JOB-002 | İlan | işveren | İlan reddedilir: 49 karakter açıklama | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-JOB-003 | İlan | işveren | İlan reddedilir: anlamsız açıklama | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-JOB-004 | İlan | işveren | İlan reddedilir: geçmiş son tarih | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-JOB-005 | İlan | işveren | İlan reddedilir: geçersiz çalışma modeli | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-JOB-006 | İlan | işveren | İlan reddedilir: 10001 karakter açıklama | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-JOB-007 | İlan | işveren | İlan kabul edilir: son tarihsiz ilan | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-JOB-008 | İlan | işveren | İlan kabul edilir: emoji ve Türkçe karakterli başlık | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-JOB-009 | İlan | işveren | Taslak adaya görünmez; yayımlanınca görünür; kapatılınca başvuru kapanır; arşivlenince kalkar | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-JOB-010 | İlan | işveren | Başka şirketin ilanı düzenlenemez, başvuruları okunamaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-JOB-011 | İlan | aday | Süresi dolan ilan listede yoktur ve başvuru almaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-APP-001 | Başvuru | aday+işveren | Jüri zinciri: başvuru → işveren görür, CV indirir, aşama değiştirir → aday yeni durumu görür | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-APP-002 | Başvuru | aday | Aynı ilana ikinci başvuru yapılamaz; çift tıklamada tek kayıt oluşur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-APP-003 | Başvuru | aday | Geri çekilen başvuru işverende geri çekildi görünür, yeniden başvurulabilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-APP-004 | Başvuru | aday | Başka adayın CV’siyle başvurulamaz; başka adayın başvurusu geri çekilemez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-APP-005 | Başvuru | işveren | Başka işveren başvuruyu, CV’yi ve aşamayı göremez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-APP-006 | Başvuru | aday | Ön yazı: 3001 karakter ve anlamsız metin reddedilir, boş kabul edilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-APP-007 | Başvuru | işveren | Eşleşme ölçütü: taslak, kaydet, değerlendir; ağırlık 100 değilse reddedilir; puan ölçütle tutarlıdır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-APP-008 | Başvuru | işveren | Eşleşme değerlendirmesi Gemini hatasında 502 verir ve sahte puan yazmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-APP-009 | Başvuru | aday | CV’si silinen başvuruda işveren CV’yi görmeye devam eder veya anlaşılır hata alır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-MAT-001 | İlan uyumu | aday | İlan uyumu: adayın becerisi eşleşen, ilandaki diğer beceriler eksik listesinde | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-MAT-002 | İlan uyumu | aday | Yurt dışı ilanları listelenir, aranır, ayrıntısı açılır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-PRE-001 | İlana hazırlık | aday | İlana hazırlık adımları saklanır, başkasına görünmez, elle "başvuruldu" yazılamaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-INT-001 | Mülakat provası | aday | Mülakat: 5 soru, 5 yanıta 5 geri bildirim, iki dilde | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-INT-002 | Mülakat provası | aday | Kısa ilan, anlamsız yanıt, 4 yanıt ve bilinmeyen dil reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-INT-003 | Mülakat provası | aday | Mülakat günlük sınırı 10; 11. istek 429 döner | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-INT-004 | Mülakat provası | aday | Gemini down iken mülakat ve yazı yardımı anlaşılır hata verir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-INT-005 | Mülakat provası | aday | Gemini broken iken mülakat ve yazı yardımı anlaşılır hata verir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-INT-006 | Mülakat provası | aday | Gemini empty iken mülakat ve yazı yardımı anlaşılır hata verir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-WRT-001 | Yazı yardımı | aday | Ön yazı ve cümle iyileştirme istenen dilde döner; sınırlar korunur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-WRT-002 | Yazı yardımı | aday | Yazı yardımı hatada günlük hakkı harcamaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | B-09: WritingAssistantController.cs, 20261230 SQL | PASS |
| API-FBK-001 | Öneri geri bildirimi | aday | Öneri geri bildirimi kaydedilir, değiştirilir; geçersiz tür reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-ADM-001 | Yönetici | yönetici | Eklenen kaynak adayın beceri sayfasında görünür, pasif yapılınca kalkar | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ADM-002 | Yönetici | yönetici | Kaynak doğrulaması: http, boş başlık, bilinmeyen tür, olmayan beceri reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-ADM-003 | Yönetici | yönetici | Yayımlanan ders adayda görünür ve beceri şartı olur; yayından kalkınca şart kalkar | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-ADM-004 | Yönetici | yönetici | Ders kaydı reddeder: katalog dışı beceri, 4 soru, eksik İngilizce, ikinci ders, hatalı kod | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | B-11: LearningContentController.cs, QuizBankValidator.cs | PASS |
| API-SEC-001 | Yetki ve veri yalıtımı | ziyaretçi | Açık uçlar dışında hiçbir uç oturumsuz çalışmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-SEC-002 | Yetki ve veri yalıtımı | isveren | Adaya özel bütün uçlar isveren hesabına kapalıdır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-SEC-003 | Yetki ve veri yalıtımı | yonetici | Adaya özel bütün uçlar yonetici hesabına kapalıdır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-SEC-004 | Yetki ve veri yalıtımı | aday | İşveren ve yönetici uçları adaya kapalıdır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-SEC-005 | Yetki ve veri yalıtımı | işveren | Yönetici uçları işverene kapalıdır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-SEC-006 | Yetki ve veri yalıtımı | aday | Veritabanı kuralları: aday doğrudan veritabanı servisinden başkasının verisini okuyamaz, rolünü yükseltemez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-SEC-007 | Yetki ve veri yalıtımı | aday | Yanıtlarda yığın izi, sunucu yolu veya gizli anahtar yoktur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-FUZ-001 | Beklenmedik veri | aday | Beklenmedik gövdeler hiçbir uçta 500 üretmez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | B-11: InterviewController.cs, LearningContentController.cs | PASS |
| API-FUZ-002 | Beklenmedik veri | isveren | Beklenmedik gövdeler hiçbir uçta 500 üretmez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-FUZ-003 | Beklenmedik veri | yonetici | Beklenmedik gövdeler hiçbir uçta 500 üretmez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | B-11: LearningContentController.cs, QuizBankValidator.cs | PASS |
| API-FUZ-004 | Beklenmedik veri | aday | Bozuk sorgu parametreleri 500 üretmez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run api` | — | — |
| API-DWN-001 | Servis kesintisi | aday | Veritabanı veya giriş servisi kesilince API 5xx ve açıklama döner, sonra kendiliğinden düzelir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| API-DWN-002 | Servis kesintisi | aday | Depolama servisi kesilince CV yükleme hata verir ve yarım kayıt bırakmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run api` | — | — |
| UNT-LNG-001 | Dil | web | Koddaki her Türkçe çeviri anahtarının İngilizce karşılığı vardır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run unit` | B-24: en.js | PASS |
| UNT-LNG-002 | Dil | API | Her API hata kodunun İngilizce mesajı vardır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run unit` | — | — |
| UNT-DB-001 | Veritabanı | veritabanı | Her göç dosyası test kurulum sırasında yer alır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run unit` | — | — |
| UNT-SEC-001 | Yetki ve veri yalıtımı | web | Web koduna ve depoya gizli anahtar girmemiştir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P0 | `npm run unit` | — | — |
| UNT-DAT-001 | Tarih kuralları | web | Gelecekte başlayan, bitişi gelecekte olan ve ters tarihler bulunur; sınır günleri geçerlidir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run unit` | — | — |
| UNT-DAT-002 | Tarih kuralları | web | Yalnız ay seçilirse yıl istenir; yalnız yıl kabul edilir; aynı yıl içinde aysız bitiş geçerlidir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run unit` | — | — |
| UNT-DAT-003 | Tarih kuralları | web | Planlanan mezuniyet 10 yıla kadar kabul edilir; sınır bugüne göre hesaplanır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run unit` | — | — |
| UNT-URL-001 | Bağlantı kuralları | web | LinkedIn/GitHub alanı yalnız o sitedeki bir sayfayı kabul eder | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `npm run unit` | — | — |
| UNT-URL-002 | Bağlantı kuralları | web | Bağlantı ve e-posta biçimi | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `npm run unit` | — | — |
| WEB-SCR-001 | Ekran taraması | aday | /dashboard (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-002 | Ekran taraması | aday | /dashboard (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-003 | Ekran taraması | aday | /candidate-jobs (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | B-20: CandidateJobsScreen.jsx | PASS |
| WEB-SCR-004 | Ekran taraması | aday | /candidate-jobs (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-005 | Ekran taraması | aday | /interview-practice (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-006 | Ekran taraması | aday | /interview-practice (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-007 | Ekran taraması | aday | /roadmap (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-008 | Ekran taraması | aday | /roadmap (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-009 | Ekran taraması | aday | /skill-map (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-010 | Ekran taraması | aday | /skill-map (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-011 | Ekran taraması | aday | /learning-resources (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-012 | Ekran taraması | aday | /learning-resources (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | B-18: catalogName.js, en.resources.json | PASS |
| WEB-SCR-013 | Ekran taraması | aday | /cv-builder (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-014 | Ekran taraması | aday | /cv-builder (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-015 | Ekran taraması | aday | /cv-analysis (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-016 | Ekran taraması | aday | /cv-analysis (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-017 | Ekran taraması | aday | /records-cv (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-018 | Ekran taraması | aday | /records-cv (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-019 | Ekran taraması | aday | /profile-overview (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-020 | Ekran taraması | aday | /profile-overview (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-021 | Ekran taraması | aday | /profile-edit (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-022 | Ekran taraması | aday | /profile-edit (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-023 | Ekran taraması | aday | /career-goals (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | B-03: CareerGoalsScreen.jsx | PASS |
| WEB-SCR-024 | Ekran taraması | aday | /career-goals (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | B-03: CareerGoalsScreen.jsx | PASS |
| WEB-SCR-025 | Ekran taraması | aday | /skill-card (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-026 | Ekran taraması | aday | /skill-card (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-027 | Ekran taraması | aday | /records-experiences (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-028 | Ekran taraması | aday | /records-experiences (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-029 | Ekran taraması | aday | /records-educations (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-030 | Ekran taraması | aday | /records-educations (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-031 | Ekran taraması | aday | /records-projects (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-032 | Ekran taraması | aday | /records-projects (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-033 | Ekran taraması | aday | /records-certificates (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-034 | Ekran taraması | aday | /records-certificates (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-035 | Ekran taraması | aday | /privacy (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-036 | Ekran taraması | aday | /privacy (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-037 | Ekran taraması | aday | /account-deletion (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-038 | Ekran taraması | aday | /account-deletion (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-039 | Ekran taraması | isveren | /employer-home (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-040 | Ekran taraması | isveren | /employer-home (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-041 | Ekran taraması | isveren | /employer-candidates (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-042 | Ekran taraması | isveren | /employer-candidates (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-043 | Ekran taraması | isveren | /employer-jobs (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-044 | Ekran taraması | isveren | /employer-jobs (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-045 | Ekran taraması | isveren | /company (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | B-04: CompanyWorkspace.jsx | PASS |
| WEB-SCR-046 | Ekran taraması | isveren | /company (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | B-04: CompanyWorkspace.jsx | PASS |
| WEB-SCR-047 | Ekran taraması | isveren | /privacy (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-048 | Ekran taraması | isveren | /privacy (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-049 | Ekran taraması | isveren | /account-deletion (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-050 | Ekran taraması | isveren | /account-deletion (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-051 | Ekran taraması | yonetici | /admin-home (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-052 | Ekran taraması | yonetici | /admin-home (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-053 | Ekran taraması | yonetici | /company-review (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-054 | Ekran taraması | yonetici | /company-review (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-055 | Ekran taraması | yonetici | /quiz-management (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-056 | Ekran taraması | yonetici | /quiz-management (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-057 | Ekran taraması | yonetici | /resource-management (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-058 | Ekran taraması | yonetici | /resource-management (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-059 | Ekran taraması | yonetici | /privacy (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-060 | Ekran taraması | yonetici | /privacy (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-061 | Ekran taraması | yonetici | /account-deletion (tr) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-SCR-062 | Ekran taraması | yonetici | /account-deletion (en) hatasız açılır, 8 genişlikte taşmaz, tek dildedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/01-tarama.spec.mjs` | — | — |
| WEB-AUT-008 | Giriş ve hesap | aday | Süresi dolan oturum sessizce yenilenir; yenilenemezse giriş ekranı açılır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-AUT-009 | Giriş ve hesap | aday | İki sekme: birinde çıkış yapılınca diğeri giriş ekranına döner; başka hesaba geçilince ekran o hesaba geçer | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | B-08: sessionStorage.js, useAuthentication.js | PASS |
| WEB-AUT-010 | Giriş ve hesap | aday | Hesap kapatma penceresi: onay metni olmadan kapanmaz, vazgeçilir, sonra kapanır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-001 | Formlar | aday | records-experiences: boş form gönderilmez; her zorunlu alanın altında hata, ilk alana odak | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-002 | Formlar | aday | records-experiences: gelecek ve ters tarih alanın altında reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-003 | Formlar | aday | records-experiences: kaydedilir, yenilemede durur, düzenlenir, silmekten vazgeçilir, silinir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-004 | Formlar | aday | records-experiences: hızlı çift tıklama tek kayıt oluşturur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-005 | Formlar | aday | records-experiences: bağlantı kesilince yazılanlar kalır, bağlantı gelince aynı form kaydedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-006 | Formlar | aday | records-experiences: yazılmış form Esc ile sormadan kapanmaz; boş form kapanır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/02-giris-ve-formlar.spec.mjs` | B-07: Modal.jsx, ValidatedForm.jsx, unsavedChanges.js | PASS |
| WEB-FRM-007 | Formlar | aday | records-certificates: boş form gönderilmez; her zorunlu alanın altında hata, ilk alana odak | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-008 | Formlar | aday | records-certificates: gelecek ve ters tarih alanın altında reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-009 | Formlar | aday | records-certificates: kaydedilir, yenilemede durur, düzenlenir, silmekten vazgeçilir, silinir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-010 | Formlar | aday | records-certificates: hızlı çift tıklama tek kayıt oluşturur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-011 | Formlar | aday | records-certificates: bağlantı kesilince yazılanlar kalır, bağlantı gelince aynı form kaydedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-012 | Formlar | aday | records-certificates: yazılmış form Esc ile sormadan kapanmaz; boş form kapanır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/02-giris-ve-formlar.spec.mjs` | B-07: Modal.jsx, ValidatedForm.jsx, unsavedChanges.js | PASS |
| WEB-FRM-013 | Formlar | aday | records-certificates: bozuk ve http bağlantı alanın altında reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-014 | Formlar | aday | records-projects: boş form gönderilmez; her zorunlu alanın altında hata, ilk alana odak | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-015 | Formlar | aday | records-projects: gelecek ve ters tarih alanın altında reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-016 | Formlar | aday | records-projects: kaydedilir, yenilemede durur, düzenlenir, silmekten vazgeçilir, silinir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-017 | Formlar | aday | records-projects: hızlı çift tıklama tek kayıt oluşturur | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-018 | Formlar | aday | records-projects: bağlantı kesilince yazılanlar kalır, bağlantı gelince aynı form kaydedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-019 | Formlar | aday | records-projects: yazılmış form Esc ile sormadan kapanmaz; boş form kapanır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/02-giris-ve-formlar.spec.mjs` | B-07: Modal.jsx, ValidatedForm.jsx, unsavedChanges.js | PASS |
| WEB-FRM-020 | Formlar | aday | records-projects: bozuk ve http bağlantı alanın altında reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-030 | Formlar | aday | Eğitim: kurum ve bölüm seçimi, gelecekte mezuniyet, ölçekten büyük not | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-031 | Formlar | aday | Profil: LinkedIn ve GitHub alanları yalnız kendi sitelerini kabul eder; doğru veri kalıcıdır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-032 | Formlar | aday | Kaydedilmemiş profil: menüden çıkarken ve tarayıcı geri düğmesinde uyarı çıkar | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | B-07: App.jsx, unsavedChanges.js | PASS |
| WEB-FRM-033 | Formlar | aday | Hedefler kaydedilir; kaydettikten sonra çıkarken uyarı çıkmaz; yol haritası yeni mesleğe geçer | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-FRM-034 | Formlar | aday | Klavye: pencere açılınca odak içeride kalır, kapanınca açan düğmeye döner | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/02-giris-ve-formlar.spec.mjs` | B-21: Modal.jsx | PASS |
| WEB-NAV-aday | Gezinme | aday | Doğrudan adres, bilinmeyen adres, başka rolün adresi, geri ve ileri | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-LNG-aday | Dil | aday | Bütün ekranlarda TR → EN → TR geçişi: beyaz ekran ve yönlendirme yok, metin aynı döner | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-NAV-isveren | Gezinme | isveren | Doğrudan adres, bilinmeyen adres, başka rolün adresi, geri ve ileri | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-LNG-isveren | Dil | isveren | Bütün ekranlarda TR → EN → TR geçişi: beyaz ekran ve yönlendirme yok, metin aynı döner | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-NAV-yonetici | Gezinme | yonetici | Doğrudan adres, bilinmeyen adres, başka rolün adresi, geri ve ileri | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-LNG-yonetici | Dil | yonetici | Bütün ekranlarda TR → EN → TR geçişi: beyaz ekran ve yönlendirme yok, metin aynı döner | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-AUT-001 | Giriş ve hesap | ziyaretçi | Boş giriş: iki alanın altında hata, ilk alana odak | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-AUT-002 | Giriş ve hesap | ziyaretçi | Kayıt formu boşken her zorunlu alan uyarı verir; dil değişince form dolu kalır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-AUT-003 | Giriş ve hesap | aday | Kayıt → e-posta onayı → giriş → ilk ekran → çıkış | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-AUT-004 | Giriş ve hesap | isveren | Kayıt → e-posta onayı → giriş → ilk ekran → çıkış | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-AUT-005 | Giriş ve hesap | ziyaretçi | Şifremi unuttum: hatalı e-posta uyarısı, sonra bilgi mesajı | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-AUT-006 | Giriş ve hesap | aday | E-postadaki bağlantıyla yeni şifre belirlenir ve onunla girilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/02-giris-ve-formlar.spec.mjs` | — | — |
| WEB-AUT-007 | Giriş ve hesap | ziyaretçi | Gizlilik ve hesap silme sayfaları oturumsuz açılır, girişe dönülür | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/02-giris-ve-formlar.spec.mjs` | B-13: App.jsx | PASS |
| WEB-JRY-001 | Jüri provası | aday+işveren+yönetici | Jüri provası: sıfırdan şirket, onay, ilan, aday profili, CV, beceri, plan, başvuru, aşama, sonuç | Senaryoda yazılan davranış | Beklenen gibi | PASS | P0 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-CV-001 | CV dosyası ve analiz | aday | CV olmayan belge ve PDF dışı dosya arayüzde anlaşılır mesajla reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-CV-002 | CV dosyası ve analiz | aday | Analiz: kalan hak azalır, hak bitince düğme durumu ve mesajı doğrudur, sonuç yenilemede kalır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-CV-003 | CV dosyası ve analiz | aday | Gemini yanıt vermezse hata görünür, ekran takılmaz, hak durur, yeniden denenince çalışır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-CVB-001 | CV hazırlama | aday | CV hazırlama: altı adım, kaydetme, yenileme, tarihlerin önizlemede doğru görünmesi, PDF | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-CVB-002 | CV hazırlama | aday | CV hazırlama: kaydetmeden çıkarken uyarı, kaydettikten sonra uyarı yok | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | B-07: App.jsx, CvBuilderScreen.jsx | PASS |
| WEB-CVB-003 | CV hazırlama | aday | Fotoğraflı CV: fotoğraf önizlemede ve kayıtta kalır, PDF tek sayfadır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-JOB-002 | İlan | aday+işveren | Kalan gün sayısı iki tarafta aynıdır; ana sayfadaki kart o ilanı açar | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/03-akislar.spec.mjs` | B-16, B-17: CandidateJobsScreen.jsx, WelcomeDashboard.jsx | PASS |
| WEB-SKL-001 | Beceriler | aday | "Bende var": ekranda anında değişir (≤300 ms), testi olan beceride test açılır, yenilemede kalır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-RDM-001 | Yol haritası | aday | Görev tamamlanır, yenilemede kalır; Gemini hatasında plan durur ve mesaj çıkar | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-QUZ-001 | Ders ve test | aday | Beceri sayfası: test çözülür, sonuç ve doğru yanıt bilgisi görünür | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-INT-001 | Mülakat provası | aday | Mülakat provası: soru, kısa yanıt uyarısı, beş yanıt, geri bildirim | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-APP-001 | Başvuru | aday | Başvuru çift tıklamada bir kez gider; geri çekilir; aynı ilana ikinci başvuru engellenir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-JOB-001 | İlan | işveren | İlan formu: boş, geçmiş tarih ve kısa açıklama alan altında uyarır; taslak kaydedilir ve düzenlenir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | B-14: EmployerJobsScreen.jsx | PASS |
| WEB-ADM-001 | Yönetici | yönetici | Kaynak ekleme: hatalı form uyarır, kaydedilen kaynak aranınca bulunur, aday sayfasında görünür | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-NET-001 | Bağlantı | aday | API 5xx verirken her aday ekranı mesaj gösterir, sonsuz yüklenmez, beyaz kalmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/03-akislar.spec.mjs` | B-15: WelcomeDashboard.jsx, InterviewPracticeScreen.jsx | PASS |
| WEB-NET-002 | Bağlantı | aday | Yavaş bağlantıda ekranlar yükleniyor bilgisini gösterir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-NET-003 | Bağlantı | aday | Hiçbir ekran aynı isteği gereksiz yere ikiden fazla göndermez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/03-akislar.spec.mjs` | — | — |
| WEB-TEM-001 | Şirket ekibi | işveren | Ekip daveti: hatalı e-posta, kayıtsız kişi, davet, ret, yeniden davet, kabul | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/04-ekip-ve-yonetim.spec.mjs` | B-05: CompanyMembershipPanel.jsx, EmployerHomeScreen.jsx | PASS |
| WEB-ADM-002 | Yönetici | yönetici | Ders düzenleme: eksik ders yayınlanamaz; düzenlenen ders saklanır; kaydetmeden menüden çıkınca uyarır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/04-ekip-ve-yonetim.spec.mjs` | B-07: App.jsx, QuizManagementScreen.jsx | PASS |
| WEB-ADM-003 | Yönetici | yönetici | Şirket reddedilince işveren ret bilgisini görür, düzeltince şirket yeniden kuyruğa girer | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/04-ekip-ve-yonetim.spec.mjs` | — | — |
| WEB-PRF-001 | Profil | aday | Profil fotoğrafı yüklenir, yenilemede kalır; fotoğraf olmayan dosya reddedilir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/04-ekip-ve-yonetim.spec.mjs` | — | — |
| WEB-LNG-010 | Dil | aday | Uzun ad ve başlıklar telefon genişliğinde taşmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/04-ekip-ve-yonetim.spec.mjs` | B-20: index.css | PASS |
| WEB-NAV-001 | Gezinme | aday | Telefon menüsündeki her bölüm ve sekme kendi sayfasını açar; geri düğmesi ve yenileme doğru sayfada kalır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/05-gezinme.spec.mjs` | — | — |
| WEB-NAV-002 | Gezinme | isveren | Telefon menüsündeki her bölüm ve sekme kendi sayfasını açar; geri düğmesi ve yenileme doğru sayfada kalır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/05-gezinme.spec.mjs` | — | — |
| WEB-NAV-003 | Gezinme | yonetici | Telefon menüsündeki her bölüm ve sekme kendi sayfasını açar; geri düğmesi ve yenileme doğru sayfada kalır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/05-gezinme.spec.mjs` | — | — |
| WEB-SEC-001 | Yetki ve veri yalıtımı | aday+işveren | Profile, ön yazıya ve ilana yazılan HTML düz metin görünür, kod çalışmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/05-gezinme.spec.mjs` | — | — |
| WEB-YUK-001 | Yükleme göstergesi | ziyaretçi | İlk açılış ekranı uygulama kodu inmeden görünür, hazır olunca kapanır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-YUK-002 | Yükleme göstergesi | ziyaretçi | Uygulama kodu inemezse açılış ekranı sonsuza kadar dönmez, yeniden deneme çıkar | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-YUK-003 | Yükleme göstergesi | aday | Yenilemede başlangıç bilgileri gelene kadar açılış ekranı durur; bilgi gelmezse hata ve yeniden deneme çıkar | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-YUK-004 | Yükleme göstergesi | aday | Girişten sonra tam ekran animasyon görünür, sonra ana sayfa açılır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-YUK-005 | Yükleme göstergesi | aday | Yavaş bağlantıda sayfa geçişi (tr): menü sabit, animasyon içeriğin ortasında, mesaj işleme uygun | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-YUK-006 | Yükleme göstergesi | aday | Yavaş bağlantıda sayfa geçişi (en): menü sabit, animasyon içeriğin ortasında, mesaj işleme uygun | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-YUK-007 | Yükleme göstergesi | isveren | Yavaş bağlantıda sayfa geçişi (tr): menü sabit, animasyon içeriğin ortasında, mesaj işleme uygun | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-YUK-008 | Yükleme göstergesi | isveren | Yavaş bağlantıda sayfa geçişi (en): menü sabit, animasyon içeriğin ortasında, mesaj işleme uygun | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-YUK-009 | Yükleme göstergesi | yonetici | Yavaş bağlantıda sayfa geçişi (tr): menü sabit, animasyon içeriğin ortasında, mesaj işleme uygun | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-YUK-010 | Yükleme göstergesi | yonetici | Yavaş bağlantıda sayfa geçişi (en): menü sabit, animasyon içeriğin ortasında, mesaj işleme uygun | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-YUK-011 | Yükleme göstergesi | aday | 250 ms’den kısa işlemlerde animasyon görünmez | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-YUK-012 | Yükleme göstergesi | aday | CV analizi ve plan hazırlanırken işleme özel mesaj görünür; Gemini hatasında animasyon kapanır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-YUK-013 | Yükleme göstergesi | aday | Bağlantı kesilince animasyon kapanır ve hata yazar | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-YUK-014 | Yükleme göstergesi | aday | Hareketi azaltma açıkken logo sabit durur; telefonda taşma olmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/06-yukleme.spec.mjs` | — | — |
| WEB-TAS-001 | Tasarım | aday | 3D desteklenmeyen cihazda hafta düğmeleri görünür ve haftayı açar | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/07-tasarim.spec.mjs` | — | — |
| WEB-TAS-002 | Tasarım | işveren+yönetici | İşveren ve yönetici ekranlarına yeni aday tasarımı karışmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P0 | `e2e/07-tasarim.spec.mjs` | — | — |
| WEB-TAS-005 | Tasarım | aday | Kapanan ilanın başvurusunda teknik ilan kimliği görünmez, geri çekme bir düğmedir | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/07-tasarim.spec.mjs` | — | — |
| WEB-TAS-006 | Tasarım | aday | Telefonda sayfanın sonundaki içerik alt menünün arkasında kalmaz | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/07-tasarim.spec.mjs` | — | — |
| WEB-TAS-003 | Tasarım | aday | Yol haritası sahnesi canlı çizilir, hafta düğmeleri platformlara oturur ve haftayı açar | Senaryoda yazılan davranış | Beklenen gibi | PASS | P1 | `e2e/08-uc-boyut.spec.mjs` | — | — |
| WEB-TAS-004 | Tasarım | ziyaretçi | Giriş ekranındaki sahne çizilir, form kullanılabilir kalır | Senaryoda yazılan davranış | Beklenen gibi | PASS | P2 | `e2e/08-uc-boyut.spec.mjs` | — | — |

## Otomatik çalışmayan maddeler

| Test ID | Modül | Kullanıcı rolü | Test senaryosu | Beklenen sonuç | Gerçek sonuç | Durum | Öncelik | Kanıt | Düzeltme | Retest |
|---|---|---|---|---|---|---|---|---|---|---|
| EK-01 | CV analizi | aday | Gerçek Gemini ile puan tutarlılığı ve metin kalitesi | Belgeye dayalı, doğru dilde analiz | Testlerde sahte Gemini kullanıldı; gerçek belge dış servise gönderilmedi | BLOCKED | P1 | — | — | — |
| EK-02 | Giriş ve hesap | ziyaretçi | Onay ve şifre sıfırlama e-postasının gerçek posta kutusuna ulaşması | E-posta gelir, bağlantı siteyi açar | Bağlantıdan sonraki akış test edildi, gerçek gönderim edilmedi | BLOCKED | P1 | — | — | — |
| EK-03 | Canlı | bütün roller | Bu düzeltmelerin canlıda doğrulanması | Yayından sonra jüri zinciri canlıda geçer | Düzeltmeler henüz yayında değil | BLOCKED | P1 | — | — | — |
| EK-04 | Canlı | sistem | Docker imajlarının derlenmesi ve yeni nginx ayarı | İki imaj da derlenir | Nginx ayarı gerçek nginx ile denendi, Docker imajı derlenmedi | BLOCKED | P1 | — | — | — |
| EK-05 | Hesap | sistem | İki ayı dolan kapalı hesabın otomatik imhası | Hesap ve dosyaları silinir | Yerelde zamanlayıcı yok; canlıda süresi dolmuş hesapla denenmedi | BLOCKED | P2 | — | — | — |
| EK-06 | Veritabanı | sistem | Yedekten geri yükleme | Veri geri gelir | Üretim veritabanı yetkisi ister, denenmedi | BLOCKED | P2 | — | — | — |
| EK-07 | Otomasyon | geliştirici | GitHub Actions iş akışının ilk çalışması | Bütün adımlar geçer | Adımlar yerelde tek tek çalıştı; dosya henüz GitHub'a gönderilmedi | BLOCKED | P2 | — | — | — |
| EK-08 | Erişilebilirlik | aday | Gerçek ekran okuyucu ile gezinme | Alanlar ve hatalar okunur | Yalnız klavye ve etiket denetimi yapıldı | NOT TESTED | P3 | — | — | — |
| EK-09 | Tarayıcı | aday | Safari, Firefox ve gerçek telefon | Chrome ile aynı davranış | Testler yalnız Chromium ile çalıştı | NOT TESTED | P2 | — | — | — |
| EK-10 | Mobil uygulama | aday | Flutter uygulamasının aynı API ile çalışması | Sözleşme bozulmaz | Uygulamanın kodu bu depoda yok | NOT TESTED | P2 | — | — | — |
| EK-11 | Performans | aday | Aynı anda çok sayıda kullanıcı | Yanıtlar yavaşlamaz | Yük testi yapılmadı | NOT TESTED | P3 | — | — | — |

## 7 Aralık listesindeki 28 açık madde

| # | Eski madde | Yeni karşılığı | Durum |
|---|---|---|---|
| 1 | Dar ekranda üç rolün menüleri ve alt bağlantılar | WEB-NAV-001, 002, 003; WEB-SCR | PASS (izole) |
| 2 | İngilizce sayfalarda Türkçe kalan metin taraması | WEB-SCR (en), UNT-LNG-001, 002 | PASS (izole) |
| 3 | Klavye, odak, uzun metin ve ekran okuyucu | WEB-FRM-034, WEB-LNG-010, EK-08 | Kısmen: ekran okuyucu NOT TESTED |
| 4 | Aday giriş, çıkış ve yenileme | WEB-AUT-003, 008, 009 | PASS (izole) |
| 5 | Gerçek şifre sıfırlama e-postası ve dönüşü | WEB-AUT-005, 006, EK-02 | Kısmen: gerçek e-posta BLOCKED |
| 6 | Yeni aday kaydı, telefon ve ilk kurulum | API-AUT-001–017, WEB-AUT-003, WEB-JRY-001 | PASS (izole) |
| 7 | Rollerin birbirinin API uçlarına erişememesi | API-SEC-001–006 | PASS (izole) |
| 8 | Profil, telefon ve şehir düzenleme | API-PRF-001–003, WEB-FRM-031 | PASS (izole) |
| 9 | Profil fotoğrafı ekleme, görme, kaldırma | API-PRF-013, WEB-PRF-001 | PASS (izole) |
| 10 | Eğitim, deneyim, proje, sertifika işlemleri | API-REC, WEB-FRM | PASS (izole) |
| 11 | CV yükleme, birincil seçme, indirme, silme | API-CV-001–013, WEB-CV-001 | PASS (izole) |
| 12 | Fotoğraflı CV ve PDF çıktısı | WEB-CVB-001, 003 | PASS (izole) |
| 13 | Onayla CV analizi, kota, hata mesajı, İngilizce | API-CV-014–021, WEB-CV-002, 003, EK-01 | Kısmen: gerçek Gemini BLOCKED |
| 14 | Beceri ekleme, gizleme, kaldırma | API-SKL-002–007 | PASS (izole) |
| 15 | Test puanı, sonuç geçmişi, seri ve rozetler | API-SKL-004, API-QUZ-004, WEB-QUZ-001 | PASS (izole); seri ve rozet artık arayüzde yok |
| 16 | Haftalık test ve sonraki hafta kilidi | API-RDM-002, 003 | PASS (izole) |
| 17 | Hazır ve yapay zekâ planı, görev, silme | API-RDM-001, API-ROL-001–010, WEB-RDM-001 | PASS (izole, sahte Gemini) |
| 18 | Yönetici ders kaydının adaya yansıması | API-ADM-003 | PASS (izole) |
| 19 | Öneri geri bildirimi ve İngilizce gerekçe | API-FBK-001, WEB-SCR-004 | PASS (izole) |
| 20 | Mülakat soru, yanıt, kota ve dil | API-INT-001–006, WEB-INT-001 | PASS (izole, sahte Gemini) |
| 21 | İlan eşleşme ölçütü ve hesabı | API-APP-007, 008 | PASS (izole) |
| 22 | Başvuruda not, mülakat tarihi, aşama | API-APP-001, WEB-JRY-001 | Aşama PASS (izole); not ve tarih alanı üründe yok |
| 23 | Üye daveti, kabul, ret, sahiplik devri | API-COM-011, WEB-TEM-001 | PASS (izole, yeni SQL ile) |
| 24 | Yönetici kaynak ve ders düzenleme | API-ADM-001–004, WEB-ADM-001, 002 | PASS (izole) |
| 25 | Özel uçların kimliksiz ve yanlış rollü taraması | API-SEC-001–005 | PASS (izole) |
| 26 | Ağ kesilmesi, yavaş yanıt, tekrar tıklama | WEB-NET-001, 002, WEB-FRM, API-DWN | PASS (izole) |
| 27 | Uzun ve boş metin, HTML, dosya sınırları | API-FUZ, WEB-SEC-001, API-CV-013 | PASS (izole) |
| 28 | Yedekleme, geri yükleme, silme zamanlayıcısı | EK-05, EK-06 | BLOCKED |
