# Pathora canlı sürüm kontrol listesi — 7 Aralık 2026

İşaretler: `[x]` canlıda geçti, `[ ]` bekliyor, `[!]` doğrulanmış hata. Bir ekranın açılması, o ekrandaki işlemlerin çalıştığı anlamına gelmez. Testler gerçek kullanıcı verisini değiştirmeden, yalnız test verisiyle yapılır.

## Yayın, gezinme ve dil

- [x] Ana sayfa HTTPS üzerinden açılıyor.
- [x] `/dashboard`, `/skill-map`, `/privacy`, `/account-deletion` doğrudan açılıyor.
- [x] API sağlık ve OpenAPI uçları 200 döndü.
- [x] Gizlilik ve hesap silme sayfaları oturum olmadan açılıyor.
- [x] Adayın 12 ana sayfası menüden açıldı.
- [x] İngilizce aday üst bölüm başlıkları çevrildi.
- [x] İşveren ilan listesinde durum, çalışma modeli, sayaç ve tarihler İngilizceye çevrildi.
- [x] Yönetici ders ekranında İngilizce üst başlık ve görülen beceri adları çevrildi.
- [x] Yönetici eğitim kaynağı ekranında 23 kayıt yüklendi, arama çalıştı; formdaki İngilizce etiket/düğme düzeltmesi canlıda yeniden yüklenerek doğrulandı.
- [ ] Dar ekranda aday, işveren, yönetici menülerini ve alt bağlantıları canlıda dene. 390×844 aday görünümünde mobil menü, Gizlilik Politikası, Hesap Silme ve Ana sayfaya dönüş doğru URL'lerle geçti; diğer roller bekliyor.
- [x] İngilizce aday ilan listesinde başlıklar, arama, çalışma modeli, istihdam türü, son tarih, öneri gerekçesi ve başvuru durumları ayrı aday oturumunda canlıda doğrulandı.
- [ ] İngilizce tüm sayfalarda Türkçe kalan metin taraması yap.
- [ ] Klavye, odak, uzun metin ve ekran okuyucu temel gezinmesini dene.

## Giriş, rol ve hesap

- [x] İşveren `/dashboard` açınca `/company` adresine yönlendi.
- [x] Aday `/company` açınca işveren içeriğini görmedi.
- [x] İşveren ve yönetici oturumları canlıda açıldı.
- [ ] Aday oturumunda giriş, çıkış ve sayfa yenilemeyi yeniden dene. Yeni aday girişi sonrasında yenileme `/dashboard` üzerinde aday rolünü korudu; çıkış ve yeniden giriş henüz denenmedi.
- [x] Boş girişte e-posta ve şifre gerekli uyarıları; geçersiz e-postada biçim uyarısı; olmayan hesapta genel kimlik hatası görüldü.
- [x] Şifre sıfırlama formu boş e-posta adresini reddetti.
- [ ] Gerçek şifre sıfırlama e-postası ve bağlantıdan dönüşü dene.
- [ ] Yeni aday kaydı, telefon doğrulaması ve ilk kurulumu dene. Sahte adayın gerçek `/api/auth/register` kaydı ve e-posta onayı gerektiği doğrulandı; test e-postası yönetici API'sinden onaylanınca giriş 200; ilk kurulum tamamlama 204. Telefon alanı ve ilk kurulum arayüzü ayrıca bekliyor.
- [ ] Aday, işveren ve yöneticinin birbirlerinin özel API uçlarına erişemediğini dene. Sahte adayın yönetici şirket/quiz ve işveren ilan/şirket/üye uçları 403. İşverenin aday CV/eğitim/deneyim/beceri/test/yol haritası uçları önce 200 dönerken aday rolü denetimi eklendi; canlıda 403, kendi şirket/üye uçları 200. Yöneticiyle çapraz API testi bekliyor.
- [x] Sahte TEST aday hesabında hesap kapatma akışı: kayıt/giriş ve oturum 200; yanlış onay 400/ACC-002; doğru onay 200, talep ve iki ay sonraki silme tarihi döndü; eski JWT ile oturum 401/AUTH-020. Test kimlik hesabı yönetici API'siyle temizlendi. İki aylık otomatik imha zamanlayıcısının gerçek çalışması ayrıca bekliyor.

## Aday profili ve CV

