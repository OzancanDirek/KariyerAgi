import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Columns3, List, Search, Scale, X } from 'lucide-react';
import { useConfirm } from '../../shared/ui/ConfirmDialog.jsx';
import { jobApi } from './jobApi.js';
import { CandidateDetail, CvPreviewDialog } from './ApplicantDialogs.jsx';
import { CandidateCompare } from './CandidateCompare.jsx';
import { Avatar, ScoreMeter, alertBox, btnOutline, btnPrimary, btnSmall, field, noticeBox, stagePill, stageTone, warnBox } from './employerUi.jsx';
import { L, agoText, candidateName, countStages, daysSince, isClosed, moveLabel, movedMessage, nextStage, stageFill, stageName, stages, useRecruitment } from './recruitment.js';

const params = () => new URLSearchParams(window.location.search);
const MAX_COMPARE = 3;

function BoardCard({ application, match, saving, dragging, onOpen, onMove, onDragStart, onDragEnd }) {
  const name = candidateName(application);
  const target = nextStage[application.status];
  const waited = daysSince(application.updatedAt ?? application.createdAt);
  return <li draggable={Boolean(target) && !saving} onDragStart={(event) => { event.dataTransfer.setData('text/plain', application.id); event.dataTransfer.effectAllowed = 'move'; onDragStart(application); }} onDragEnd={onDragEnd} className={`rounded-md border border-line-strong bg-surface ${target ? 'lg:cursor-grab' : ''} ${dragging ? 'opacity-50' : ''}`}>
    <button type="button" onClick={() => onOpen(application)} className="block w-full rounded-t-md p-3.5 text-left hover:bg-wash">
      <span className="flex items-center gap-3"><Avatar name={name} size="sm" /><span className="min-w-0"><span className="block truncate text-base font-semibold text-ink">{name}</span><span className="block truncate text-sm text-muted">{application.jobTitle}</span></span></span>
      <span className="mt-3 flex min-h-6 flex-wrap items-center justify-between gap-x-3">{match ? <ScoreMeter score={match.score} /> : <span className="text-sm text-soft">{application.cvFileId ? L('Puanlanmadı', 'Not scored') : i18n.t('CV yok')}</span>}<span className={`text-sm ${target && waited >= 5 ? 'font-semibold text-danger' : 'text-soft'}`}>{waited === 0 ? L('Bugün', 'Today') : L(`${waited} gündür burada`, `${waited} days here`)}</span></span>
    </button>
    {target && <button type="button" disabled={saving} onClick={() => onMove(application, target)} aria-label={`${name}: ${moveLabel(application.status)}`} className="flex min-h-11 w-full items-center justify-between rounded-b-md border-t border-line px-3.5 text-sm font-semibold text-link hover:bg-wash hover:text-ink disabled:opacity-50">{saving ? L('Kaydediliyor...', 'Saving...') : moveLabel(application.status)}<ArrowRight size={16} aria-hidden="true" /></button>}
  </li>;
}

function Board({ items, matches, savingId, onOpen, onMove, phoneStage, onPhoneStage }) {
  const [dragged, setDragged] = useState(null);
  const [over, setOver] = useState(null);
  const accepts = dragged ? nextStage[dragged.status] : null;
  return <>
    <div className="mt-5 grid grid-cols-4 gap-1 rounded-md border border-line-strong bg-surface p-1 lg:hidden">{stages.map((key) => {
      const on = phoneStage === key;
      return <button key={key} type="button" aria-pressed={on} onClick={() => onPhoneStage(key)} className={`flex min-h-14 flex-col items-center justify-center rounded-[5px] px-1 text-[13px] leading-4 ${on ? 'bg-ink font-semibold text-white' : 'text-muted'}`}><span className="font-display text-xl font-semibold tabular-nums">{items.filter((item) => item.status === key).length}</span><span className="max-w-full truncate">{key === 'gonderildi' ? L('Yeni', 'New') : key === 'inceleniyor' ? L('İnceleme', 'Review') : stageName(key)}</span></button>;
    })}</div>
    <div className="mt-5 grid items-stretch gap-3 lg:grid-cols-4">{stages.map((key) => {
      const people = items.filter((item) => item.status === key);
      const target = accepts === key;
      return <section key={key} aria-label={stageName(key)} onDragOver={(event) => { if (target) { event.preventDefault(); setOver(key); } }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOver(null); }} onDrop={(event) => { event.preventDefault(); if (target) onMove(dragged, key); setDragged(null); setOver(null); }}
        className={`rounded-md bg-wash p-2.5 lg:min-h-[26rem] ${phoneStage === key ? '' : 'max-lg:hidden'} ${target ? `outline-2 -outline-offset-2 outline-dashed ${over === key ? 'bg-line outline-ink' : 'outline-soft'}` : ''}`}>
        <h2 className="flex items-center gap-2.5 px-1.5 pb-3 pt-1 font-sans text-base font-semibold tracking-normal text-ink max-lg:hidden"><span aria-hidden="true" className={`size-3 ${stageFill[key]}`} />{stageName(key)}<span className="ml-auto tabular-nums text-muted">{people.length}</span></h2>
        {people.length === 0 ? <p className="px-1.5 py-6 text-sm text-soft">{target ? L('Buraya bırak', 'Drop here') : L('Bu aşamada aday yok', 'No candidates here')}</p>
          : <ul className="space-y-2.5">{people.map((item) => <BoardCard key={item.id} application={item} match={matches[item.id]} saving={savingId === item.id} dragging={dragged?.id === item.id} onOpen={onOpen} onMove={onMove} onDragStart={setDragged} onDragEnd={() => { setDragged(null); setOver(null); }} />)}</ul>}
      </section>;
    })}</div>
  </>;
}

