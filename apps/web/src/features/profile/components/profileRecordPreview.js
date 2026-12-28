import i18n from '../../../i18n.js';

export const PROFILE_OVERVIEW_LIMIT = 3;

export function visibleProfileRecords(items, limit) {
  return limit == null ? items : items.slice(0, limit);
}

// En yeni başlangıç tarihi üstte; tarihi olmayanlar sonda. Eşitlikte mevcut sıra korunur.
export function sortRecentFirst(items, key = 'startDate') {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const left = a.item[key] || '';
      const right = b.item[key] || '';
      if (left === right) {
        return a.index - b.index;
      }
      if (!left) {
        return 1;
      }
      if (!right) {
        return -1;
      }
      return left < right ? 1 : -1;
    })
    .map(({ item }) => item);
}

/** "2024-05-01" → "Mayıs 2024" / "May 2024"; tarih yoksa verilen metin. */
export function formatMonth(value, emptyText = i18n.language === 'en' ? 'Present' : 'Devam ediyor') {
  if (!value) return emptyText;
  return new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-US' : 'tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
}