- [ ] Profil kaydetme, telefon ve şehir düzenlemeyi dene. Sahte adayda API üzerinden profil şehir güncellemesi 200 ve kayıtlı değer doğrulandı; arayüz ve telefon değişimi bekliyor.
- [ ] Profil fotoğrafı ekleme, görüntüleme ve kaldırmayı dene. Sahte adayda API yükleme, indirme (aynı baytlar) ve silme 200; arayüz bekliyor.
- [ ] Eğitim, deneyim, proje ve sertifika ekleme/düzenleme/silmeyi dene. Sahte adayda dört kayıt türünün API oluşturma 201, düzenleme 200, silme 204; arayüz bekliyor. Geçersiz `Lisans` kodu 400 döndü, katalogdaki `lisans` koduyla işlem geçti.
- [ ] CV dosyası yükleme, birincil seçme, indirme ve silmeyi dene. Sahte adayda API yükleme 201, liste 200, birincil seçme 200, indirme 200 (aynı baytlar), silme 204; arayüz bekliyor.
- [x] CV dosya türü ve 10 MB sınırı canlı API'de denendi: düz metin ve 10 MB üstü PDF 400/CV-002, geçerli küçük PDF 201. Web proxy'sinin varsayılan 1 MB sınırı büyük dosyaları 413 ile engelliyordu; 22 MB'ye çıkarıldı, 2 MB isteği artık API'ye ulaşıp kimliksiz 401 döndü.
- [ ] Fotoğraflı CV oluşturma ve PDF çıktısını dene.
- [x] CV analizinde onay kutusu işaretlenmeden işlem düğmesi kapalıydı.
- [ ] Onayla CV analizi, günlük kota, hata mesajı ve İngilizce yanıtı dene. 7 Aralık'ta mevcut PDF, açık onayla canlıda yeniden analiz edildi; İngilizce yeni rapor ve puanlar kaydedildi, kalan hak 2/2'den 1/2'ye düştü. Kota sınırı ve hata mesajı bekliyor.
- [x] İki sahte TEST adayla CV yalıtımı: birinci adayın PDF CV yüklemesi 201, ikinci adayın aynı CV indirmesi 404/CV-001 ve silmesi 404; dosya sahibi silmesi 204. Her iki sahte hesap kapatılıp Auth kimlikleri silindi. Profil ID ile çapraz erişim ayrıca taranmadı; profil ucu yalnız `/me` kullanıyor.

## Beceri, ders ve yol haritası

- [x] Canlı katalogda 14 sektör ve 75 meslek görüldü.
- [x] Avukat Asistanı seçimi yol haritasına hukuk becerileri getirdi.
- [x] Herkese açık quiz yanıtında doğru cevap/açıklama sızıntısı giderildi.
- [x] Avukat Asistanı seçiliyken Beceri Merkezi yalnız üç hukuk dersi gösterdi; Dart ve Docker görünmedi. İlk dersin İngilizce içeriği ve beş sorusu açıldı.
- [ ] Beceri ekleme, gizleme ve kaldırmayı dene. Sahte adayda beceri ekleme ve seçim kimliğiyle kaldırma 204; gizleme ve arayüz bekliyor.
- [x] Test zorunlu hukuk becerisi doğrulanmış sınav öncesi 409/SKL-003 ile reddedildi, 8/8 test sonrası 204 ile eklendi.
- [ ] Testte doğru/yanlış puanlama, sonuç geçmişi, seri ve rozetleri dene. Beş soruluk bölüm sınavında hesaplanan puan cevap anahtarıyla eşleşti; sonuç geçmişine kaydedildi. Seri ve rozetler bekliyor.
- [ ] Haftalık test ve sonraki hafta kilidini dene.
- [ ] Hazır ve AI yol haritası oluşturma, görev tamamlama ve silmeyi dene.
- [ ] Yönetici ders/soru kaydının aday ekranına yansımasını dene.

## İlan, başvuru ve mülakat

- [x] İşverenin mevcut yayımlı ilanı ve 7 başvurusu açıldı.
- [x] Boş yeni ilan formu tarayıcı doğrulamasıyla engellendi.
- [x] Aday ilan araması (`DevOps`) yalnız ilgili ilanı bıraktı; beceri sıralamasında dört eşleşmeli ilan üste çıktı; son tarih ve öneri kartları yüklendi.
- [ ] Öneri geri bildirimi ve İngilizce gerekçeyi dene.
- [x] Sahte TEST adayının PDF CV seçerek TEST ilana başvurusu 201; aynı ilana ikinci başvuru 409/APP-001 ile reddedildi.
- [x] Sahte TEST başvurusu işveren arayüzünde `gonderildi → inceleniyor → mulakat → teklif` aşamalarından geçti; her değişim ekranda kaydedildi. Aday geri çekme isteği 204, kendi listesinde `geri_cekildi`; test sonunda ikinci başvuru da geri çekildi.
- [x] Mülakat provasında boş ilan metniyle başlatma engeli görüldü.
- [ ] Yapıştırılan ilanla mülakat sorusu/yanıtı, kota ve dil akışını dene. Sahte ilanla 5 soru ve 5 yanıt, İngilizce soru/değerlendirme canlıda geçti; kota sınırı ayrıca bekliyor.
- [x] Sahte aday profil ve yayımlı ilanla İngilizce ön yazı 200 ve metin döndü; sahte Türkçe CV cümlesinin İngilizce iyileştirmesi 200 ve doğru dilde metin döndü. Arayüz ve günlük 10 hak sınırı ayrıca bekliyor.