function CandidateTable({ items, matches, picked, onPick, pickReason, onOpen }) {
  const cell = 'px-4 py-3';
  return <div className="mt-5 overflow-hidden rounded-md border border-line-strong bg-surface">
    <table className="w-full border-collapse text-left text-base">
      <thead className="border-b border-line-strong bg-wash text-sm text-muted max-md:sr-only"><tr><th scope="col" className={`${cell} w-12`}><span className="sr-only">{L('Karşılaştır', 'Compare')}</span></th>{[L('Aday', 'Candidate'), L('Aşama', 'Stage'), L('CV uyumu', 'CV match'), L('Başvuru', 'Applied')].map((text) => <th key={text} scope="col" className={`${cell} font-semibold`}>{text}</th>)}</tr></thead>
      <tbody className="divide-y divide-line">{items.map((item) => {
        const name = candidateName(item);
        const reason = pickReason(item);
        const on = picked.includes(item.id);
        return <tr key={item.id} className={`max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)_auto] max-md:items-center max-md:py-2 ${on ? 'bg-wash' : ''}`}>
          <td className={`${cell} max-md:pr-0`}><label className="flex size-8 items-center justify-center" title={reason ?? undefined}><input type="checkbox" checked={on} disabled={Boolean(reason) && !on} onChange={() => onPick(item.id)} aria-label={reason ? `${name}: ${reason}` : L(`${name} karşılaştırmaya ekle`, `Compare ${name}`)} className="size-5 accent-ink disabled:opacity-35" /></label></td>
          <td className={`${cell} min-w-0`}><button type="button" onClick={() => onOpen(item)} className="group flex w-full items-center gap-3 text-left"><Avatar name={name} size="sm" className="max-md:hidden" /><span className="min-w-0"><span className="block font-semibold text-ink [overflow-wrap:anywhere] group-hover:underline">{name}</span><span className="block text-sm text-muted">{item.jobTitle}</span></span></button></td>
          <td className={`${cell} max-md:order-last max-md:col-start-2 max-md:py-0`}><span className={`${stagePill} ${stageTone[item.status] ?? stageTone.geri_cekildi}`}>{stageName(item.status)}</span></td>
          <td className={cell}>{matches[item.id] ? <ScoreMeter score={matches[item.id].score} wide /> : <span className="text-sm text-soft">{item.cvFileId ? L('Puanlanmadı', 'Not scored') : i18n.t('CV yok')}</span>}</td>
          <td className={`${cell} whitespace-nowrap text-sm text-muted max-md:hidden`}>{agoText(item.createdAt)}</td>
        </tr>;
      })}</tbody>
    </table>
  </div>;
}

