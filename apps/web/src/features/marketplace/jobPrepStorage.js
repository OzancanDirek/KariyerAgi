import { getSavedSession } from '../auth/storage/sessionStorage.js';
import { jobApi } from './jobApi.js';

// Hazırlık adımları hesapta (sunucuda) saklanır; web ve mobil aynı ilerlemeyi görür.
// Tarayıcı kaydı yalnız sunucuya ulaşılamadığında yedektir ve ilk fırsatta hesaba taşınır.
const FIELDS = ['skill', 'learned', 'cv', 'practice', 'applied'];
export const isInternational = (jobId) => String(jobId).startsWith('arbeitnow:');

function storageKey() {
  return `pathora:ilan-hazirlik:${getSavedSession()?.user?.id ?? 'misafir'}`;
}
function readAll() {
  try { return JSON.parse(window.localStorage.getItem(storageKey())) ?? {}; } catch { return {}; }
}
function writeLocal(jobId, value) {
  const all = readAll();
  if (value) all[jobId] = value; else delete all[jobId];
  try { window.localStorage.setItem(storageKey(), JSON.stringify(all)); } catch { /* Depolama kapalıysa adım yalnızca bu ekranda görünür. */ }
}
const pick = (value) => Object.fromEntries(FIELDS.filter((field) => value?.[field] != null).map((field) => [field, value[field]]));

export async function loadPrep(runAuthenticated, jobId) {
  const local = pick(readAll()[jobId]);
  try {
    if (Object.keys(local).length === 0) return await runAuthenticated((token) => jobApi.preparation(token, jobId));
    const moved = await runAuthenticated((token) => jobApi.savePreparation(token, jobId, local));
    writeLocal(jobId, null);
    return moved;
  } catch { return { ...local, unsaved: true }; }
}

export async function savePrep(runAuthenticated, jobId, changes) {
  const waiting = { ...pick(readAll()[jobId]), ...changes };
  try {
    const saved = await runAuthenticated((token) => jobApi.savePreparation(token, jobId, waiting));
    writeLocal(jobId, null);
    return saved;
  } catch {
    writeLocal(jobId, waiting);
    return { ...waiting, unsaved: true };
  }
}