## İşveren ve yönetici

- [x] İşveren arayüzünden TEST şirketi oluşturuldu ve yönetici kuyruğuna düştü.
- [x] Onaysız TEST şirketi ilan yayımlayamadı.
- [x] Yönetici TEST şirketini reddetti; işveren ret durumunu gördü.
- [x] Reddedilen TEST şirketinin açıklaması düzeltilince durum “İnceleme bekliyor” oldu ve şirket yönetici kuyruğunda yeniden göründü.
- [x] İşveren arayüzünden TEST ilanı oluşturuldu, taslak kaydedildi, düzenlendi ve yayımlandı; test sonunda yalnız bu ilan arşivlendi (`is_deleted=true`). Ek `TEST_Arşiv Düğmesi Kontrolü` taslağında işverenin Arşivle düğmesi, onay penceresi ve `Job listing archived.` sonucu canlıda doğrulandı; listeden kalktı.
- [ ] İlan eşleşme ölçütü ve aday eşleşme hesabını dene.
- [x] İşveren aday ayrıntısında CV adı ve işlem düğmeleri göründü.
- [x] İşveren TEST aday CV adını gördü, indirme Chrome’da 125 B tamamlandı, CV önizleme penceresi ve PDF iframe açıldı. Başka işverenin erişiminin reddi ayrıca bekliyor.
- [ ] TEST başvurusunda not, mülakat tarihi ve aşama değiştirmeyi dene. Mevcut arayüzde not ve mülakat tarihi alanı görünmüyor; aşama değişikliği denetiminde canlı doğrulama bekliyor.
- [ ] Üye daveti, kabul/reddetme ve sahiplik devrini test hesaplarıyla dene.
- [ ] Yönetici kaynak ve ders/soru düzenleme yetkisini dene.

## Dayanıklılık ve güvenlik

- [x] Şirket, ekip, yönetici kaynak/quiz, beceri, kariyer profili, yol haritası, başvuru, quiz geçmişi ve CV analiz kotası uçları oturumsuz 401/AUTH-009 döndü; hesap kapatma POST geçerli gövdeyle oturumsuz 401/AUTH-009 döndü.
- [x] Web ve API üretim derlemeleri hatasız; `git diff --check` temiz. Canlı API sağlık kontrolü HTTPS ile 200, sertifika doğrulaması başarılı; web/API konteynerleri `unless-stopped` ile çalışıyor.
- [ ] Tüm özel uçlar için kimliksiz ve yanlış rollü erişimi otomatik tara. OpenAPI'deki parametresiz 30 GET ucunun 26'sı kimliksiz 401, dört açık katalog ucu 200 döndü. Sahte adayda beş yanlış rol ucu 403; parametreli, yazma ve diğer rol çiftleri bekliyor.
- [ ] Ağ kesilmesi, yavaş yanıt ve tekrar tıklamayı dene.
- [ ] Uzun/boş metin, HTML ve dosya yükü sınırlarını dene.
- [x] Son 24 saatteki 6.290 API log satırında Bearer token, Supabase/Gemini anahtarı, e-posta adresi ve örnek açık CV metni örüntüsü bulunmadı. Bu tarama belirtilen örüntülerle sınırlıdır.
- [ ] Yedekleme/geri yükleme ve hesap silme zamanlayıcısını doğrula. Supabase `cron.job` kaydı `careerpath-purge-closed-accounts` için etkin, günlük `0 3 * * *`; son beş `cron.job_run_details` başarılı. Son `net._http_response` 200, `{"completed":[],"failed":[]}`. Gerçek süresi dolmuş hesabın imhası ve yedekten geri yükleme bekliyor.

## Doğrulanmış bulgular

Önceki FT-01–FT-07 kayıtları ve düzeltme kanıtları [ayrıntılı raporda](FINAL_LIVE_TEST_20261206.md). Bu listedeki boş kutular geçilmiş sayılmaz.

FT-08: Yönetici Eğitim Kaynakları ekranında İngilizce seçiliyken form başlığı, dil/seviye/tür seçenekleri, kaydet düğmesi ve arama etiketi Türkçe kalıyordu. Çeviri çağrıları ve karşılıkları eklendi; canlıda İngilizce olarak görüldü. Kayıtlı içeriklerin özgün Türkçe başlıkları içerik verisidir, arayüz çevirisiyle değiştirilmedi.

