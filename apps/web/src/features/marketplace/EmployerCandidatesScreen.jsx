import i18n from '../../i18n.js';
import { useEffect, useMemo, useState } from 'react';
import { Search, UserRound } from 'lucide-react';
import { jobApi } from './jobApi.js';
import { ApplicantPanel, CvPreviewDialog } from './ApplicantDialogs.jsx';
import { Avatar, alertBox, btnSmall, field, noticeBox, stagePill, stageTone, warnBox } from './employerUi.jsx';

const statusLabels = {
  gonderildi: 'Yeni başvuru', inceleniyor: 'İnceleniyor', mulakat: 'Mülakat aşamasında',
  teklif: 'Teklif aşaması', reddedildi: 'Reddedildi', geri_cekildi: 'Geri çekildi',
};
const nextStatuses = {
  gonderildi: ['inceleniyor', 'reddedildi'],
  inceleniyor: ['mulakat', 'reddedildi'],
  mulakat: ['teklif', 'reddedildi'],
};
function formatDate(value) {
  if (!value) {
    return i18n.t('Tarih belirtilmedi');
  }
  return new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-US' : 'tr-TR', { dateStyle: 'medium' }).format(new Date(value));
}

function CandidateItem({ application, match, selected, onSelect }) {
  const name = application.candidateName?.trim() || i18n.t('Aday');
  const score = match ? Math.min(100, Math.max(0, Number(match.score) || 0)) : null;
  return <li><button type="button" aria-current={selected ? 'true' : undefined} onClick={() => onSelect(application)} className={`flex w-full items-start gap-3 rounded-lg border p-4 text-left transition-colors ${selected ? 'border-ink bg-surface' : 'border-transparent hover:bg-surface'}`}>
    <Avatar name={name} />
    <span className="min-w-0 flex-1"><span className="block truncate text-base font-semibold text-ink">{name}</span><span className="block truncate text-sm text-muted">{application.jobTitle}</span>
      <span className="mt-2 flex flex-wrap items-center gap-2"><span className={`${stagePill} ${stageTone[application.status] ?? stageTone.gonderildi}`}>{i18n.t(statusLabels[application.status] ?? application.status)}</span><span className="text-[13px] text-soft">{formatDate(application.createdAt)}</span></span></span>
    <span className="shrink-0 text-right">{score !== null ? <><span className={`block font-display text-2xl font-semibold leading-none tabular-nums ${score >= 70 ? 'text-ok' : 'text-ink'}`}>%{score}</span><span className="text-[13px] text-soft">{i18n.t("Uyum")}</span></> : <span className="text-[13px] text-soft">{application.cvFileId ? '' : i18n.t('CV yok')}</span>}</span>
  </button></li>;
}

