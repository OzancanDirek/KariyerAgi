import i18n from '../../i18n.js';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);

const messages = {
  required: () => L('Bu alan boş bırakılamaz.', 'This field cannot be empty.'),
  email: () => L('Geçerli bir e-posta adresi yaz. Örnek: ad@site.com', 'Enter a valid email address. Example: name@site.com'),
  url: () => L('https:// ile başlayan geçerli bir bağlantı yaz.', 'Enter a valid link that starts with https://'),
  linkedIn: () => L('Bu bir LinkedIn profil bağlantısı değil. Örnek: https://www.linkedin.com/in/adin', 'This is not a LinkedIn profile link. Example: https://www.linkedin.com/in/your-name'),
  gitHub: () => L('Bu bir GitHub profil bağlantısı değil. Örnek: https://github.com/kullanici-adin', 'This is not a GitHub profile link. Example: https://github.com/your-username'),
  yearMissing: () => L('Yılı da seç.', 'Choose the year too.'),
  dateIncomplete: () => L('Gün, ay ve yılı tam gir.', 'Enter the full day, month and year.'),
  tooOld: () => L('Tarih 1950’den eski olamaz.', 'The date cannot be before 1950.'),
  startInFuture: () => L('Başlangıç tarihi gelecekte olamaz.', 'The start date cannot be in the future.'),
  issueInFuture: () => L('Veriliş tarihi gelecekte olamaz.', 'The issue date cannot be in the future.'),
  endInFuture: () => L('Bitiş tarihi gelecekte olamaz. Sürüyorsa boş bırak.', 'The end date cannot be in the future. Leave it empty if it is ongoing.'),
  endTooFar: () => L('Bitiş tarihi çok ileri bir yıl.', 'The end date is too far in the future.'),
  endBeforeStart: () => L('Bitiş tarihi başlangıçtan önce olamaz.', 'The end date cannot be before the start date.'),
  characters: () => L('Yalnızca adını yaz; özel işaret veya bağlantı kullanma.', 'Enter only the name, without symbols or links.'),
  past: () => L('Bugünden önceki bir tarih seçilemez.', 'You cannot choose a date in the past.'),
  number: () => L('Geçerli bir sayı yaz.', 'Enter a valid number.'),
};

/** Kod sözlüğünü ({ alan: kod }) mesaj sözlüğüne çevirir. */
export const fieldMessages = (codes) => Object.fromEntries(Object.entries(codes).filter(([, code]) => code).map(([name, code]) => [name, fieldMessage(code)]));

export function fieldMessage(code, detail) {
  if (code === 'tooShort') return L(`En az ${detail} karakter yaz.`, `Enter at least ${detail} characters.`);
  if (code === 'tooLong') return L(`En fazla ${detail} karakter yazabilirsin.`, `You can enter up to ${detail} characters.`);
  if (code === 'range') return L(`${detail[0]} ile ${detail[1]} arasında bir değer yaz.`, `Enter a value between ${detail[0]} and ${detail[1]}.`);
  return messages[code]?.() ?? L('Bu alanı kontrol et.', 'Check this field.');
}
