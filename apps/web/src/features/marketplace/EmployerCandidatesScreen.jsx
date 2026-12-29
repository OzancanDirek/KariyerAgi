import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { useEffect, useMemo, useState } from 'react';
import { Scene } from '../../design/Scene.jsx';
import { Go, Ic } from '../../design/icons.jsx';
import { useConfirm } from '../../shared/ui/ConfirmDialog.jsx';
import { jobApi } from './jobApi.js';
import { CandidateDetail, CvPreviewDialog } from './ApplicantDialogs.jsx';
import { CandidateCompare } from './CandidateCompare.jsx';
import { Fit, Person, RetryNote, StageTag, openCount } from './hireUi.jsx';
import { L, agoText, candidateName, countStages, daysSince, isClosed, moveLabel, movedMessage, nextStage, stageName, stages, useRecruitment } from './recruitment.js';

const params = () => new URLSearchParams(window.location.search);
const MAX_COMPARE = 3;

const noScore = (application) => (application.cvFileId ? L('Puanlanmadı', 'Not scored') : i18n.t('CV yok'));

function BoardCard({ application, match, saving, dragging, onOpen, onMove, onDragStart, onDragEnd }) {
  const name = candidateName(application);
  const target = nextStage[application.status];
  const waited = daysSince(application.updatedAt ?? application.createdAt);
  return <li draggable={Boolean(target) && !saving} onDragStart={(event) => { event.dataTransfer.setData('text/plain', application.id); event.dataTransfer.effectAllowed = 'move'; onDragStart(application); }} onDragEnd={onDragEnd} className={`bcard ${target ? 'grab' : ''} ${dragging ? 'ghost' : ''}`}>
    <button type="button" onClick={() => onOpen(application)} className="bopen">
      <span className="row"><Person name={name} /><span><b className="brk">{name}</b><span className="sm dim">{application.jobTitle}</span></span></span>
      <span className="row sp wrap">{match ? <Fit score={match.score} /> : <span className="sm dim">{noScore(application)}</span>}<span className={`sm ${target && waited >= 5 ? 'over' : 'dim'}`}>{waited === 0 ? L('Bugün', 'Today') : L(`${waited} gündür burada`, `${waited} days here`)}</span></span>
    </button>
    {target && <button type="button" disabled={saving} onClick={() => onMove(application, target)} aria-label={`${name}: ${moveLabel(application.status)}`} className="bmove lk sm">{saving ? L('Kaydediliyor...', 'Saving...') : moveLabel(application.status)}<Go /></button>}
  </li>;
}

/** Dört aşama tek telin üstünde: başlıktaki boncuk o aşamadaki aday sayısıdır. */
function Board({ items, matches, savingId, onOpen, onMove, phoneStage, onPhoneStage }) {
  const [dragged, setDragged] = useState(null);
  const [over, setOver] = useState(null);
  const accepts = dragged ? nextStage[dragged.status] : null;
  const amount = (key) => items.filter((item) => item.status === key).length;
  return <>
    <div className="phst" role="group" aria-label={L('Aşama seç', 'Choose a stage')}>{stages.map((key) => <button key={key} type="button" aria-pressed={phoneStage === key} onClick={() => onPhoneStage(key)}><span className={`dot s-${key}`}>{amount(key)}</span><span>{key === 'gonderildi' ? L('Yeni', 'New') : key === 'inceleniyor' ? L('İnceleme', 'Review') : stageName(key)}</span></button>)}</div>
    <div className="board">{stages.map((key) => {
      const people = items.filter((item) => item.status === key);
      const target = accepts === key;
      return <section key={key} aria-label={stageName(key)} onDragOver={(event) => { if (target) { event.preventDefault(); setOver(key); } }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOver(null); }} onDrop={(event) => { event.preventDefault(); if (target) onMove(dragged, key); setDragged(null); setOver(null); }}
        className={`bcol ${phoneStage === key ? 'show' : ''} ${target ? 'drophere' : ''} ${target && over === key ? 'over2' : ''}`}>
        <h2><span className={`dot s-${key}`}>{people.length}</span>{stageName(key)}</h2>
        {people.length === 0 ? <p className="sm dim none">{target ? L('Buraya bırak', 'Drop here') : L('Bu aşamada aday yok', 'No candidates here')}</p>
          : <ul>{people.map((item) => <BoardCard key={item.id} application={item} match={matches[item.id]} saving={savingId === item.id} dragging={dragged?.id === item.id} onOpen={onOpen} onMove={onMove} onDragStart={setDragged} onDragEnd={() => { setDragged(null); setOver(null); }} />)}</ul>}
      </section>;
    })}</div>
  </>;
}

