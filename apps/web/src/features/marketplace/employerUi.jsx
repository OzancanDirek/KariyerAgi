import { stages, stageFill } from './recruitment.js';

// İşveren ekranlarının ortak Pusula sınıfları (şirket, ilanlar, adaylar, pencereler).
export const panel = 'rounded-md border border-line-strong bg-surface';
export const field = 'mt-2 min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-base font-normal text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink disabled:bg-wash disabled:text-muted';
export const label = 'block text-sm font-semibold text-ink';
export const btnPrimary = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:opacity-50';
export const btnOutline = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface px-4 text-base font-semibold text-ink hover:bg-wash disabled:opacity-50';
export const btnSmall = 'inline-flex min-h-10 items-center justify-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 text-sm font-semibold text-ink hover:bg-wash disabled:opacity-50';
export const btnText = 'inline-flex min-h-10 items-center rounded-md px-3 text-sm font-semibold text-link hover:bg-wash hover:text-ink';
export const btnDanger = 'inline-flex min-h-10 items-center rounded-md px-3 text-sm font-semibold text-danger hover:bg-danger-bg disabled:opacity-50';
export const chip = (on) => `inline-flex min-h-10 items-center gap-2 rounded-md border px-3.5 text-sm font-semibold transition-colors ${on ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink hover:bg-wash'}`;
export const chipCount = (on) => `rounded px-1.5 text-[13px] font-semibold tabular-nums ${on ? 'bg-white/20 text-white' : 'bg-wash text-muted'}`;
export const tag = 'inline-flex items-center rounded-md px-2.5 py-1 text-[13px] font-semibold';
export const alertBox = 'rounded-md border border-danger/40 bg-danger-bg p-4 text-base text-danger';
export const noticeBox = 'rounded-md border border-ok/40 bg-ok-bg p-4 text-base text-ok';
export const warnBox = 'rounded-md border border-accent/60 bg-wash p-4 text-base text-ink';
export const modalBackdrop = 'fixed inset-0 z-50 flex items-center justify-center bg-ink/70 px-4 py-6';

// Başvuru aşaması etiketi: renk tek başına anlam taşımaz, metin her zaman yazılı.
export const stageTone = {
  gonderildi: 'bg-stage-1/45 text-ink',
  inceleniyor: 'bg-stage-2/30 text-ink',
  mulakat: 'bg-stage-3 text-white',
  teklif: 'bg-stage-4 text-white',
  reddedildi: 'bg-danger-bg text-danger',
  geri_cekildi: 'bg-wash text-muted',
};

export function CompanyMark({ name, large = false }) {
  const letter = (name || '?').trim().charAt(0).toLocaleUpperCase('tr-TR');
  return <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-md bg-wash font-display font-semibold text-ink ${large ? 'size-14 text-2xl' : 'size-11 text-lg'}`}>{letter}</span>;
}

export const lineField = 'min-h-11 w-full border-0 border-b border-line-strong bg-transparent px-0 py-2 text-base text-ink placeholder:text-soft focus:border-ink focus:outline-none focus:ring-0';
export const rowLink = 'inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-ink underline decoration-line-strong decoration-2 underline-offset-4 hover:decoration-ink disabled:opacity-50';
export const rowLinkQuiet = 'inline-flex min-h-10 items-center text-sm font-semibold text-muted hover:text-ink';
export const rowLinkDanger = 'inline-flex min-h-10 items-center text-sm font-semibold text-danger hover:underline underline-offset-4';

// Aşama/durum işareti: küçük kare + yazı. Renk tek başına anlam taşımaz.
export const markTone = {
  gonderildi: 'bg-accent', inceleniyor: 'bg-link', mulakat: 'bg-ok', teklif: 'bg-ok',
  reddedildi: 'bg-danger', geri_cekildi: 'bg-soft',
  yayinda: 'bg-ok', taslak: 'bg-accent', kapali: 'bg-soft',
  onaylandi: 'bg-ok', beklemede: 'bg-accent',
};
export function Mark({ tone, children }) {
  return <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink"><span aria-hidden="true" className={`size-2.5 shrink-0 ${tone}`} />{children}</span>;
}

// Rota çizgisi: her durak bir çizgi parçası, üstünde kare işaret ve büyük sayı.
export function Ruler({ items, label }) {
  return <ol aria-label={label} className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">{items.map((item) => {
    const body = <>
      <span aria-hidden="true" className={`absolute -top-[6px] left-0 size-2.5 ${item.active ? 'bg-accent' : 'bg-ink'}`} />
      <span className="block font-display text-5xl font-semibold leading-none tabular-nums text-ink">{item.count}</span>
      <span className={`mt-2 block text-base ${item.active ? 'font-semibold text-ink' : 'text-muted'}`}>{item.label}</span>
    </>;
    const cls = `relative block w-full border-t-2 pt-5 pb-3 text-left ${item.active ? 'border-ink' : 'border-line-strong'}`;
    return <li key={item.key}>{item.onClick
      ? <button type="button" aria-pressed={item.active} onClick={item.onClick} className={`${cls} hover:border-ink`}>{body}</button>
      : <div className={cls}>{body}</div>}</li>;
  })}</ol>;
}

const avatarTones = ['bg-[#4A6B6B] text-white', 'bg-link text-white', 'bg-ok text-white', 'bg-[#5B6675] text-white'];
const avatarSizes = { lg: 'size-16 text-xl', md: 'size-12 text-base', sm: 'size-10 text-sm' };
export function Avatar({ name, size = 'md', className = '' }) {
  const text = (name || '?').trim() || '?';
  const words = text.split(/\s+/);
  const initials = `${words[0][0]}${words.length > 1 ? words.at(-1)[0] : ''}`.toLocaleUpperCase('tr-TR');
  const tone = avatarTones[[...text].reduce((sum, char) => sum + char.charCodeAt(0), 0) % avatarTones.length];
  return <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${tone} ${avatarSizes[size]} ${className}`}>{initials}</span>;
}
export const stagePill = 'inline-flex items-center rounded-md px-2.5 py-1 text-[13px] font-semibold';

// Puan: sayı + kısa çubuk. 70 ve üstü yeşil; anlamı sayı taşır.
export function ScoreMeter({ score, wide = false }) {
  const value = Math.min(100, Math.max(0, Number(score) || 0));
  return <span className="inline-flex items-center gap-2">
    <span aria-hidden="true" className={`h-1.5 overflow-hidden rounded-sm bg-wash ${wide ? 'w-24' : 'w-12'}`}><span className={`block h-full ${value >= 70 ? 'bg-ok' : 'bg-stage-2'}`} style={{ width: `${value}%` }} /></span>
    <span className={`text-base font-semibold tabular-nums ${value >= 70 ? 'text-ok' : 'text-ink'}`}>%{value}</span>
  </span>;
}

// Bir ilanın adayları hangi aşamada duruyor: tek satırlık oranlı çubuk.
export function StageBar({ counts, label: text }) {
  const total = stages.reduce((sum, key) => sum + (counts[key] ?? 0), 0);
  return <div role="img" aria-label={text} className="flex h-3 w-full gap-0.5 overflow-hidden rounded-sm bg-wash">{total > 0 && stages.filter((key) => counts[key]).map((key) => <span key={key} className={stageFill[key]} style={{ flexGrow: counts[key], flexBasis: 0, minWidth: 6 }} />)}</div>;
}
