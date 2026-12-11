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
