import { getSavedSession } from '../auth/storage/sessionStorage.js';

// İlana hazırlık adımlarından kullanıcının kendi işaretledikleri bu tarayıcıda tutulur.
// Başvuru ve test sonuçları buraya yazılmaz; onlar her zaman sunucudan okunur.
function storageKey() {
  return `pathora:ilan-hazirlik:${getSavedSession()?.user?.id ?? 'misafir'}`;
}

function readAll() {
  try { return JSON.parse(window.localStorage.getItem(storageKey())) ?? {}; } catch { return {}; }
}

export function readPrep(jobId) {
  return readAll()[jobId] ?? {};
}

export function savePrep(jobId, changes) {
  const all = readAll();
  const next = { ...all[jobId], ...changes };
  try { window.localStorage.setItem(storageKey(), JSON.stringify({ ...all, [jobId]: next })); } catch { /* Depolama kapalıysa adım yalnızca bu oturumda görünür. */ }
  return next;
}