export function EmployerCandidatesScreen({ runAuthenticated }) {
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [matches, setMatches] = useState({});
  const [matchFailures, setMatchFailures] = useState({});
  const [matchesLoading, setMatchesLoading] = useState(true);
  const [criteria, setCriteria] = useState({});
  const [criteriaFailures, setCriteriaFailures] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [jobFilter, setJobFilter] = useState(() => new URLSearchParams(window.location.search).get('job') ?? 'all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [matchBusy, setMatchBusy] = useState(false);
  const [cvLoading, setCvLoading] = useState(false);
  const [cvUrl, setCvUrl] = useState(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [savingStatus, setSavingStatus] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError('');
      setMatchesLoading(true);
      setJobs([]);
      setApplications([]);
      setMatches({});
      setMatchFailures({});
      setCriteria({});
      setCriteriaFailures({});
      try {
        const employerJobs = await runAuthenticated((token) => jobApi.mine(token));
        const results = await Promise.allSettled(employerJobs.map((job) =>
          runAuthenticated((token) => jobApi.applications(token, job.id))));
        if (active) {
          setJobs(employerJobs);
          setApplications(results.flatMap((result, index) => result.status === 'fulfilled'
            ? result.value.map((item) => ({ ...item, jobTitle: employerJobs[index].title, jobId: employerJobs[index].id }))
            : []));
          const failedCount = results.filter((result) => result.status === 'rejected').length;
          if (failedCount) {
            setLoadError(i18n.t('{{count}} ilanın başvuruları yüklenemedi. Liste eksik olabilir.', { count: failedCount }));
          }
          setLoading(false);
        }
        const loadedJobs = employerJobs.filter((_, index) => results[index].status === 'fulfilled');
        await Promise.all(loadedJobs.map(async (job) => {
          const [matchesResult, criteriaResult] = await Promise.allSettled([
            runAuthenticated((token) => jobApi.jobMatches(token, job.id)),
            runAuthenticated((token) => jobApi.matchCriteria(token, job.id)),
          ]);
          if (!active) return;
          if (matchesResult.status === 'fulfilled') {
            setMatches((current) => ({ ...current, ...Object.fromEntries(matchesResult.value.map((match) => [match.applicationId, match])) }));
          } else {
            setMatchFailures((current) => ({ ...current, [job.id]: true }));
          }
          if (criteriaResult.status === 'fulfilled') {
            setCriteria((current) => ({ ...current, [job.id]: criteriaResult.value }));
          } else {
            setCriteriaFailures((current) => ({ ...current, [job.id]: true }));
          }
        }));
      } catch (cause) {
        if (active) {
          setLoadError(cause.message);
        }
      } finally {
        if (active) {
          setLoading(false);
          setMatchesLoading(false);
        }
      }
    }
    load();
    return () => { active = false; };
  }, [runAuthenticated, reloadKey]);

  useEffect(() => () => { if (cvUrl) { URL.revokeObjectURL(cvUrl); } }, [cvUrl]);

  const visible = useMemo(() => applications.filter((item) => {
    return (jobFilter === 'all' || item.jobId === jobFilter)
      && (statusFilter === 'all' || item.status === statusFilter)
      && (!search.trim() || `${item.candidateName ?? ''} ${item.jobTitle}`.toLocaleLowerCase('tr-TR').includes(search.trim().toLocaleLowerCase('tr-TR')));
  }).sort((left, right) => new Date(right.createdAt) - new Date(left.createdAt)), [applications, jobFilter, statusFilter, search]);
  const supplementalError = Object.keys(matchFailures).length > 0 || Object.keys(criteriaFailures).length > 0;

  async function inspect(application) {
    setSelected(application);
    setDetail(null);
    setDetailError('');
    setDetailLoading(true);
    try {
      const candidate = await runAuthenticated((token) => jobApi.applicantDetail(token, application.id));
      setDetail(candidate);
    } catch (cause) {
      setDetailError(cause.message);
    } finally {
      setDetailLoading(false);
    }
  }

  async function updateStatus(id, status) {
    setSavingStatus(id);
    setError('');
    try {
      const updated = await runAuthenticated((token) => jobApi.updateApplicationStatus(token, id, status));
      setApplications((current) => current.map((item) => item.id === id ? { ...item, ...updated } : item));
      setMessage(i18n.t('Başvuru aşaması güncellendi.'));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSavingStatus(null);
    }
  }

  async function evaluate() {
    setMatchBusy(true);
    setDetailError('');
    try {
      const match = await runAuthenticated((token) => jobApi.evaluateApplication(token, selected.id));
      setMatches((current) => ({ ...current, [selected.id]: match }));
    } catch (cause) {
      setDetailError(cause.message);
    } finally {
      setMatchBusy(false);
    }
  }

  async function loadCv(download = false) {
    setCvLoading(true);
    setDetailError('');
    try {
      const blob = await runAuthenticated((token) => jobApi.applicantCv(token, selected.id));
      const url = URL.createObjectURL(blob);
      if (download) {
        const link = document.createElement('a');
        link.href = url;
        link.download = detail?.cvFileName || 'cv.pdf';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } else {
        setCvUrl(url);
        setPreviewOpen(true);
      }
    } catch (cause) {
      setDetailError(cause.message);
    } finally {
      setCvLoading(false);
    }
  }

  const stageCounts = applications.reduce((acc, item) => ({ ...acc, [item.status]: (acc[item.status] ?? 0) + 1 }), {});
  const en = i18n.language === 'en';
  const tabs = [['all', i18n.t("Tüm aşamalar"), applications.length], ...Object.entries(statusLabels).map(([key, text]) => [key, i18n.t(text), stageCounts[key] ?? 0])];
  const current = selected ? applications.find((item) => item.id === selected.id) ?? selected : null;
  return <main className="mx-auto max-w-[1400px] px-5 py-8 sm:px-8 md:py-10">
    <div className="page-in flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{i18n.t("Aday yönetimi")}</h1><p className="mt-2 max-w-[56ch] text-base leading-7 text-muted">{i18n.t("Şirketinin ilanlarına gelen başvuruları tek ekrandan incele ve aşamalarını yönet.")}</p></div>
      <label className="w-full sm:w-72"><span className="sr-only">{i18n.t("İlana göre filtrele")}</span><select value={jobFilter} onChange={(event) => setJobFilter(event.target.value)} className={`${field} mt-0 font-semibold`}><option value="all">{i18n.t("Tüm ilanlar")}</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></label></div>
    {error && <p role="alert" className={`${alertBox} mt-5`}>{error}</p>}
    {loadError && <div role="alert" className={`${warnBox} mt-5 flex flex-wrap items-center justify-between gap-3`}><span>{loadError}</span><button type="button" onClick={() => setReloadKey((c) => c + 1)} className={btnSmall}>{i18n.t("Yeniden dene")}</button></div>}
    {supplementalError && <div role="alert" className={`${warnBox} mt-5 flex flex-wrap items-center justify-between gap-3`}><span>{i18n.t("Bazı ilanların ölçütleri veya uyum sonuçları yüklenemedi. Başvurular görünmeye devam ediyor.")}</span><button type="button" onClick={() => setReloadKey((c) => c + 1)} className={btnSmall}>{i18n.t("Yeniden dene")}</button></div>}
    {message && <p role="status" className={`${noticeBox} mt-5`}>{message}</p>}
    <div role="tablist" aria-label={i18n.t("Aşamaya göre filtrele")} className="mt-7 flex gap-1 overflow-x-auto border-b border-line-strong">{tabs.map(([key, text, count]) => <button key={key} type="button" role="tab" aria-selected={statusFilter === key} onClick={() => setStatusFilter(key)} className={`-mb-px inline-flex min-h-12 shrink-0 items-center gap-2 border-b-2 px-4 text-base font-semibold transition-colors ${statusFilter === key ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'}`}>{text}<span className={`rounded px-1.5 text-[13px] tabular-nums ${statusFilter === key ? 'bg-ink text-white' : 'bg-wash text-muted'}`}>{count}</span></button>)}</div>
    {loading ? <p className="mt-8 text-base text-muted">{i18n.t("Başvurular yükleniyor...")}</p> : <div className="mt-6 grid items-start gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
      <div className={current ? 'hidden lg:block' : ''}>
        <label className="flex min-h-12 items-center gap-3 rounded-lg border border-line-strong bg-surface px-3 text-muted focus-within:border-ink focus-within:ring-1 focus-within:ring-ink"><Search size={19} aria-hidden="true" /><span className="sr-only">{i18n.t("Aday veya ilan ara")}</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={i18n.t("Aday veya ilan ara")} className="w-full bg-transparent text-base text-ink placeholder:text-soft focus:outline-none" /></label>
        <p className="mt-4 px-1 text-sm text-muted tabular-nums" aria-live="polite">{visible.length} {en ? visible.length === 1 ? 'result' : 'results' : 'sonuç'}</p>
        {visible.length === 0 ? <p className="mt-2 px-1 py-8 text-base leading-7 text-muted">{loadError ? i18n.t("Başvuruların tamamı yüklenemedi. Yeniden deneyin.") : applications.length ? i18n.t("Bu filtrelere uygun başvuru bulunamadı.") : i18n.t("Henüz başvuru bulunmuyor.")}</p>
          : <ul className="mt-2 space-y-1 lg:max-h-[calc(100vh-17rem)] lg:overflow-y-auto lg:pr-1">{visible.map((application) => <CandidateItem key={application.id} application={application} match={matches[application.id]} selected={current?.id === application.id} onSelect={inspect} />)}</ul>}
      </div>
      {current ? <ApplicantPanel application={current} detail={detail} loading={detailLoading} error={detailError} cvLoading={cvLoading} onLoadCv={() => loadCv()} onDownloadCv={() => loadCv(true)} onBack={() => { setSelected(null); setCvUrl(null); setPreviewOpen(false); }} match={matches[current.id]} matchBusy={matchBusy} matchError={Boolean(matchFailures[current.jobId])} onEvaluate={evaluate} criteriaReady={Boolean(criteria[current.jobId]?.version)} criteriaLoading={matchesLoading && !criteria[current.jobId]} criteriaError={Boolean(criteriaFailures[current.jobId])} criteria={criteria[current.jobId]} saving={savingStatus === current.id} onStatusChange={updateStatus} />
        : <div className="hidden min-h-80 flex-col items-center justify-center rounded-lg border border-dashed border-line-strong px-8 text-center lg:flex"><UserRound size={34} className="text-soft" aria-hidden="true" /><p className="mt-4 font-display text-2xl font-semibold text-ink">{i18n.t("Bir aday seç")}</p><p className="mt-2 max-w-[40ch] text-base leading-7 text-muted">{i18n.t("Soldaki listeden bir başvuru seçince CV'si, ilan uyumu ve aşama işlemleri burada açılır.")}</p></div>}
    </div>}
    {previewOpen && cvUrl && <CvPreviewDialog url={cvUrl} fileName={detail?.cvFileName || 'CV'} onDownload={() => loadCv(true)} onClose={() => setPreviewOpen(false)} />}
  </main>;
}
