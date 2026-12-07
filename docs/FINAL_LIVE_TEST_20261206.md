# Pathora canlı son test kontrol listesi — 6 Aralık 2026

Durum işaretleri: `[ ]` denenmedi, `[x]` geçti, `[!]` hata, `[-]` güvenli test hesabı veya yetki olmadığı için canlıda doğrulanamadı. Gerçek kullanıcı verisi değiştirilmez. Yıkıcı işlemler yalnız açıkça ayrılmış test hesaplarıyla yapılır.

## 1. Yayın ve erişim

- [x] Ana sayfa ve doğrudan temiz URL HTTP 200; aday menüsünde 12 sayfa açıldı
- [x] HTTPS üzerinden API sağlık ucu ve OpenAPI HTTP 200
- [x] Gizlilik politikası ve hesap silme sayfaları oturumsuz HTTP 200
- [ ] Masaüstü ve dar ekran menüleri, uzun sayfada alt bağlantılar
- [x] Adayın 12 temel sayfasında TR/EN ana başlıkları ve gezinme çalıştı

## 2. Kimlik ve hesap

- [ ] Aday/işveren/yönetici giriş, çıkış ve oturum yenileme
- [ ] Hatalı parola, boş alan, geçersiz e-posta, mükerrer telefon/e-posta
- [ ] Şifre sıfırlama ve e-posta doğrulama bağlantısı
- [ ] Yeni adayın tek seferlik kurulumu, atlama ve yeniden giriş
- [x] Aday `/company` adresiyle işveren ekranını görmedi; işveren `/dashboard` adresinden canlıda `/company` adresine yönlendi
- [ ] Hesap kapatma uyarısı ve yalnız test hesabında silme akışı

## 3. Aday profili ve CV

- [ ] Profil alanları, telefon, fotoğraf ekle/görüntüle/kaldır
- [ ] Eğitim, deneyim, proje ve sertifika CRUD + dosya yetkisi
- [ ] CV ekleme, birincil seçim, indirme, silme ve dosya türü/boyutu
- [ ] Fotoğraflı CV oluşturma ve PDF çıktısı
- [ ] CV analizi onayı, kota, başarı, hata ve dil

## 4. Beceri, eğitim ve yol haritası

- [x] 14 sektör, 75 meslek canlı katalogda; Avukat Asistanı seçimi yol haritasına hukuk becerileri getirdi
- [ ] Beceri ekleme, gizleme/silme, test zorunluluğu ve sonuç geçmişi
- [ ] Ders görüntüleme, doğru/yanlış puanlama, seri/rozet
- [ ] Haftalık test ve kilit; sonraki hafta görevine doğrudan erişim reddi
- [ ] Hazır ve yapay zekâ yol haritaları, görev ayrıntısı ve tamamlama
- [ ] Kaynaklar, TR/EN içerik ve yönetici ders/soru değişikliklerinin yansıması

## 5. İlan ve başvuru

- [ ] İlan listeleme çalıştı; arama, filtre ve son tarih sınırları ayrıca doğrulanacak
- [ ] Beceriye göre öneri, 👍/👎 geri bildirim, dil
- [ ] İlan ayrıntısı, CV seçerek başvuru, mükerrer başvuru engeli
- [ ] Başvuru durumu ve geri çekme
- [ ] Mülakat provasında boş ilan metni/onayla başlatma engeli görüldü; AI istekleri ve kota ayrıca doğrulanacak
- [ ] Ön yazı ve CV cümlesi yardımcısı: doğruluk, limit ve dil

## 6. İşveren ve yönetici

