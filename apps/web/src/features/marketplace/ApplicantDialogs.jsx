import i18n from '../../i18n.js';
import { ArrowLeft, Check, CheckCircle2, CircleHelp, Download, ExternalLink, FileText, Mail, MinusCircle, Phone, SearchX, X } from 'lucide-react';
import { Avatar, alertBox, btnOutline, btnPrimary, btnSmall, stagePill, stageTone } from './employerUi.jsx';

const matchVerdicts = {
  matched: { label: 'Eşleşiyor', Icon: CheckCircle2, text: 'text-ok', dot: 'bg-ok' },
  partial: { label: 'Kısmen eşleşiyor', Icon: MinusCircle, text: 'text-accent-ink', dot: 'bg-accent' },
  not_found: { label: 'CV’de kanıt yok', Icon: SearchX, text: 'text-danger', dot: 'bg-danger' },
  cannot_determine: { label: 'Belirlenemedi', Icon: CircleHelp, text: 'text-muted', dot: 'bg-soft' },
};
const route = ['gonderildi', 'inceleniyor', 'mulakat', 'teklif'];
const stageNames = { gonderildi: 'Yeni başvuru', inceleniyor: 'İnceleniyor', mulakat: 'Mülakat aşamasında', teklif: 'Teklif aşaması', reddedildi: 'Reddedildi', geri_cekildi: 'Geri çekildi' };
const nextStage = { gonderildi: 'inceleniyor', inceleniyor: 'mulakat', mulakat: 'teklif' };
const card = 'rounded-lg border border-line-strong bg-surface p-5 sm:p-6';

function Stepper({ status }) {
  const closed = status === 'reddedildi' || status === 'geri_cekildi';
  const current = route.indexOf(status);
  return <ol className="grid grid-cols-4 gap-2" aria-label={i18n.t("Başvuru durumu")}>{route.map((key, index) => {
    const done = !closed && index < current;
    const active = !closed && index === current;
    return <li key={key} className="min-w-0">
      <div className="flex items-center gap-2"><span className={`flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${done ? 'border-ink bg-ink text-white' : active ? 'border-accent bg-accent text-ink' : 'border-line-strong bg-surface text-soft'}`}>{done ? <Check size={16} aria-hidden="true" /> : index + 1}</span><span aria-hidden="true" className={`h-0.5 flex-1 ${index === route.length - 1 ? 'hidden' : done ? 'bg-ink' : 'bg-line-strong'}`} /></div>
      <p className={`mt-2 text-sm leading-5 ${active ? 'font-semibold text-ink' : done ? 'text-ink' : 'text-soft'}`}>{i18n.t(stageNames[key])}</p>
    </li>;
  })}</ol>;
}

function MatchResult({ match, criteria }) {
  const requiredByTitle = new Map(criteria?.criteria.map((criterion) => [criterion.title, criterion.required]) ?? []);
  const score = Math.min(100, Math.max(0, Number(match.score) || 0));
  const counts = match.evidence.reduce((acc, item) => ({ ...acc, [item.verdict]: (acc[item.verdict] ?? 0) + 1 }), {});
  return <div className="mt-5">
    <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
      <div><p className="font-display text-6xl font-semibold leading-none tabular-nums text-ink">%{score}</p><p className="mt-1 text-sm text-soft">{i18n.t("Genel ilan uyumu")}</p></div>
      <div className="min-w-56 flex-1"><div role="progressbar" aria-label={i18n.t("İlan uyumu")} aria-valuenow={score} aria-valuemin={0} aria-valuemax={100} className="h-3 overflow-hidden rounded-sm bg-wash"><div className={`h-full ${score >= 70 ? 'bg-ok' : 'bg-accent'}`} style={{ width: `${score}%` }} /></div>
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">{Object.entries(matchVerdicts).filter(([key]) => counts[key]).map(([key, verdict]) => <span key={key} className="inline-flex items-center gap-2"><span aria-hidden="true" className={`size-2.5 ${verdict.dot}`} />{counts[key]} {i18n.t(verdict.label)}</span>)}</p></div>
    </div>
    <ul className="mt-6 divide-y divide-line border-t border-line">{match.evidence.map((item, index) => {
      const verdict = matchVerdicts[item.verdict] ?? matchVerdicts.cannot_determine;
      const VerdictIcon = verdict.Icon;
      return <li key={`${item.title}-${index}`} className="grid gap-x-4 gap-y-1 py-4 sm:grid-cols-[28px_minmax(0,1fr)]">
        <VerdictIcon size={22} className={`hidden sm:block ${verdict.text}`} aria-hidden="true" />
        <div><div className="flex flex-wrap items-baseline justify-between gap-x-4"><h5 className="text-base font-semibold text-ink">{item.title}</h5><span className={`text-sm font-semibold ${verdict.text}`}>{i18n.t(verdict.label)}</span></div>
          <p className="text-sm text-soft">{item.weight} {i18n.t("puan ağırlık")} · {requiredByTitle.get(item.title) ? i18n.t("Temel ölçüt") : i18n.t('Tercih')}</p>
          <p className="mt-2 text-base leading-7 text-muted">{item.evidence || i18n.t("CV’de bu ölçüt için açıklayıcı kanıt bulunamadı.")}</p></div>
      </li>;
    })}</ul>
  </div>;
}

