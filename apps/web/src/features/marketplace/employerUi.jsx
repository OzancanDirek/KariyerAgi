// Yönetici ekranlarının ortak sınıfları. İşveren ekranları hireUi.jsx ve design.css kullanır.
export const field = 'mt-2 min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-base font-normal text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink disabled:bg-wash disabled:text-muted';
export const label = 'block text-sm font-semibold text-ink';
export const btnPrimary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:opacity-50';
export const btnOutline = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface px-4 text-base font-semibold text-ink hover:bg-wash disabled:opacity-50';
export const btnSmall = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 text-sm font-semibold text-ink hover:bg-wash disabled:opacity-50';
export const alertBox = 'rounded-md border border-danger/40 bg-danger-bg p-4 text-base text-danger';
export const noticeBox = 'rounded-md border border-ok/40 bg-ok-bg p-4 text-base text-ok';
export const warnBox = 'rounded-md border border-accent/60 bg-wash p-4 text-base text-ink';

export function CompanyMark({ name, large = false }) {
  const letter = (name || '?').trim().charAt(0).toLocaleUpperCase('tr-TR');
  return <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-md bg-wash font-display font-semibold text-ink ${large ? 'size-14 text-2xl' : 'size-11 text-lg'}`}>{letter}</span>;
}

// Durum işareti: küçük kare + yazı. Renk tek başına anlam taşımaz.
export function Mark({ tone, children }) {
  return <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink"><span aria-hidden="true" className={`size-2.5 shrink-0 ${tone}`} />{children}</span>;
}
