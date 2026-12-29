import i18n from '../../i18n.js';
import roleCatalog from '../../data/roles.json';
import resourceTitles from '../../locales/en.resources.json';

/** Beceri, kategori veya mesleğin seçili dildeki adı. API İngilizce ad vermediyse çeviri dosyasına bakılır. */
export function catalogName(item) {
  if (!item) return '';
  return i18n.language === 'en' && item.nameEn ? item.nameEn : i18n.t(item.name ?? '');
}

/** Eğitim kaynağının seçili dildeki başlığı; yöneticinin eklediği başlık yazıldığı gibi kalır. */
export const resourceTitle = (item) => (i18n.language === 'en' && resourceTitles[item?.title]) || (item?.title ?? '');

export const providerName = (item) => (i18n.language === 'en' && resourceTitles[item?.provider]) || (item?.provider ?? '');

/** Hedef meslek katalogdaysa seçili dildeki adı; kişinin kendi yazdığı ad değişmez. */
export function roleTitle(title) {
  const key = searchKey(title).trim();
  const role = key && roleCatalog.roles.find((item) => searchKey(item.tr) === key || searchKey(item.en) === key);
  return role ? role[i18n.language === 'en' ? 'en' : 'tr'] : title ?? '';
}

/** Kayıtta her zaman katalogdaki Türkçe ad tutulur; eşleştirme bu ada göre yapılır. */
export function storedRoleTitle(title) {
  const key = searchKey(title).trim();
  return roleCatalog.roles.find((item) => key && (searchKey(item.tr) === key || searchKey(item.en) === key))?.tr ?? title;
}

/** Arama için: iki dildeki adın sadeleştirilmiş hali. "iş" ve "is" aynı sonucu bulur. */
export function searchKey(...values) {
  return values.filter(Boolean).join(' ').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
}