FT-09 (test ortamı): Chrome'da eski aday sekmesi görünürde aday arayüzünü korurken işveren oturumu paylaşılmıştı. Aday ilan isteği rol hatası verdi; sayfa yenilenince işveren `/company` ekranına yönlendi. Bu durum eski sekme durumu ve ortak tarayıcı oturumu kaynaklıdır; aday testleri ayrı özel pencere veya tarayıcı profiliyle yapılmalı.

FT-10: İngilizce aday ilanlarında API'den gelen bazı beceri adları (ör. `İngilizce`) ve yol haritasındaki hukuk becerileri Türkçe kaldı. Arayüz etiketleri çevrildi; dinamik beceri adlarının gösteriminde çeviri uygulanmalı. Kullanıcıların yazdığı ilan başlığı/açıklaması özgün dilinde kalır.

FT-10 düzeltmesi: İlan kartı ve öneri gerekçesinde `English`, yol haritasında `Case file management`, `Legal correspondence`, `Legislation research`, `Contract review` canlıda doğrulandı.

FT-11: İngilizce profil/CV ekranında bazı eski Türkçe etiketler kaldı. CV analizindeki birincil dosya, analiz düğmesi ve deneyim kartı düzeltildi; profil özetindeki kalan etiketler ve kayıtlı CV/AI içerikleri için tarama sürüyor.

FT-11 düzeltmesi: CV analizinde `Primary`, `Analyze again` ve `Experience` canlıda yeniden yüklenerek doğrulandı. Analiz geçmişindeki özgün Türkçe AI çıktıları çevrilmedi.

FT-11 ek düzeltme: Profil özetindeki `Projects & Portfolio`, `Certificates`, `Career Goals`, `Primary CV`, `Download CV` ve `Delete CV` canlıda İngilizce doğrulandı.

FT-12: Mülakat provasında `language=en` gönderilmesine rağmen Türkçe ilan metniyle sorular ve değerlendirme Türkçe dönüyordu. Sunucu istemi dil seçimini açıkça zorlayacak şekilde düzeltildi. Aynı sahte ilanla 5 İngilizce soru ve 5 İngilizce geri bildirim canlıda doğrulandı.

FT-13: Canlı Nginx varsayılan 1 MB istek gövdesi sınırı yüzünden API'nin 10 MB CV ve 3 MB profil fotoğrafı sınırları pratikte çalışmıyordu. `/api/` için 22 MB sınır kondu; 2 MB istek artık 413 yerine API'nin 401 yanıtını alıyor. Sahte adayla CV/fotoğraf yükleme, indirme ve silme canlıda geçti.

FT-14: İşveren JWT'si adayın kendine ait CV, eğitim, deneyim, beceri, quiz ve yol haritası API uçlarında 200 alıyordu. Yollar aday rolüne sınırlandı. Sahte işverenle 403, sahte adayla ilgili kayıt işlemlerinin 200/201/204 dönmesi canlıda doğrulandı.

FT-15: İngilizce işveren aday yönetiminde başvuru aşamaları, CV durumu, arama yeri ve aday ayrıntısındaki varsayılan unvan/konum Türkçe kalıyordu. Çeviri çağrıları ve karşılıkları eklendi, üretim derlemesi geçti, web konteyneri yeniden yayımlandı; canlı tarayıcıda `Search candidates or jobs`, `CV attached` ve `No CV attached` görüldü. Canlı aşama seçenekleri `New application`, `Under review`, `In interview stage`, `Offer stage`, `Rejected`, `Withdrawn` olarak doğrulandı.

TEST temizliği: Sahte aday başvurusunu geri çekti (`204`, listede `geri_cekildi`); sahte CV Storage nesnesi, başvuru satırı, CV satırı ve Auth hesabı silindi. Doğrudan Auth silme, başvuru satırı dururken FK/23503 nedeniyle 500 döndü; bağımlı TEST satırları kaldırılınca 200 oldu. TEST ilanı arşivlendi.

Aşama testi: İkinci `TEST_Jüri Aşama Kontrolü` ilanı yalnız test için yayımlandı. Sahte TEST aday başvurusunda işveren `Under review`, `In interview stage`, `Offer stage` seçeneklerini sırasıyla kaydetti; CV önizleme iframe açıldı. Sonunda aday geri çekildi, sahte CV Storage nesnesi/başvuru/CV satırı/Auth hesabı silindi ve ilan arşivlendi.

Arşiv düğmesi testi: İşveren onaylı TEST şirketinde sahte taslak açtı; `Archive listing` onay penceresini onayladı; `Job listing archived.` bildirimi çıktı ve ilan sayısı 2’den 1’e indi.
