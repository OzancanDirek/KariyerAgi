// Aday, işveren ve yönetici formlarının ortak kuralları. API aynı kuralları yeniden denetler.
const EARLIEST_YEAR = 1950;

export function isHttpsUrl(value) {
  try {
    const url = new URL(String(value).trim());
    return url.protocol === 'https:' && !url.username && !url.password && /\.[a-z0-9-]{2,}$/i.test(url.hostname) && !/\s/.test(String(value).trim());
  } catch {
    return false;
  }
}

/** Adres verilen sitenin (veya alt alan adının) içinde bir sayfa mı? "linkedin.com.sahte.com" kabul edilmez. */
export function isProfileUrl(value, domain) {
  if (!isHttpsUrl(value)) return false;
  const url = new URL(String(value).trim());
  const host = url.hostname.toLowerCase();
  return (host === domain || host.endsWith(`.${domain}`)) && url.pathname.replace(/\//g, '').length > 0;
}

export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim());
}

/** Tarih "YYYY", "YYYY-AA" veya "YYYY-AA-GG" olabilir. Yalnız ay seçildiyse ("-05") eksiktir. */
export function parsePartialDate(value) {
  const match = /^(\d{4})?(?:-(\d{2}))?(?:-\d{2})?$/.exec(String(value ?? ''));
  return { year: match?.[1] ? Number(match[1]) : null, month: match?.[2] ? Number(match[2]) : null };
}

const monthIndex = (date, fallbackMonth) => date.year * 12 + (date.month ?? fallbackMonth) - 1;

/**
 * Tarih aralığını denetler; hata kodlarını alan adına göre döndürür.
 * endYearsAhead: bitişin bugünden en fazla kaç yıl sonra olabileceği (0 = bugün).
 */
export function dateRangeProblems(startValue, endValue, { endYearsAhead = 0, today = new Date() } = {}) {
  const problems = {};
  const start = parsePartialDate(startValue);
  const end = parsePartialDate(endValue);
  const now = today.getFullYear() * 12 + today.getMonth();
  if (startValue) {
    if (!start.year) problems.start = 'yearMissing';
    else if (start.year < EARLIEST_YEAR) problems.start = 'tooOld';
    else if (monthIndex(start, 1) > now) problems.start = 'startInFuture';
  }
  if (endValue) {
    if (!end.year) problems.end = 'yearMissing';
    else if (end.year < EARLIEST_YEAR) problems.end = 'tooOld';
    else if (monthIndex(end, 1) > now + endYearsAhead * 12) problems.end = endYearsAhead ? 'endTooFar' : 'endInFuture';
  }
  const iso = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const full = (value) => String(value ?? '').length === 10;
  if (!problems.start && full(startValue) && startValue > iso(today)) problems.start = 'startInFuture';
  if (!problems.end && !endYearsAhead && full(endValue) && endValue > iso(today)) problems.end = 'endInFuture';
  if (!problems.start && !problems.end && full(startValue) && full(endValue) && endValue < startValue) problems.end = 'endBeforeStart';
  // Ay bilinmiyorsa en iyimser yorum alınır: "2024" - "2024-03" geçerlidir.
  if (!problems.start && !problems.end && start.year && end.year && monthIndex(end, 12) < monthIndex(start, 1)) problems.end = 'endBeforeStart';
  return problems;
}