function CandidateTable({ items, matches, picked, onPick, pickReason, onOpen }) {
  return <div className="card tblc"><table className="tbl">
    <thead><tr><th scope="col"><span className="sr">{L('Karşılaştır', 'Compare')}</span></th>{[L('Aday', 'Candidate'), L('Aşama', 'Stage'), L('CV uyumu', 'CV match'), L('Başvuru', 'Applied')].map((text) => <th key={text} scope="col">{text}</th>)}</tr></thead>
    <tbody>{items.map((item) => {
      const name = candidateName(item);
      const reason = pickReason(item);
      const on = picked.includes(item.id);
      return <tr key={item.id} className={on ? 'on3' : ''}>
        <td className="tck"><label className="ck" title={reason ?? undefined}><input type="checkbox" checked={on} disabled={Boolean(reason) && !on} onChange={() => onPick(item.id)} aria-label={reason ? `${name}: ${reason}` : L(`${name} karşılaştırmaya ekle`, `Compare ${name}`)} /></label></td>
        <td className="tnm"><button type="button" onClick={() => onOpen(item)} className="row"><Person name={name} /><span><b className="brk">{name}</b><span className="sm dim">{item.jobTitle}</span></span></button></td>
        <td className="tst"><StageTag status={item.status} /></td>
        <td className="tfit">{matches[item.id] ? <Fit score={matches[item.id].score} wide /> : <span className="sm dim">{noScore(item)}</span>}</td>
        <td className="tdt sm dim">{agoText(item.createdAt)}</td>
      </tr>;
    })}</tbody>
  </table></div>;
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
    {error && <p role="alert" className="msg bad mb-4">{error}</p>}
    {loadError && <RetryNote onRetry={reload}>{loadError}</RetryNote>}
    {failedJobs.length > 0 && <RetryNote onRetry={reload}>{i18n.t('{{count}} ilanın başvuruları yüklenemedi. Liste eksik olabilir.', { count: failedJobs.length })}</RetryNote>}
    {supplementalError && <RetryNote onRetry={reload}>{i18n.t('Bazı ilanların ölçütleri veya uyum sonuçları yüklenemedi. Başvurular görünmeye devam ediyor.')}</RetryNote>}
    {message && <p role="status" className="msg ok mb-4">{message}</p>}
  </>;

  if (loading) return <main><PathoraLoader message={i18n.t('Başvurular getiriliyor…')} /></main>;

  if (openId) {
    return <main className="in">
      {current ? <CandidateDetail key={current.id} application={current} detail={detail?.id === current.id ? detail : null} error={detailError} onRetry={() => setDetailKey((key) => key + 1)} notices={notices}
        position={position} total={ordered.length} onBack={() => go(null)} onPrevious={position > 0 ? () => go(ordered[position - 1].id, true) : null} onNext={position >= 0 && position < ordered.length - 1 ? () => go(ordered[position + 1].id, true) : null}
        match={matches[current.id]} matchBusy={matchBusy} matchError={Boolean(matchFailures[current.jobId])} onEvaluate={evaluate} criteria={criteria[current.jobId]} criteriaLoading={insightsLoading && !criteria[current.jobId]} criteriaError={Boolean(criteriaFailures[current.jobId])} onOpenCriteria={() => onOpenCriteria(current.jobId)}
        cvLoading={cvLoading} onLoadCv={() => loadCv(false)} onDownloadCv={() => loadCv(true)} saving={savingId === current.id} onMove={(status) => move(current, status)} />
        : <>{notices}<div className="card stack empty"><h1 className="h3">{L('Bu başvuru bulunamadı.', 'This application was not found.')}</h1><button type="button" onClick={() => go(null)} className="btn g">{L('Adaylara dön', 'Back to candidates')}</button></div></>}
      {cvUrl && <CvPreviewDialog url={cvUrl} fileName={detail?.cvFileName || 'CV'} onDownload={() => loadCv(true)} onClose={() => setCvUrl(null)} />}
      {confirmDialog}
    </main>;
  }

  if (comparing && pickedItems.length > 1) {
    return <main className="in">{notices}<CandidateCompare items={pickedItems} matches={matches} savingId={savingId} onBack={() => { setComparing(false); setMessage(''); }} onOpen={(item) => go(item.id)} onMove={move} />{confirmDialog}</main>;
  }

  const active = openCount(matching);
  const viewButton = (key, icon, text) => <button type="button" aria-pressed={view === key} onClick={() => setView(key)}><Ic n={icon} s={18} />{text}</button>;
  if (applications.length === 0) return <main className="in">{notices}<section className="card kart0">
    <Scene name="hire" eager state={{ counts: [0, 0, 0, 0] }} /><div className="stack"><h1>{failedJobs.length || loadError ? L('Adaylar gösterilemiyor', 'Candidates cannot be shown') : L('Adayların burada toplanacak', 'Your candidates will gather here')}</h1><p className="sub">{failedJobs.length || loadError ? i18n.t('Başvuruların tamamı yüklenemedi. Yeniden deneyin.') : i18n.t('Henüz başvuru bulunmuyor.')}</p></div></section></main>;
  return <main className={`in ${picked.length ? 'picking' : ''}`}>
    {notices}
    <div className="ph row sp wrap"><h1>{active ? L(`${active} aday süreçte`, `${active} candidate${active > 1 ? 's' : ''} in progress`) : L('Şu an süreçte aday yok', 'No candidates in progress')}</h1><div role="group" aria-label={L('Görünüm', 'View')} className="seg big views">{viewButton('board', 'board', L('Pano', 'Board'))}{viewButton('list', 'list', L('Liste', 'List'))}</div></div>
    <div className="efilters">
      <label className="search"><Ic n="find" /><span className="sr">{i18n.t('Aday veya ilan ara')}</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={L('Aday ara', 'Search candidates')} /></label>
      <label className="f"><span className="sr">{i18n.t('İlana göre filtrele')}</span><select value={activeJob} onChange={(event) => { setJobFilter(event.target.value); setPicked([]); }}><option value="all">{i18n.t('Tüm ilanlar')}</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</select></label>
      {view === 'list' && <><label className="f"><span className="sr">{i18n.t('Aşamaya göre filtrele')}</span><select value={stageFilter} onChange={(event) => setStageFilter(event.target.value)}><option value="all">{i18n.t('Tüm aşamalar')} ({matching.length})</option>{stages.map((key) => <option key={key} value={key}>{stageName(key)} ({counts[key] ?? 0})</option>)}<option value="closed">{L('Kapananlar', 'Closed')} ({closedCount})</option></select></label>
        <label className="f"><span className="sr">{L('Sırala', 'Sort')}</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="new">{L('Önce en yeni', 'Newest first')}</option><option value="old">{L('Önce en eski', 'Oldest first')}</option><option value="score">{L('Önce en uyumlu', 'Best match first')}</option></select></label></>}
    </div>
    {view === 'board' ? <>
      <Board items={matching} matches={matches} savingId={savingId} onOpen={(item) => go(item.id)} onMove={move} phoneStage={phoneStage} onPhoneStage={setPhoneStage} />
      {closedCount > 0 && <button type="button" onClick={() => { setView('list'); setStageFilter('closed'); }} className="btn g sm sec1">{L(`Kapanan başvurular (${closedCount})`, `Closed applications (${closedCount})`)}</button>}
    </> : <>
      {listed.length ? <CandidateTable items={listed} matches={matches} picked={picked} onPick={pick} pickReason={pickReason} onOpen={(item) => go(item.id)} /> : <p className="card sub">{i18n.t('Bu filtrelere uygun başvuru bulunamadı.')}</p>}
      {picked.length === 0 && listed.length > 1 && <p className="meta sec1"><span><Ic n="scale" />{L('Karşılaştırmak için aynı ilandan 2 veya 3 aday işaretle.', 'Tick 2 or 3 candidates for the same job to compare them.')}</span></p>}
    </>}
    {picked.length > 0 && view === 'list' && <div className="pickbar on">
      <span className="faces">{pickedItems.map((item) => <Person key={item.id} name={candidateName(item)} />)}</span>
      <b>{L(`${picked.length} aday seçildi`, `${picked.length} selected`)}</b>
      <button type="button" disabled={picked.length < 2} onClick={() => { setComparing(true); setMessage(''); window.scrollTo(0, 0); }} className="btn a ml-auto">{L('Karşılaştır', 'Compare')} <Go /></button><button type="button" onClick={() => setPicked([])} aria-label={L('Seçimi temizle', 'Clear selection')} className="ico sm"><Ic n="x" /></button>
    </div>}
    {confirmDialog}
  </main>;
}
