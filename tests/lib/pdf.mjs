// Testlerde kullanılan sentetik PDF belgeleri (gerçek kişi bilgisi içermez).
const latin = { ğ: 'g', Ğ: 'G', ş: 's', Ş: 'S', ı: 'i', İ: 'I' };
/** Basit, geçerli bir PDF yazar. Türkçeye özgü altı harf için özel kodlama kullanır. */
export function pdf(pages) {
  const special = [['ğ', 'gbreve'], ['Ğ', 'Gbreve'], ['ş', 'scedilla'], ['Ş', 'Scedilla'], ['ı', 'dotlessi'], ['İ', 'Idotaccent']];
  const encode = (text) => [...text].map((letter) => { const at = special.findIndex(([name]) => name === letter); const code = at >= 0 ? 128 + at : letter.charCodeAt(0); return code > 255 ? (latin[letter] ?? '?') : code < 32 || code > 126 || '()\\'.includes(letter) ? `\\${code.toString(8).padStart(3, '0')}` : letter; }).join('');
  const objects = [];
  const add = (body) => objects.push(body);
  const count = pages.length;
  add('<< /Type /Catalog /Pages 2 0 R >>');
  add(`<< /Type /Pages /Count ${count} /Kids [${pages.map((_, index) => `${5 + index * 2} 0 R`).join(' ')}] >>`);
  add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding 4 0 R /ToUnicode 0 0 R >>'.replace(' /ToUnicode 0 0 R', ''));
  add(`<< /Type /Encoding /BaseEncoding /WinAnsiEncoding /Differences [128 ${special.map(([, name]) => `/${name}`).join(' ')}] >>`);
  pages.forEach((lines, index) => {
    const stream = `BT /F1 11 Tf 50 800 Td 16 TL ${lines.map((line) => `(${encode(line)}) Tj T*`).join(' ')} ET`;
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${6 + index * 2} 0 R >>`);
    add(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  });
  let out = '%PDF-1.4\n'; const offsets = [];
  objects.forEach((body, index) => { offsets.push(out.length); out += `${index + 1} 0 obj\n${body}\nendobj\n`; });
  const start = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
  return Buffer.from(out, 'latin1');
}
export const cvLines = ['Deniz Örnek', 'deniz.ornek@test.example  0555 000 00 00', '', 'Özet', 'Web geliştirme alanında çalışan üniversite öğrencisi.', '', 'Deneyim', 'Stajyer Geliştirici - Örnek Yazılım, 2025 - 2026', 'React ile iki ekran geliştirdi ve SQL sorguları yazdı.', '', 'Eğitim', 'Örnek Üniversitesi, Yönetim Bilişim Sistemleri, 2022 - 2026', '', 'Beceriler', 'React, SQL, İletişim'];
export const cvPdf = (lines = cvLines) => pdf([lines]);
export const englishCv = () => pdf([['Alex Sample', 'alex@test.example', '', 'Work Experience', 'Intern Developer - Sample Ltd, 2025 - 2026', 'Built two screens with React and wrote SQL queries.', '', 'Education', 'Sample University, Information Systems, 2022 - 2026', '', 'Skills', 'React, SQL, Communication']]);
export const examPdf = () => pdf([['Vize Sınavı - Veri Yapıları', 'Öğrenci No: ........  Süre: 60 dakika', 'Soru 1 (20 puan): Bağlı liste ile dizi arasındaki farkları yazınız.', 'Soru 2 (20 puan): Aşağıdaki kodun karmaşıklığını bulunuz.', 'Soru 3 (30 puan): Bir ikili arama ağacı çiziniz.', 'Başarılar dileriz.']]);
export const invoicePdf = () => pdf([['FATURA', 'Fatura No: 2026-0001   Tarih: 01.12.2026', 'Vergi Dairesi: Örnek   Vergi No: 0000000000', 'Ürün        Adet    Birim Fiyat     Tutar', 'Defter      10      25,00 TL        250,00 TL', 'Ara Toplam: 250,00 TL   KDV %20: 50,00 TL', 'Genel Toplam: 300,00 TL']]);
export const lecturePdf = () => pdf([['Hafta 3: Veritabanı Normalizasyonu', 'Ders notları', 'Birinci normal formda her alan tek değer taşır.', 'İkinci normal formda kısmi bağımlılık bulunmaz.', 'Üçüncü normal formda geçişli bağımlılık bulunmaz.', 'Örnek: Sipariş tablosunu normalleştirelim.', 'Kaynakça: Ders kitabı bölüm 5.']]);
export const certificatePdf = () => pdf([['BAŞARI SERTİFİKASI', 'Bu belge, Deniz Örnek adlı katılımcının', 'React Temelleri eğitimini başarıyla tamamladığını gösterir.', 'Tarih: 12.05.2026', 'Eğitmen imzası']]);
export const emptyPdf = () => pdf([['']]);
export const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
