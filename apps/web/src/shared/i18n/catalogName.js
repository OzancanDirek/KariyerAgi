import i18n from '../../i18n.js';

/** Beceri, kategori veya mesleğin seçili dildeki adı. API İngilizce ad vermediyse çeviri dosyasına bakılır. */
export function catalogName(item) {
  if (!item) return '';
  return i18n.language === 'en' && item.nameEn ? item.nameEn : i18n.t(item.name ?? '');
}

/** Arama için: iki dildeki adın sadeleştirilmiş hali. "iş" ve "is" aynı sonucu bulur. */
export function searchKey(...values) {
  return values.filter(Boolean).join(' ').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
}
