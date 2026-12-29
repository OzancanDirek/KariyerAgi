import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { useEffect } from 'react';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Download, ExternalLink, FileText, Mail, MessageCircleQuestion, Phone, X } from 'lucide-react';
import { Avatar, alertBox, btnOutline, btnPrimary, btnSmall, stagePill, stageTone } from './employerUi.jsx';
import { matchVerdicts } from './matchVerdicts.js';
import { L, agoText, candidateName, canReject, isClosed, moveLabel, nextStage, stageName, stages } from './recruitment.js';

const card = 'rounded-md border border-line-strong bg-surface p-5 sm:p-6';
const verdictOrder = ['matched', 'partial', 'not_found', 'cannot_determine'];

function StageTrack({ status }) {
  const current = stages.indexOf(status);
  return <ol className="grid grid-cols-4" aria-label={i18n.t('Başvuru durumu')}>{stages.map((key, index) => {
    const done = index < current;
    const active = index === current;
    return <li key={key} aria-current={active ? 'step' : undefined} className="relative">
      {index < stages.length - 1 && <span aria-hidden="true" className={`absolute inset-x-0 top-[11px] h-0.5 ${done ? 'bg-ink' : 'bg-line-strong'}`} />}
      <span aria-hidden="true" className={`relative flex size-6 items-center justify-center ring-4 ring-surface ${done ? 'rounded-full bg-ink text-white' : active ? 'bg-accent' : 'rounded-full border-2 border-line-strong bg-surface'}`}>{done && <Check size={14} strokeWidth={3} />}</span>
      <span className={`mt-2 block pr-2 text-sm leading-5 ${active ? 'font-semibold text-ink' : done ? 'text-ink' : 'text-soft'}`}>{stageName(key)}</span>
    </li>;
  })}</ol>;
}

function MatchResult({ match }) {
  const verdicts = matchVerdicts();
  const rows = [...match.evidence].sort((left, right) => verdictOrder.indexOf(left.verdict) - verdictOrder.indexOf(right.verdict) || right.weight - left.weight);
  const score = Math.min(100, Math.max(0, Number(match.score) || 0));
  return <>
    <div className="mt-4 flex flex-wrap items-end gap-x-7 gap-y-4">
      <p className={`font-display text-6xl font-semibold leading-none tabular-nums ${score >= 70 ? 'text-ok' : 'text-ink'}`}>%{score}</p>
      <div className="min-w-56 flex-1">
        <div aria-hidden="true" className="flex h-4 gap-0.5 overflow-hidden rounded-sm">{rows.map((row, index) => <span key={`${row.title}-${index}`} title={row.title} className={(verdicts[row.verdict] ?? verdicts.cannot_determine).fill} style={{ flexGrow: row.weight || 1, flexBasis: 0 }} />)}</div>
        <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">{verdictOrder.filter((key) => rows.some((row) => row.verdict === key)).map((key) => <span key={key} className="inline-flex items-center gap-2"><span aria-hidden="true" className={`size-2.5 ${verdicts[key].fill}`} />{rows.filter((row) => row.verdict === key).length} {verdicts[key].label.toLocaleLowerCase(i18n.language === 'en' ? 'en' : 'tr').replace('cv', 'CV')}</span>)}</p>
      </div>
    </div>
    <ul className="mt-6 divide-y divide-line border-y border-line">{rows.map((row, index) => {
      const verdict = verdicts[row.verdict] ?? verdicts.cannot_determine;
      return <li key={`${row.title}-${index}`}><details className="group">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-2 hover:bg-wash [&::-webkit-details-marker]:hidden"><verdict.Icon size={22} className={`shrink-0 ${verdict.text}`} aria-hidden="true" />
          <span className="min-w-0 flex-1 text-base font-semibold text-ink">{row.title}{row.required && <span className="ml-2 text-sm font-normal text-soft">{L('gerekli', 'required')}</span>}</span>
          <span className={`text-sm font-semibold ${verdict.text}`}>{verdict.label}</span><ChevronRight size={18} className="shrink-0 text-soft transition-transform group-open:rotate-90" aria-hidden="true" /></summary>
        <p className="pb-4 pl-[34px] pr-6 text-base leading-7 text-muted">{row.evidence || i18n.t('CV’de bu ölçüt için açıklayıcı kanıt bulunamadı.')}</p>
      </details></li>;
    })}</ul>
  </>;
}

