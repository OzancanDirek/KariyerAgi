import i18n from '../../i18n.js';
import { CheckCircle2, CircleHelp, Download, ExternalLink, MinusCircle, SearchX, X } from 'lucide-react';

const matchVerdicts = {
  matched: { label: 'Eşleşiyor', Icon: CheckCircle2, classes: 'border-ok/40 bg-ok-bg text-ok', accent: 'border-l-emerald-400' },
  partial: { label: 'Kısmen eşleşiyor', Icon: MinusCircle, classes: 'border-amber-200 bg-amber-50 text-amber-800', accent: 'border-l-amber-400' },
  not_found: { label: 'CV’de kanıt yok', Icon: SearchX, classes: 'border-rose-200 bg-rose-50 text-rose-800', accent: 'border-l-rose-400' },
  cannot_determine: { label: 'Belirlenemedi', Icon: CircleHelp, classes: 'border-line bg-wash text-ink', accent: 'border-l-slate-300' },
};

function MatchResult({ match, criteria }) {
  const requiredByTitle = new Map(criteria?.criteria.map((criterion) => [criterion.title, criterion.required]) ?? []);
  const score = Math.min(100, Math.max(0, Number(match.score) || 0));

  return <div className="mt-5 space-y-5">
    <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs font-bold text-soft">{i18n.t("Genel ilan uyumu")}</p><p className="mt-1 text-4xl font-bold tracking-tight text-ink">%{score}</p></div>
        <span className="rounded-full border border-line bg-ok-bg px-3 py-1.5 text-xs font-semibold text-ok">{i18n.t("İnceleme desteği")}</span>
      </div>
      <div role="progressbar" aria-label={i18n.t("İlan uyumu")} aria-valuenow={score} aria-valuemin={0} aria-valuemax={100} className="mt-5 h-2.5 overflow-hidden rounded-full bg-wash"><div className="h-full rounded-full bg-ok" style={{ width: `${score}%` }} /></div>
      <p className="mt-3 text-xs leading-5 text-soft">{i18n.t("CV’deki kanıtlar, ilan için kaydedilen ölçütlerle karşılaştırıldı.")}</p>
    </div>
    <div>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2"><h4 className="font-bold text-ink">{i18n.t("Ölçütlere göre değerlendirme")}</h4><span className="text-xs text-soft">{match.evidence.length} {i18n.t("ölçüt")}</span></div>
      <div className="space-y-3">{match.evidence.map((item, index) => {
        const verdict = matchVerdicts[item.verdict] ?? matchVerdicts.cannot_determine;
        const VerdictIcon = verdict.Icon;
        return <article key={`${item.title}-${index}`} className={`rounded-xl border border-l-4 border-line bg-surface p-4 sm:p-5 ${verdict.accent}`}>
          <div className="flex flex-wrap items-start justify-between gap-3"><h5 className="min-w-0 flex-1 font-semibold leading-6 text-ink">{item.title}</h5><span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${verdict.classes}`}><VerdictIcon size={14} aria-hidden="true" />{i18n.t(verdict.label)}</span></div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs"><span className="rounded-md bg-wash px-2.5 py-1 font-semibold text-muted">{item.weight} {i18n.t("puan ağırlık")}</span><span className="rounded-md bg-wash px-2.5 py-1 text-muted">{requiredByTitle.get(item.title) ? i18n.t("Temel ölçüt") : i18n.t('Tercih')}</span></div>
          <p className="mt-3 border-t border-line pt-3 text-sm leading-6 text-muted">{item.evidence || i18n.t("CV’de bu ölçüt için açıklayıcı kanıt bulunamadı.")}</p>
        </article>;
      })}</div>
    </div>
  </div>;
}

export function ApplicantDialog({ detail, loading, error, cvLoading, onLoadCv, onDownloadCv, onClose, match, matchBusy, matchError, onEvaluate, criteriaReady, criteriaLoading, criteriaError, criteria }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 px-4 py-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { onClose(); } }}>
    <section role="dialog" aria-modal="true" aria-labelledby="applicant-title" className="max-h-full w-full max-w-4xl overflow-y-auto rounded-md bg-surface ">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface px-6 py-5 sm:px-8"><div><h2 id="applicant-title" className="mt-1 text-2xl font-bold text-ink">{detail?.candidateName || i18n.t("Başvuru detayı")}</h2></div><button type="button" aria-label={i18n.t("Kapat")} onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-wash"><X size={22} /></button></div>
      {error && <p role="alert" className="mx-6 mt-5 rounded-xl bg-danger-bg p-4 text-danger">{error}</p>}
      {loading ? <p className="p-8 text-soft">{i18n.t("Aday bilgileri yükleniyor...")}</p> : detail && <div className="space-y-6 p-6 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2"><div><p className="text-xs font-semibold text-soft">{i18n.t("Pozisyon ve konum")}</p><p className="mt-1 font-semibold text-ink">{detail.title || i18n.t('Unvan belirtilmedi')}</p><p className="text-sm text-muted">{detail.location || i18n.t('Konum belirtilmedi')}</p></div><div><p className="text-xs font-semibold text-soft">{i18n.t("İletişim")}</p>{detail.email && <a className="mt-1 block break-all font-semibold text-link" href={`mailto:${detail.email}`}>{detail.email}</a>}{detail.phone && <a className="block text-sm text-muted" href={`tel:${detail.phone}`}>{detail.phone}</a>}{!detail.email && !detail.phone && <p className="mt-1 text-sm text-soft">{i18n.t("İletişim bilgisi bulunmuyor.")}</p>}</div></div>
        {detail.summary && <div><h3 className="font-bold text-ink">{i18n.t("Hakkında")}</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">{detail.summary}</p></div>}
        <div><h3 className="font-bold text-ink">{i18n.t("Ön yazı")}</h3><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-muted">{detail.coverLetter || i18n.t("Ön yazı eklenmedi.")}</p></div>
        {(detail.linkedInUrl || detail.gitHubUrl || detail.portfolioUrl) && <div className="flex flex-wrap gap-3">{[['LinkedIn', detail.linkedInUrl], ['GitHub', detail.gitHubUrl], ['Portfolyo', detail.portfolioUrl]].filter(([, url]) => /^https:\/\//i.test(url || '')).map(([label, url]) => <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-link">{label}<ExternalLink size={14} /></a>)}</div>}
        <div className="rounded-2xl border border-line bg-surface p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold text-ink">{i18n.t("İlan uyumu")}</h3><p className="mt-1 text-sm text-soft">{i18n.t("Yalnızca bu başvuruya eklenen CV ve onaylı ilan ölçütleri değerlendirilir. ATS okunabilirlik puanından ayrıdır.")}</p></div>{detail.cvFileName && criteriaReady && !match && !matchError && <button type="button" disabled={matchBusy} onClick={onEvaluate} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{matchBusy ? i18n.t("Değerlendiriliyor...") : i18n.t("CV’yi ölçütlere göre değerlendir")}</button>}</div>
          {match ? <MatchResult match={match} criteria={criteria} /> : <p className="mt-3 text-sm text-soft">{criteriaLoading ? i18n.t("İlan ölçütleri yükleniyor...") : criteriaError ? i18n.t("İlan ölçütleri yüklenemedi. Yeniden deneyin.") : matchError ? i18n.t("Uyum sonucu yüklenemedi. Yeniden deneyin.") : criteriaReady ? i18n.t("Henüz değerlendirilmedi.") : i18n.t("Önce ilan ölçütlerini kaydedin.")}</p>}
          <p className="mt-3 text-xs text-soft">{i18n.t("Bu puan otomatik karar vermez. CV’de kanıt bulunmaması becerinin olmadığı anlamına gelmez.")}</p></div>
        <div className="rounded-2xl border border-line bg-surface p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-bold text-ink">{i18n.t("Başvuru CV’si")}</h3><p className="mt-1 text-sm text-soft">{detail.cvFileName || i18n.t("Bu başvuruya CV eklenmedi.")}</p></div>{detail.cvFileName && <div className="flex gap-2">{detail.cvContentType === 'application/pdf' && <button type="button" disabled={cvLoading} onClick={onLoadCv} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{cvLoading ? i18n.t("Açılıyor...") : i18n.t("CV’yi görüntüle")}</button>}<button type="button" disabled={cvLoading} onClick={onDownloadCv} className="inline-flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-semibold text-ink"><Download size={16} /> {i18n.t("İndir")}</button></div>}</div></div>
      </div>}
    </section>
  </div>;
}

export function CvPreviewDialog({ url, fileName, onDownload, onClose }) {
  return <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/85 p-3 sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { onClose(); } }}>
    <section role="dialog" aria-modal="true" aria-labelledby="cv-preview-title" className="flex h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-surface ">
      <header className="flex shrink-0 items-center justify-between gap-4 border-b border-line px-5 py-4 sm:px-7"><div className="min-w-0"><h2 id="cv-preview-title" className="truncate text-lg font-bold text-ink">{fileName}</h2></div><div className="flex shrink-0 items-center gap-2"><button type="button" onClick={onDownload} className="inline-flex items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm font-semibold text-ink"><Download size={16} /> <span className="hidden sm:inline">{i18n.t("İndir")}</span></button><button type="button" aria-label={i18n.t("CV önizlemesini kapat")} onClick={onClose} className="rounded-lg p-2 text-muted hover:bg-wash"><X size={22} /></button></div></header>
      <iframe title={`${fileName} önizlemesi`} src={url} className="min-h-0 w-full flex-1 bg-wash" />
    </section>
  </div>;
}