export function ApplicantPanel({ application, detail, loading, error, cvLoading, onLoadCv, onDownloadCv, onBack, match, matchBusy, matchError, onEvaluate, criteriaReady, criteriaLoading, criteriaError, criteria, saving, onStatusChange }) {
  const name = detail?.candidateName || application.candidateName?.trim() || i18n.t('Aday');
  const forward = nextStage[application.status];
  const canReject = ['gonderildi', 'inceleniyor', 'mulakat'].includes(application.status);
  const links = detail ? [['LinkedIn', detail.linkedInUrl], ['GitHub', detail.gitHubUrl], ['Portfolyo', detail.portfolioUrl]].filter(([, url]) => /^https:\/\//i.test(url || '')) : [];
  return <section aria-labelledby="applicant-title" className="min-w-0">
    <button type="button" onClick={onBack} className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-link hover:text-ink lg:hidden"><ArrowLeft size={17} aria-hidden="true" /> {i18n.t("Aday yönetimi")}</button>
    <div className={card}>
      <div className="flex flex-wrap items-start gap-5"><Avatar name={name} size="lg" />
        <div className="min-w-0 flex-1"><h2 id="applicant-title" className="font-display text-3xl font-semibold leading-tight text-ink [overflow-wrap:anywhere]">{name}</h2>
          <p className="mt-1 text-base text-muted">{detail ? `${detail.title || i18n.t('Unvan belirtilmedi')} · ${detail.location || i18n.t('Konum belirtilmedi')}` : application.jobTitle}</p>
          <p className="mt-1 text-sm text-soft">{application.jobTitle}</p></div>
        <span className={`${stagePill} ${stageTone[application.status] ?? stageTone.gonderildi}`}>{i18n.t(stageNames[application.status] ?? application.status)}</span></div>
      <div className="mt-6 border-t border-line pt-6"><Stepper status={application.status} />
        {(forward || canReject) ? <div className="mt-5 flex flex-wrap items-center gap-3">{forward && <button type="button" disabled={saving} onClick={() => onStatusChange(application.id, forward)} className={btnPrimary}>{i18n.t("Sonraki aşamaya al")}: {i18n.t(stageNames[forward])}</button>}{canReject && <button type="button" disabled={saving} onClick={() => onStatusChange(application.id, 'reddedildi')} className="inline-flex min-h-11 items-center rounded-md border border-danger px-4 text-base font-semibold text-danger hover:bg-danger-bg disabled:opacity-50">{i18n.t("Reddet")}</button>}</div>
          : <p className="mt-5 text-base text-muted">{application.status === 'teklif' ? i18n.t("Bu başvuru teklif aşamasında.") : i18n.t(stageNames[application.status] ?? application.status)}</p>}</div>
    </div>
    {error && <p role="alert" className={`${alertBox} mt-4`}>{error}</p>}
    {loading ? <p className="mt-6 text-base text-muted">{i18n.t("Aday bilgileri yükleniyor...")}</p> : detail && <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-4">
        <div className={card}><div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 flex-1 basis-64"><h3 className="font-display text-2xl font-semibold text-ink">{i18n.t("İlan uyumu")}</h3><p className="mt-1 text-sm leading-6 text-soft">{i18n.t("Yalnızca bu başvuruya eklenen CV ve onaylı ilan ölçütleri değerlendirilir. ATS okunabilirlik puanından ayrıdır.")}</p></div>{detail.cvFileName && criteriaReady && !match && !matchError && <button type="button" disabled={matchBusy} onClick={onEvaluate} className={btnPrimary}>{matchBusy ? i18n.t("Değerlendiriliyor...") : i18n.t("CV’yi ölçütlere göre değerlendir")}</button>}</div>
          {match ? <MatchResult match={match} criteria={criteria} /> : <p className="mt-4 text-base text-muted">{criteriaLoading ? i18n.t("İlan ölçütleri yükleniyor...") : criteriaError ? i18n.t("İlan ölçütleri yüklenemedi. Yeniden deneyin.") : matchError ? i18n.t("Uyum sonucu yüklenemedi. Yeniden deneyin.") : criteriaReady ? i18n.t("Henüz değerlendirilmedi.") : i18n.t("Önce ilan ölçütlerini kaydedin.")}</p>}
          <p className="mt-5 border-t border-line pt-3 text-sm leading-6 text-soft">{i18n.t("Bu puan otomatik karar vermez. CV’de kanıt bulunmaması becerinin olmadığı anlamına gelmez.")}</p></div>
        {detail.summary && <div className={card}><h3 className="font-display text-2xl font-semibold text-ink">{i18n.t("Hakkında")}</h3><p className="mt-2 whitespace-pre-wrap text-base leading-7 text-muted">{detail.summary}</p></div>}
        <div className={card}><h3 className="font-display text-2xl font-semibold text-ink">{i18n.t("Ön yazı")}</h3><p className="mt-2 whitespace-pre-wrap text-base leading-7 text-muted">{detail.coverLetter || i18n.t("Ön yazı eklenmedi.")}</p></div>
      </div>
      <aside className="space-y-4">
        <div className={card}><h3 className="font-display text-xl font-semibold text-ink">{i18n.t("Başvuru CV’si")}</h3>
          <p className="mt-2 flex items-start gap-2 text-base text-muted"><FileText size={18} className="mt-1 shrink-0" aria-hidden="true" /><span className="[overflow-wrap:anywhere]">{detail.cvFileName || i18n.t("Bu başvuruya CV eklenmedi.")}</span></p>
          {detail.cvFileName && <div className="mt-4 flex flex-col gap-2">{detail.cvContentType === 'application/pdf' && <button type="button" disabled={cvLoading} onClick={onLoadCv} className={`${btnPrimary} w-full`}>{cvLoading ? i18n.t("Açılıyor...") : i18n.t("CV’yi görüntüle")}</button>}<button type="button" disabled={cvLoading} onClick={onDownloadCv} className={`${btnOutline} w-full`}><Download size={16} aria-hidden="true" /> {i18n.t("İndir")}</button></div>}</div>
        <div className={card}><h3 className="font-display text-xl font-semibold text-ink">{i18n.t("İletişim")}</h3>
          <ul className="mt-3 space-y-2 text-base">{detail.email && <li className="flex items-start gap-2"><Mail size={18} className="mt-1 shrink-0 text-soft" aria-hidden="true" /><a className="break-all font-semibold text-link hover:underline" href={`mailto:${detail.email}`}>{detail.email}</a></li>}{detail.phone && <li className="flex items-start gap-2"><Phone size={18} className="mt-1 shrink-0 text-soft" aria-hidden="true" /><a className="text-ink hover:underline" href={`tel:${detail.phone}`}>{detail.phone}</a></li>}{!detail.email && !detail.phone && <li className="text-soft">{i18n.t("İletişim bilgisi bulunmuyor.")}</li>}</ul>
          {links.length > 0 && <div className="mt-4 flex flex-wrap gap-x-5 border-t border-line pt-3">{links.map(([label, url]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1 text-base font-semibold text-link hover:underline">{label}<ExternalLink size={14} aria-hidden="true" /></a>)}</div>}</div>
      </aside>
    </div>}
  </section>;
}

export function CvPreviewDialog({ url, fileName, onDownload, onClose }) {
  return <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/85 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { onClose(); } }}>
    <section role="dialog" aria-modal="true" aria-labelledby="cv-preview-title" className="flex h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-md border border-line-strong bg-surface">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line-strong px-5 py-3 sm:px-7"><h2 id="cv-preview-title" className="min-w-0 truncate font-display text-xl font-semibold text-ink">{fileName}</h2><div className="flex shrink-0 items-center gap-2"><button type="button" onClick={onDownload} className={btnSmall}><Download size={16} aria-hidden="true" /> <span className="hidden sm:inline">{i18n.t("İndir")}</span></button><button type="button" aria-label={i18n.t("CV önizlemesini kapat")} onClick={onClose} className="flex size-11 items-center justify-center rounded-md text-muted hover:bg-wash hover:text-ink"><X size={22} aria-hidden="true" /></button></div></header>
      <iframe title={`${fileName} önizlemesi`} src={url} className="min-h-0 w-full flex-1 bg-wash" />
    </section>
  </div>;
}