function mailLink(detail, application) {
  if (!detail?.email) return null;
  if (application.status !== 'mulakat') return `mailto:${detail.email}`;
  const subject = L(`${application.jobTitle} başvurunuz: mülakat daveti`, `Your ${application.jobTitle} application: interview invitation`);
  const body = L(`Merhaba ${candidateName(application)},\n\n${application.jobTitle} pozisyonuna başvurduğunuz için teşekkür ederiz. Sizi bir görüşmeye davet etmek istiyoruz.\n\nTarih ve saat: \nYer veya bağlantı: \n\nSize uygun değilse başka bir zaman önerebilirsiniz.\n\nİyi günler`, `Hello ${candidateName(application)},\n\nThank you for applying for the ${application.jobTitle} position. We would like to invite you to an interview.\n\nDate and time: \nPlace or link: \n\nIf this does not suit you, please suggest another time.\n\nKind regards`);
  return `mailto:${detail.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function CandidateDetail({ application, detail, error, onRetry, notices, position, total, onBack, onPrevious, onNext, match, matchBusy, matchError, onEvaluate, criteria, criteriaLoading, criteriaError, onOpenCriteria, cvLoading, onLoadCv, onDownloadCv, saving, onMove }) {
  const name = detail?.candidateName?.trim() || candidateName(application);
  const forward = nextStage[application.status];
  const closed = isClosed(application.status);
  const mail = mailLink(detail, application);
  const links = detail ? [['LinkedIn', detail.linkedInUrl], ['GitHub', detail.gitHubUrl], [L('Portfolyo', 'Portfolio'), detail.portfolioUrl]].filter(([, url]) => /^https:\/\//i.test(url || '')) : [];
  const toAsk = !closed && match ? match.evidence.filter((row) => row.verdict !== 'matched').sort((left, right) => Number(right.required) - Number(left.required) || right.weight - left.weight).slice(0, 4) : [];
  const step = 'flex size-11 items-center justify-center rounded-md border border-line-strong bg-surface text-ink hover:bg-wash disabled:opacity-35';
  return <article aria-labelledby="applicant-title">
    <div className="flex items-center justify-between gap-3">
      <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-link hover:text-ink"><ArrowLeft size={18} aria-hidden="true" />{L('Adaylara dön', 'Back to candidates')}</button>
      {position >= 0 && total > 1 && <div className="flex items-center gap-2"><button type="button" disabled={!onPrevious} onClick={onPrevious ?? undefined} aria-label={L('Önceki aday', 'Previous candidate')} className={step}><ChevronLeft size={20} aria-hidden="true" /></button><span className="min-w-14 text-center text-base tabular-nums text-muted">{position + 1} / {total}</span><button type="button" disabled={!onNext} onClick={onNext ?? undefined} aria-label={L('Sonraki aday', 'Next candidate')} className={step}><ChevronRight size={20} aria-hidden="true" /></button></div>}
    </div>
    <div className="mt-4">{notices}</div>
    <header className={card}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-4"><Avatar name={name} size="lg" />
        <div className="min-w-0 flex-1 basis-56"><h1 id="applicant-title" className="font-display text-3xl font-semibold leading-tight text-ink [overflow-wrap:anywhere]">{name}</h1>
          {detail && (detail.title || detail.location) && <p className="mt-1 text-base text-muted">{[detail.title, detail.location].filter(Boolean).join(', ')}</p>}
          <p className="mt-1 text-base text-muted">{L('Başvurduğu ilan:', 'Applied for:')} <strong className="font-semibold text-ink">{application.jobTitle}</strong>, {agoText(application.createdAt).toLocaleLowerCase(i18n.language === 'en' ? 'en' : 'tr')}</p></div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">{forward && <button type="button" disabled={saving} onClick={() => onMove(forward)} className={`${btnPrimary} min-h-12 flex-1 sm:flex-none`}>{saving ? L('Kaydediliyor...', 'Saving...') : moveLabel(application.status)}</button>}{canReject(application.status) && <button type="button" disabled={saving} onClick={() => onMove('reddedildi')} className={`${btnOutline} min-h-12 text-danger`}>{i18n.t('Reddet')}</button>}{closed && <span className={`${stagePill} ${stageTone[application.status]}`}>{stageName(application.status)}</span>}</div>
      </div>
      {!closed && <div className="mt-6 border-t border-line pt-6"><StageTrack status={application.status} /></div>}
    </header>
    {error && <div role="alert" className={`${alertBox} mt-4 flex flex-wrap items-center justify-between gap-3`}><span>{error}</span>{!detail && <button type="button" onClick={onRetry} className={btnSmall}>{i18n.t('Yeniden dene')}</button>}</div>}
    {!detail ? !error && <PathoraLoader message={i18n.t('Aday bilgileri yükleniyor…')} /> : <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
      <aside className="space-y-4 lg:order-2">
        <section className={card}>
          <h2 className="sr-only">{i18n.t('Başvuru CV’si')}</h2>
          <p className="flex items-center gap-3 text-base text-ink"><FileText size={22} className="shrink-0 text-soft" aria-hidden="true" /><span className="min-w-0 font-semibold [overflow-wrap:anywhere]">{detail.cvFileName || i18n.t('Bu başvuruya CV eklenmedi.')}</span></p>
          {detail.cvFileName && <div className="mt-4 flex gap-2">{detail.cvContentType === 'application/pdf' && <button type="button" disabled={cvLoading} onClick={onLoadCv} className={`${btnPrimary} flex-1`}>{cvLoading ? i18n.t('Açılıyor...') : L('CV’yi aç', 'Open CV')}</button>}<button type="button" disabled={cvLoading} onClick={onDownloadCv} aria-label={L('CV’yi indir', 'Download CV')} className={btnOutline}><Download size={18} aria-hidden="true" />{detail.cvContentType !== 'application/pdf' && i18n.t('İndir')}</button></div>}
        </section>
        <section className={card}><h2 className="font-display text-xl font-semibold text-ink">{i18n.t('İletişim')}</h2>
          <div className="mt-3 space-y-2">{mail && <a href={mail} className={`${application.status === 'mulakat' ? btnPrimary : btnOutline} w-full`}><Mail size={18} aria-hidden="true" />{application.status === 'mulakat' ? L('Mülakat daveti yaz', 'Write interview invite') : L('E-posta yaz', 'Send e-mail')}</a>}{detail.phone && <a href={`tel:${detail.phone}`} className={`${btnOutline} w-full tabular-nums`}><Phone size={18} aria-hidden="true" />{detail.phone}</a>}{!detail.email && !detail.phone && <p className="text-base text-soft">{i18n.t('İletişim bilgisi bulunmuyor.')}</p>}</div>
          {detail.email && <p className="mt-3 break-all text-sm text-muted">{detail.email}</p>}
          {links.length > 0 && <div className="mt-3 flex flex-wrap gap-x-5 border-t border-line pt-2">{links.map(([text, url]) => <a key={text} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-base font-semibold text-link hover:underline">{text}<ExternalLink size={15} aria-hidden="true" /></a>)}</div>}</section>
      </aside>
      <div className="min-w-0 space-y-4 lg:order-1">
        <section className={card}><h2 className="font-display text-2xl font-semibold text-ink">{L('İlana ne kadar uyuyor?', 'How well does the CV match?')}</h2>
          {match ? <MatchResult match={match} /> : <>
            <p className="mt-2 text-base leading-7 text-muted">{!detail.cvFileName ? L('CV eklenmediği için puanlanamıyor.', 'No CV attached, so there is no score.') : criteriaLoading ? i18n.t('İlan ölçütleri yükleniyor...') : criteriaError ? i18n.t('İlan ölçütleri yüklenemedi. Yeniden deneyin.') : matchError ? i18n.t('Uyum sonucu yüklenemedi. Yeniden deneyin.') : criteria?.version ? L('CV, bu ilan için belirlediğin ölçütlerle karşılaştırılır.', 'The CV is compared with the criteria you set for this job.') : L('Önce bu ilanda neye bakılacağını belirle. Sonra CV’ler puanlanır.', 'First decide what matters for this job. Then CVs can be scored.')}</p>
            {detail.cvFileName && !criteriaLoading && !criteriaError && !matchError && <button type="button" disabled={matchBusy} onClick={criteria?.version ? onEvaluate : onOpenCriteria} className={`${btnPrimary} mt-4`}>{criteria?.version ? matchBusy ? i18n.t('Değerlendiriliyor...') : L('CV’yi puanla', 'Score the CV') : L('Ölçütleri belirle', 'Set criteria')}</button>}
          </>}
          {match && <p className="mt-4 text-sm leading-6 text-soft">{L('Puan yalnızca CV’de yazanlara bakar. Yazmaması bilmediği anlamına gelmez; karar senindir.', 'The score only looks at what is in the CV. Missing does not mean unable; the decision is yours.')}</p>}</section>
        {toAsk.length > 0 && <section className={card}><h2 className="flex items-center gap-2.5 font-display text-2xl font-semibold text-ink"><MessageCircleQuestion size={24} aria-hidden="true" />{L('Görüşmede bunları sor', 'Ask about these')}</h2>
          <p className="mt-1 text-base text-muted">{L('CV’den net anlaşılmayan konular:', 'Not clear from the CV:')}</p>
          <ul className="mt-3 flex flex-wrap gap-2">{toAsk.map((row) => <li key={row.title} className="rounded-md bg-wash px-3.5 py-2 text-base font-semibold text-ink">{row.title}</li>)}</ul></section>}
        {detail.coverLetter && <section className={card}><h2 className="font-display text-2xl font-semibold text-ink">{i18n.t('Ön yazı')}</h2><p className="mt-2 max-w-[70ch] whitespace-pre-wrap text-base leading-7 text-ink [overflow-wrap:anywhere]">{detail.coverLetter}</p></section>}
        {detail.summary && <section className={card}><h2 className="font-display text-2xl font-semibold text-ink">{i18n.t('Hakkında')}</h2><p className="mt-2 max-w-[70ch] whitespace-pre-wrap text-base leading-7 text-ink [overflow-wrap:anywhere]">{detail.summary}</p></section>}
      </div>
    </div>}
  </article>;
}

export function CvPreviewDialog({ url, fileName, onDownload, onClose }) {
  useEffect(() => {
    const onKey = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/85 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { onClose(); } }}>
    <section role="dialog" aria-modal="true" aria-labelledby="cv-preview-title" className="flex h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-md border border-line-strong bg-surface">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line-strong px-5 py-3 sm:px-7"><h2 id="cv-preview-title" className="min-w-0 truncate font-display text-xl font-semibold text-ink">{fileName}</h2><div className="flex shrink-0 items-center gap-2"><button type="button" onClick={onDownload} className={btnSmall}><Download size={16} aria-hidden="true" /> <span className="hidden sm:inline">{i18n.t("İndir")}</span></button><button type="button" aria-label={i18n.t("CV önizlemesini kapat")} onClick={onClose} className="flex size-11 items-center justify-center rounded-md text-muted hover:bg-wash hover:text-ink"><X size={22} aria-hidden="true" /></button></div></header>
      <iframe title={L(`${fileName} önizlemesi`, `Preview of ${fileName}`)} src={url} className="min-h-0 w-full flex-1 bg-wash" />
    </section>
  </div>;
}