- [x] Test işveren hesabıyla `TEST_Final Kontrol Şirketi` oluşturuldu; bekleme aşamasında ilan yayımlama seçeneği kapalıydı, yönetici reddinden sonra işveren ekranında ret durumu göründü
- [ ] Şirket sahibi/üye daveti, kabul, yetki ve sahiplik devri
- [ ] Mevcut test şirketinin yayımlı ilanı ve 7 başvurusu açıldı; boş ilan kaydı engellendi. Tam ilan oluşturma/düzenleme/yayımlama ve ölçüt kaydı henüz sınanmadı
- [ ] Test adayının ayrıntısı, CV adı, görüntüleme/indirme düğmeleri ve eşleşme başlatma düğmesi açıldı; durum değiştirme ve CV erişimi henüz sınanmadı
- [x] Yönetici `TEST_Final Kontrol Şirketi` ret işlemi canlıda başarılı; şirket yönetici kuyruğundan çıktı ve işveren ekranında `Başvuru reddedildi` göründü
- [ ] Yönetici kaynak, ders ve soru yönetimi; yetkisiz erişim reddi

## 7. Hata dayanıklılığı ve güvenlik

- [ ] 16 özel API yolu oturumsuz tarandı; mevcut özel veri yolları 401/AUTH-009 döndü. Diğer kodlar ayrıca doğrulanacak
- [ ] Ağ kesintisi, yavaş yanıt, çift tıklama ve tekrar istek
- [ ] Başkasının profil/CV/başvuru/şirket verisine erişim reddi
- [ ] AI'ya gönderilen içerik ve anahtarların günlüklerde görünmemesi
- [ ] Uzun metin, boş metin, zararlı HTML ve dosya yükü sınırları

## Bulgular

| Kimlik | Önem | Akış | Gözlem | Durum |
| --- | --- | --- | --- | --- |
| FT-01 | Orta | İngilizce üst çubuk | Kariyer ve Profil / CV Merkezi yazıları İngilizce modda Türkçe kaldı | Canlıda yeniden doğrulandı |
| FT-02 | Orta | Quiz bütünlüğü | Herkese açık soru bankasında `explanation` doğru cevabı açıklıyordu | Canlı HTTP yanıtında doğrulandı |
| FT-03 | Düşük | Rol URL'si | Aday `/company` açınca içerik dashboard ama adres `/company` kaldı | Kod yayımlandı; işveren yönü canlıda doğrulandı, aday yönü bekliyor |
| FT-04 | Orta | İşveren İngilizce ilanlar | Durum, çalışma modeli, sayaç ve tarih Türkçe kalıyordu | Düzeltildi ve canlıda doğrulandı |
| FT-05 | Orta | Aday İngilizce ilanlar | Durum, çalışma modeli, tarih ve öneri gerekçeleri Türkçe kalıyordu | Düzeltildi ve yayımlandı; ayrı aday oturumunda canlı yeniden test bekliyor |
| FT-06 | Yüksek | Yönetici şirket inceleme | Test şirketine ret kararı 403/PRO-006 döndü; veritabanı `sirket_sahiplik_devrinde_mi` işlevi için 42501 verdi | Onaylanan dar izin migration'ı canlıya uygulandı; ret işlemi ve işveren görünümü doğrulandı |
| FT-07 | Düşük | İngilizce yönetici ve dar ekran menüsü | Ders yönetimi üst başlığı ve beceri adları; dar ekran aday menüsündeki sabit etiketler Türkçe kalıyordu | Düzeltildi; yönetici ekranı canlıda, dar ekran menüsü derlemede doğrulandı |

## Oturum notu

Chrome sekmeleri aynı Pathora oturumunu paylaşıyor. İşveren girişi sonrası önceki aday sekmesi de işveren ekranına döndü. Chrome işveren olarak doğrulandı. Safari yönetici oturumu, şirket inceleme ekranı açılırken sona erdi ve giriş sayfasına yönlendirdi. Aday ve yönetici için sonraki canlı kontroller ayrı oturumlarda yeniden giriş gerektiriyor.

Canlı test verisi: `TEST_Final Kontrol Şirketi` işveren arayüzünden oluşturuldu, yönetici kuyruğunda göründü ve yönetici tarafından reddedildi. Kayıt işveren hesabında reddedilmiş durumda; gerçek şirketlerin durumuna dokunulmadı.
