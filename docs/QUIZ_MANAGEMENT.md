# Ders ve soru yönetimi

Yönetici hesabı, Pathora sol menüsündeki **Ders ve Soru Yönetimi** ekranından dersleri düzenler. Yeni ders bir katalog becerisine bağlanır. Başlık, bölüm metinleri, sorular, dört seçenek ve açıklamalar Türkçe ve İngilizce girilir. Her bölümde en az 5 soru, yayımlanan derste toplam en az 8 soru gerekir. Taslaklar adaylara görünmez. Yayımlanan dersler Beceri Merkezi'nde hedef rolün becerileriyle eşleştirilir.

Mevcut yedi ders uygulamayla gelir. Yönetici değişiklikleri VPS üzerindeki `vps_quiz_data` Docker hacmine yazılır; uygulama güncellemeleri ve konteyner yeniden başlatmaları bu hacmi silmez. Sunucu kaybına karşı hacim ayrıca yedeklenmelidir. `docker compose down -v` bu veriyi siler ve kullanılmamalıdır.

Avukat Asistanı için üç ek ders (`case-file-management`, `legal-correspondence`, `legislation-research`) uygulama içeriği olarak yayımlandı. Her biri iki bölüm ve toplam 10 sorudan oluşur. Beceri kayıtları `sql/migrations/20261130_paralegal_quiz_banks.sql` ile eşleştirilir. Hukuki iş akışı anlatımları genel eğitim içeriğidir; uygulanan süre veya hukuki sonuç hakkında kişiye özel yönlendirme içermez.

Yeni bir ders yayımlandığında bağlı beceri `public.quiz_bankali_beceriler` kaydına alınır. Beceri doğrulaması ve yol haritası hafta kilidi bu kaydı kullanır. Taslağa alınan dersin kaydı pasif olur. Bu veritabanı kuralı `sql/migrations/20261130_managed_quiz_bank_guards.sql` ile kurulur.

API: `GET /api/quiz/manage`, `GET /api/quiz/manage/{id}` ve `PUT /api/quiz/manage/{id}` yalnızca yöneticiye açıktır. Adaylara açık `GET /api/quiz/banks` ve `GET /api/quiz/banks/{id}` yalnızca yayımlanan dersleri döndürür ve doğru cevapları gizler. Test yanıtlarını sunucu değerlendirir.