export function EmployerCandidatesScreen({ runAuthenticated, onOpenCriteria }) {
  const { jobs, applications, matches, criteria, matchFailures, criteriaFailures, failedJobs, loading, insightsLoading, error: loadError, reload, updateApplication, saveMatch } = useRecruitment(runAuthenticated);
  const [initialStage] = useState(() => params().get('stage'));
  const [view, setView] = useState('board');
  const [jobFilter, setJobFilter] = useState(() => params().get('job') ?? 'all');
  const [stageFilter, setStageFilter] = useState('all');
  const [phoneStage, setPhoneStage] = useState(() => stages.includes(initialStage) ? initialStage : 'gonderildi');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('new');
  const [picked, setPicked] = useState([]);
  const [comparing, setComparing] = useState(false);
  const [openId, setOpenId] = useState(() => params().get('candidate'));
  const [detail, setDetail] = useState(null);
  const [detailError, setDetailError] = useState('');
  const [detailKey, setDetailKey] = useState(0);
  const [matchBusy, setMatchBusy] = useState(false);
  const [cvLoading, setCvLoading] = useState(false);
  const [cvUrl, setCvUrl] = useState(null);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [confirm, confirmDialog] = useConfirm();

  // Geri tuşu aday sayfasından panoya döner.
  useEffect(() => {
    const sync = () => { setOpenId(params().get('candidate')); setComparing(false); };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  useEffect(() => {
    if (!openId) return undefined;
    let active = true;
    setDetail(null);
    setDetailError('');
    setCvUrl(null);
    runAuthenticated((token) => jobApi.applicantDetail(token, openId))
      .then((value) => { if (active) setDetail(value); })
      .catch((cause) => { if (active) setDetailError(cause.message); });
    return () => { active = false; };
  }, [openId, detailKey, runAuthenticated]);

  useEffect(() => () => { if (cvUrl) URL.revokeObjectURL(cvUrl); }, [cvUrl]);

  const activeJob = jobs.some((job) => job.id === jobFilter) ? jobFilter : 'all';
  const matching = useMemo(() => {
    const needle = search.trim().toLocaleLowerCase('tr-TR');
    const score = (item) => matches[item.id]?.score ?? -1;
    return applications
      .filter((item) => (activeJob === 'all' || item.jobId === activeJob) && (!needle || `${item.candidateName ?? ''} ${item.jobTitle}`.toLocaleLowerCase('tr-TR').includes(needle)))
      .sort((left, right) => (sort === 'score' ? score(right) - score(left) : 0) || (sort === 'old' ? -1 : 1) * (new Date(right.createdAt) - new Date(left.createdAt)));
  }, [applications, matches, activeJob, search, sort]);
  const listed = stageFilter === 'all' ? matching : matching.filter((item) => stageFilter === 'closed' ? isClosed(item.status) : item.status === stageFilter);
  const counts = countStages(matching);
  const closedCount = (counts.reddedildi ?? 0) + (counts.geri_cekildi ?? 0);
  const ordered = view === 'board' ? stages.flatMap((key) => matching.filter((item) => item.status === key)) : listed;
  const current = openId ? applications.find((item) => item.id === openId) : null;
  const position = current ? ordered.findIndex((item) => item.id === current.id) : -1;
  const pickedItems = picked.map((id) => applications.find((item) => item.id === id)).filter(Boolean);
  const supplementalError = Object.keys(matchFailures).length > 0 || Object.keys(criteriaFailures).length > 0;

  function go(id, replace = false) {
    window.history[replace ? 'replaceState' : 'pushState'](null, '', `/employer-candidates${id ? `?candidate=${id}` : ''}`);
    setOpenId(id);
    setMessage('');
    setError('');
    window.scrollTo(0, 0);
  }

  async function move(application, status) {
    const name = candidateName(application);
    if (status === 'reddedildi' && !(await confirm(L('Aday sonucu kendi ekranında görecek. Bu karar geri alınamaz.', 'The candidate will see this result. This cannot be undone.'), { title: L(`${name} reddedilsin mi?`, `Reject ${name}?`), confirmLabel: i18n.t('Reddet') }))) return;
    setSavingId(application.id);
    setError('');
    setMessage('');
    try {
      updateApplication(application.id, await runAuthenticated((token) => jobApi.updateApplicationStatus(token, application.id, status)));
      setMessage(movedMessage(name, status));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSavingId(null);
    }
  }

  async function evaluate() {
    setMatchBusy(true);
    setDetailError('');
    try {
      saveMatch(await runAuthenticated((token) => jobApi.evaluateApplication(token, current.id)));
    } catch (cause) {
      setDetailError(cause.message);
    } finally {
      setMatchBusy(false);
    }
  }

  async function loadCv(download) {
    setCvLoading(true);
    setDetailError('');
    try {
      const url = URL.createObjectURL(await runAuthenticated((token) => jobApi.applicantCv(token, current.id)));
      if (download) {
        const link = document.createElement('a');
        link.href = url;
        link.download = detail?.cvFileName || 'cv.pdf';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } else {
        setCvUrl(url);
      }
    } catch (cause) {
      setDetailError(cause.message);
    } finally {
      setCvLoading(false);
    }
  }

  // Karşılaştırma aynı ilanın ölçütleri üzerinden yapılır.
  function pickReason(item) {
    if (!matches[item.id]) return L('Önce CV’si puanlanmalı', 'Score the CV first');
    if (pickedItems.length && pickedItems[0].jobId !== item.jobId) return L('Aynı ilana başvuranlar karşılaştırılır', 'Only candidates for the same job can be compared');
    if (pickedItems.length >= MAX_COMPARE) return L('En fazla 3 aday seçilir', 'Up to 3 candidates');
    return null;
  }
  const pick = (id) => setPicked((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]);

  const notices = <>
    {error && <p role="alert" className={`${alertBox} mb-5`}>{error}</p>}
    {loadError && <div role="alert" className={`${warnBox} mb-5 flex flex-wrap items-center justify-between gap-3`}><span>{loadError}</span><button type="button" onClick={reload} className={btnSmall}>{i18n.t('Yeniden dene')}</button></div>}
    {failedJobs.length > 0 && <div role="alert" className={`${warnBox} mb-5 flex flex-wrap items-center justify-between gap-3`}><span>{i18n.t('{{count}} ilanın başvuruları yüklenemedi. Liste eksik olabilir.', { count: failedJobs.length })}</span><button type="button" onClick={reload} className={btnSmall}>{i18n.t('Yeniden dene')}</button></div>}
    {supplementalError && <div role="alert" className={`${warnBox} mb-5 flex flex-wrap items-center justify-between gap-3`}><span>{i18n.t('Bazı ilanların ölçütleri veya uyum sonuçları yüklenemedi. Başvurular görünmeye devam ediyor.')}</span><button type="button" onClick={reload} className={btnSmall}>{i18n.t('Yeniden dene')}</button></div>}
    {message && <p role="status" className={`${noticeBox} mb-5`}>{message}</p>}
  </>;

  if (loading) return <main><PathoraLoader message={i18n.t('Başvurular getiriliyor…')} /></main>;

  if (openId) {
    return <main className="mx-auto max-w-6xl px-5 py-6 sm:px-8">
      {current ? <CandidateDetail key={current.id} application={current} detail={detail?.id === current.id ? detail : null} error={detailError} onRetry={() => setDetailKey((key) => key + 1)} notices={notices}
        position={position} total={ordered.length} onBack={() => go(null)} onPrevious={position > 0 ? () => go(ordered[position - 1].id, true) : null} onNext={position >= 0 && position < ordered.length - 1 ? () => go(ordered[position + 1].id, true) : null}
        match={matches[current.id]} matchBusy={matchBusy} matchError={Boolean(matchFailures[current.jobId])} onEvaluate={evaluate} criteria={criteria[current.jobId]} criteriaLoading={insightsLoading && !criteria[current.jobId]} criteriaError={Boolean(criteriaFailures[current.jobId])} onOpenCriteria={() => onOpenCriteria(current.jobId)}
        cvLoading={cvLoading} onLoadCv={() => loadCv(false)} onDownloadCv={() => loadCv(true)} saving={savingId === current.id} onMove={(status) => move(current, status)} />
        : <div>{notices}<p className="text-lg text-ink">{L('Bu başvuru bulunamadı.', 'This application was not found.')}</p><button type="button" onClick={() => go(null)} className={`${btnOutline} mt-4`}>{L('Adaylara dön', 'Back to candidates')}</button></div>}
      {cvUrl && <CvPreviewDialog url={cvUrl} fileName={detail?.cvFileName || 'CV'} onDownload={() => loadCv(true)} onClose={() => setCvUrl(null)} />}
      {confirmDialog}
    </main>;
  }

  if (comparing && pickedItems.length > 1) {
    return <main className="mx-auto max-w-6xl px-5 py-6 sm:px-8">{notices}<CandidateCompare items={pickedItems} matches={matches} savingId={savingId} onBack={() => { setComparing(false); setMessage(''); }} onOpen={(item) => go(item.id)} onMove={move} />{confirmDialog}</main>;
  }

  const viewButton = (key, Icon, text) => <button type="button" aria-pressed={view === key} onClick={() => setView(key)} className={`inline-flex min-h-10 items-center gap-2 rounded-[5px] px-3.5 text-sm font-semibold ${view === key ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}><Icon size={17} aria-hidden="true" />{text}</button>;
  return <main className={`mx-auto max-w-[1400px] px-5 py-7 sm:px-8 ${picked.length ? 'pb-32' : ''}`}>
    <h1 className="sr-only">{i18n.t('Aday yönetimi')}</h1>
    {notices}
    <div className="page-in flex flex-wrap items-center gap-3">
      <label className="w-full sm:w-64"><span className="sr-only">{i18n.t('İlana göre filtrele')}</span><select value={activeJob} onChange={(event) => { setJobFilter(event.target.value); setPicked([]); }} className={`${field} !mt-0 font-semibold`}><option value="all">{i18n.t('Tüm ilanlar')}</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></label>
      <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md border border-line-strong bg-surface px-3 text-muted focus-within:border-ink focus-within:ring-1 focus-within:ring-ink sm:max-w-xs"><Search size={19} aria-hidden="true" /><span className="sr-only">{i18n.t('Aday veya ilan ara')}</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={L('Aday ara', 'Search candidates')} className="w-full min-w-0 bg-transparent text-base text-ink placeholder:text-soft focus:outline-none" /></label>
      <div role="group" aria-label={L('Görünüm', 'View')} className="ml-auto flex rounded-md border border-line-strong bg-surface p-[3px]">{viewButton('board', Columns3, L('Pano', 'Board'))}{viewButton('list', List, L('Liste', 'List'))}</div>
    </div>
    {applications.length === 0 ? <p className="mt-6 rounded-md border border-line-strong bg-surface p-8 text-base text-muted">{failedJobs.length || loadError ? i18n.t('Başvuruların tamamı yüklenemedi. Yeniden deneyin.') : i18n.t('Henüz başvuru bulunmuyor.')}</p>
      : view === 'board' ? <>
        <Board items={matching} matches={matches} savingId={savingId} onOpen={(item) => go(item.id)} onMove={move} phoneStage={phoneStage} onPhoneStage={setPhoneStage} />
        {closedCount > 0 && <button type="button" onClick={() => { setView('list'); setStageFilter('closed'); }} className={`${btnSmall} mt-4`}>{L(`Kapanan başvurular (${closedCount})`, `Closed applications (${closedCount})`)}</button>}
      </> : <>
        <div className="mt-5 flex flex-wrap gap-3">
          <label className="min-w-0 flex-1 sm:max-w-56"><span className="sr-only">{i18n.t('Aşamaya göre filtrele')}</span><select value={stageFilter} onChange={(event) => setStageFilter(event.target.value)} className={`${field} !mt-0`}><option value="all">{i18n.t('Tüm aşamalar')} ({matching.length})</option>{stages.map((key) => <option key={key} value={key}>{stageName(key)} ({counts[key] ?? 0})</option>)}<option value="closed">{L('Kapananlar', 'Closed')} ({closedCount})</option></select></label>
          <label className="min-w-0 flex-1 sm:max-w-56"><span className="sr-only">{L('Sırala', 'Sort')}</span><select value={sort} onChange={(event) => setSort(event.target.value)} className={`${field} !mt-0`}><option value="new">{L('Önce en yeni', 'Newest first')}</option><option value="old">{L('Önce en eski', 'Oldest first')}</option><option value="score">{L('Önce en uyumlu', 'Best match first')}</option></select></label>
        </div>
        {listed.length ? <CandidateTable items={listed} matches={matches} picked={picked} onPick={pick} pickReason={pickReason} onOpen={(item) => go(item.id)} /> : <p className="mt-5 rounded-md border border-line-strong bg-surface p-8 text-base text-muted">{i18n.t('Bu filtrelere uygun başvuru bulunamadı.')}</p>}
        {picked.length === 0 && listed.length > 1 && <p className="mt-3 flex items-center gap-2 text-sm text-muted"><Scale size={17} aria-hidden="true" />{L('Karşılaştırmak için aynı ilandan 2 veya 3 aday işaretle.', 'Tick 2 or 3 candidates for the same job to compare them.')}</p>}
      </>}
    {picked.length > 0 && view === 'list' && <div className="fixed inset-x-0 bottom-16 z-20 border-t border-line-strong bg-surface lg:bottom-0 lg:left-64"><div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-3 px-5 py-3 sm:px-8">
      <span className="flex">{pickedItems.map((item) => <Avatar key={item.id} name={candidateName(item)} size="sm" className="-mr-2 ring-2 ring-surface" />)}</span>
      <span className="ml-2 text-base font-semibold text-ink">{L(`${picked.length} aday seçildi`, `${picked.length} selected`)}</span>
      <span className="ml-auto flex items-center gap-2"><button type="button" disabled={picked.length < 2} onClick={() => { setComparing(true); setMessage(''); window.scrollTo(0, 0); }} className={btnPrimary}><Scale size={18} aria-hidden="true" />{L('Karşılaştır', 'Compare')}</button><button type="button" onClick={() => setPicked([])} aria-label={L('Seçimi temizle', 'Clear selection')} className="flex size-11 items-center justify-center rounded-md text-muted hover:bg-wash hover:text-ink"><X size={20} aria-hidden="true" /></button></span>
    </div></div>}
    {confirmDialog}
  </main>;
}
