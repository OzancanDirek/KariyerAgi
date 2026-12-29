import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Scene } from '../../design/Scene.jsx';
import { Go, Ic } from '../../design/icons.jsx';
import { Back, CompanyLogo, Empty, Head, MatchTag, More, statusTagTone } from '../../design/ui.jsx';
import { cvApi } from '../profile/api/cvApi.js';
import { daysSince, daysUntil } from './recruitment.js';
import { jobApi } from './jobApi.js';
import { careerProfileApi } from '../profile/api/careerProfileApi.js';
import { roadmapApi } from '../roadmap/roadmapApi.js';
import { explainJob, rankInternationalJobs, marketDemand } from './jobRecommendation.js';

const workModels = { uzaktan: 'Uzaktan', hibrit: 'Hibrit', ofis: 'Ofis' };
const employmentTypes = { tam_zamanli: 'Tam zamanlı', yari_zamanli: 'Yarı zamanlı', staj: 'Staj', sozlesmeli: 'Sözleşmeli' };

function formatDate(value) {
  if (!value) {
    return i18n.t('Belirtilmedi');
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? i18n.t('Belirtilmedi') : new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-US' : 'tr-TR', { dateStyle: 'medium' }).format(date);
}

function daysLeft(value) {
  if (!value) return null;
  const end = new Date(value);
  if (Number.isNaN(end.getTime())) return null;
  return Math.max(0, daysUntil(end)); // işveren ekranıyla aynı takvim günü hesabı
}

function DeadlineLabel({ value }) {
  const en = i18n.language === 'en';
  const days = daysLeft(value);
  const text = days === null ? i18n.t('Belirtilmedi') : days === 0 ? (en ? 'Closes today' : 'Bugün son gün') : days === 1 ? (en ? '1 day left' : '1 gün kaldı') : (en ? `${days} days left` : `${days} gün kaldı`);
  return <span className={`row tight sm ${days !== null && days <= 3 ? 'danger' : 'dim'}`}><Ic n="date" s={18} />{text}</span>;
}

const JobFacts = ({ job }) => <ul className="meta">
  <li><span><Ic n="pin" />{job.location || i18n.t('Konum belirtilmedi')}</span></li>
  <li><span><Ic n="home" />{i18n.t(workModels[job.workModel] ?? job.workModel)}</span></li>
  <li><span><Ic n="jobs" />{i18n.t(employmentTypes[job.employmentType] ?? job.employmentType)}</span></li>
</ul>;

function SkillTags({ match }) {
  const matched = match?.matchedSkills?.slice(0, 3) ?? [];
  const missing = match?.missingSkills?.slice(0, Math.max(0, 4 - matched.length)) ?? [];
  if (matched.length === 0 && missing.length === 0) return null;
  return <ul className="row wrap chips" aria-label={i18n.language === 'en' ? 'Skills' : 'Beceriler'}>
    {matched.map((name) => <li key={`m-${name}`} className="tag ok"><Ic n="ok" s={14} />{i18n.t(name)}</li>)}
    {missing.map((name) => <li key={`x-${name}`} className="tag">{i18n.t(name)}</li>)}
  </ul>;
}

const pipeline = ['gonderildi', 'inceleniyor', 'mulakat', 'teklif'];

function ApplicationProgress({ status, labels }) {
  const index = pipeline.indexOf(status);
  if (index === -1) return null;
  return <ol className={`track ${status === 'teklif' ? 'w' : ''}`}>{pipeline.map((step, position) => <li key={step} className={position < index ? 'd' : position === index ? 'n' : ''} aria-current={position === index ? 'step' : undefined}><i />{labels[step]}</li>)}</ol>;
}

const PAGE_SIZE = 8;

function pageWindow(page, pages) {
  const set = new Set([1, pages, page - 1, page, page + 1]);
  const numbers = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return numbers.flatMap((n, i) => (i > 0 && n - numbers[i - 1] > 1 ? ['gap-' + n, n] : [n]));
}

function Pagination({ page, pages, onChange, en }) {
  if (pages <= 1) return null;
  return <nav className="pager" aria-label={en ? 'Pagination' : 'Sayfalama'}>
    <button type="button" className="ico" disabled={page === 1} onClick={() => onChange(page - 1)} aria-label={en ? 'Previous page' : 'Önceki sayfa'}><span className="flip"><Ic n="next" s={18} /></span></button>
    <p className="pagenow" aria-live="polite">{en ? `Page ${page} of ${pages}` : `Sayfa ${page} / ${pages}`}</p>
    <ol className="pages">{pageWindow(page, pages).map((item) => typeof item === 'string'
      ? <li key={item} className="dim" aria-hidden="true">…</li>
      : <li key={item}><button type="button" onClick={() => onChange(item)} aria-current={item === page ? 'page' : undefined} aria-label={en ? `Page ${item}` : `Sayfa ${item}`}>{item}</button></li>)}</ol>
    <button type="button" className="ico" disabled={page === pages} onClick={() => onChange(page + 1)} aria-label={en ? 'Next page' : 'Sonraki sayfa'}><Ic n="next" s={18} /></button>
  </nav>;
}

function postedLabel(value, en) {
  if (!value) return null;
  const days = daysSince(value);
  if (Number.isNaN(days)) return null;
  if (days <= 0) return en ? 'Posted today' : 'Bugün yayınlandı';
  if (days === 1) return en ? 'Posted yesterday' : 'Dün yayınlandı';
  return en ? `Posted ${days} days ago` : `${days} gün önce yayınlandı`;
}

function isNew(value) { return Boolean(value) && Date.now() - new Date(value).getTime() < 3 * 86400000; }

/* Kartın tamamı tıklanır; ekran okuyucu için düğme yalnız başlıktır. */
function JobCard({ job, match, reasons, abroad = false, foot, onOpen }) {
  return <li className="card jc tap">
    <div className="row sp top"><CompanyLogo name={job.companyName} /><span className="row wrap chips end">{abroad && <span className="tag bl">{i18n.language === 'en' ? 'International' : 'Uluslararası'}</span>}<MatchTag count={match?.matchedSkills?.length ?? 0} /></span></div>
    <div><h3 className="jt brk"><button type="button" onClick={onOpen}>{job.title}</button></h3><p className="dim sm brk">{job.companyName}</p></div>
    <JobFacts job={job} />
    <p className="sub sm clamp">{job.description}</p>
    <SkillTags match={match} />
    {reasons.length > 0 && <p className="sm dim">{reasons.slice(0, abroad ? 2 : 1).join(' ')}</p>}
    <div className="row sp foot">{foot}<span className="lk sm">{i18n.t('İlanı incele')} <Go /></span></div>
  </li>;
}

const PostedLabel = ({ job, en }) => <span className="row wrap tight sm dim"><Ic n="date" s={18} />{isNew(job.postedAt) && <span className="tag am">{en ? 'New' : 'Yeni'}</span>}{job.isEntryLevel && <span className="tag">Junior</span>}{postedLabel(job.postedAt, en)}</span>;

function DemandList({ title, items, total, tone, en }) {
  return <div className="stack"><h3>{title}</h3><ul className="row wrap chips">{items.map((item) => <li key={item.name} className={`tag ${tone}`}>{i18n.t(item.name)} <b>{item.count}</b></li>)}</ul><span className="sr">{en ? `out of ${total} listings` : `${total} ilan içinde`}</span></div>;
}

function MarketSummary({ have, missing, total, en, onOpenRoadmap, onOpenResources }) {
  return <section className="card demand" aria-labelledby="market-title">
    <div className="stack"><h2 id="market-title">{en ? `What ${total} European listings ask for` : `${total} Avrupa ilanı senden ne istiyor?`}</h2><p className="sub sm">{en ? 'Numbers show how many of these listings mention each skill.' : 'Rakamlar, becerinin kaç ilanda geçtiğini gösterir.'}</p></div>
    <div className="two">
      {have.length > 0 && <DemandList title={en ? 'Skills you already have' : 'Sahip olduğun beceriler'} items={have} total={total} tone="ok" en={en} />}
      {missing.length > 0 && <DemandList title={en ? 'In demand, not in your profile yet' : 'İlanlarda sık geçen, profilinde olmayanlar'} items={missing} total={total} tone="" en={en} />}
    </div>
    {missing.length > 0 && (onOpenRoadmap || onOpenResources) && <div className="row wrap">{onOpenRoadmap && <button type="button" onClick={onOpenRoadmap} className="btn g sm">{en ? 'See my roadmap' : 'Yol haritama git'}</button>}{onOpenResources && <button type="button" onClick={onOpenResources} className="btn g sm">{en ? 'Learning resources' : 'Öğrenme kaynakları'}</button>}</div>}
  </section>;
}

const PreparePanel = ({ en, onPrepare }) => <section className="card stack"><h3>{en ? 'Not ready yet?' : 'Henüz hazır değil misin?'}</h3><p className="sub sm">{en ? 'Close the skill gap, fit your CV, practise the interview, then apply. Five steps for this job.' : 'Eksik beceri, CV, mülakat provası ve başvuru: bu ilana 5 adımda hazırlan.'}</p><button type="button" onClick={onPrepare} className="btn g">{en ? 'Prepare for this job' : 'Bu ilana hazırlan'} <Go /></button></section>;

/* İlan ayrıntısı: Pathora ve yurt dışı ilanlarında aynı düzen. Sahne yalnız eşleşen becerileri bağlar, puan göstermez. */
function JobDetail({ job, match, reasons, when, en, onBack, onOpenRoadmap, onPrepare, children }) {
  const matched = match?.matchedSkills ?? [];
  const missing = match?.missingSkills ?? [];
  const links = [...matched.map(() => 1), ...missing.map(() => 0)].slice(0, 4);
  return <><Back onClick={onBack}>{i18n.t('İlanlara dön')}</Back>
    <div className="jd2">
      <div className="stack g22">
        <section className="card jh">
          <Scene name="match" className="jscene" eager state={{ links }} label={en ? `${matched.length} of the ${matched.length + missing.length} skills named are on your profile` : `İlanda geçen ${matched.length + missing.length} beceriden ${matched.length} tanesi profilinde`} />
          <div className="stack bd"><div className="row top"><CompanyLogo name={job.companyName} /><div><h2 className="h2x brk">{job.title}</h2><p className="sub brk">{job.companyName}</p></div></div><JobFacts job={job} />{when && <p className="meta"><span><Ic n="date" />{when}</span></p>}</div>
        </section>
        <section className="card stack"><div className="brk whitespace-pre-wrap">{job.description}</div><SkillTags match={match} />{onOpenRoadmap && missing.length > 0 && <More onClick={onOpenRoadmap}>{en ? 'Plan these skills in my roadmap' : 'Bu becerileri yol haritamda planla'}</More>}</section>
        <section className="card stack"><h2>{i18n.t('Bu ilan neden ilgini çekebilir?')}</h2>
          {reasons.length ? <ul className="pl">{reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul> : <p className="sub">{i18n.t('Profilindeki hedef, çalışma tercihleri veya kaydettiğin becerilerle ilanın metni arasında açık bir eşleşme bulamadık. İlanı yine de inceleyip başvurabilirsin.')}</p>}
          <p className="sm dim">{i18n.t('Bu açıklama kayıtlı bilgilerin ve ilan metninin karşılaştırmasıdır; uygunluk puanı ya da işe alınma tahmini değildir.')}</p></section>
      </div>
      <div className="stack g22 stickcol">{children}{onPrepare && <PreparePanel en={en} onPrepare={() => onPrepare(job.id)} />}</div>
    </div></>;
}

export function CandidateJobsScreen({ runAuthenticated, onOpenCvs, onOpenRoadmap, onOpenResources, onPrepare }) {
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [cvs, setCvs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [search, setSearch] = useState('');
  const [view, setView] = useState('jobs');
  const [cvId, setCvId] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [profile, setProfile] = useState(null);
  const [matches, setMatches] = useState([]);
  const [intlMatches, setIntlMatches] = useState([]);
  const [sortBySkills, setSortBySkills] = useState(false);
  const [modelFilter, setModelFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [international, setInternational] = useState([]);
  const [feedFailed, setFeedFailed] = useState({ international: false, matches: false });
  const [scope, setScope] = useState('local');
  const [missingSkills, setMissingSkills] = useState([]);
  const [entryOnly, setEntryOnly] = useState(false);
  const [selectedIntl, setSelectedIntl] = useState(null);
  const [matchedOnly, setMatchedOnly] = useState(true);
  const [page, setPage] = useState(1);
  const listTop = useRef(null);

  useEffect(() => {
    let active = true;
    jobApi.international().then((value) => { if (active) setInternational(value); }).catch(() => { if (active) setFeedFailed((value) => ({ ...value, international: true })); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    runAuthenticated(jobApi.matches).then((value) => { if (active) setMatches(value); }).catch(() => { if (active) setFeedFailed((value) => ({ ...value, matches: true })); });
    runAuthenticated(jobApi.internationalMatches).then((value) => { if (active) setIntlMatches(value); }).catch(() => { if (active) { setMatchedOnly(false); setFeedFailed((value) => ({ ...value, matches: true })); } });
    return () => { active = false; };
  }, [runAuthenticated]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([runAuthenticated(careerProfileApi.getCareerProfile), runAuthenticated((token) => roadmapApi.get(token))]).then(([career, roadmap]) => {
      if (!active) { return; }
      if (career.status === 'fulfilled') { setProfile(career.value); }
      if (roadmap.status === 'fulfilled') { setMissingSkills(roadmap.value.skills.filter((skill) => !skill.selected).map((skill) => skill.name)); }
    });
    return () => { active = false; };
  }, [runAuthenticated]);

  async function refresh() {
    const [published, mine, files] = await Promise.all([
      runAuthenticated(jobApi.published),
      runAuthenticated(jobApi.myApplications),
      runAuthenticated(cvApi.list),
    ]);
    setJobs(published);
    setApplications(mine);
    setCvs(files);
    setCvId((current) => current || files.find((file) => file.isPrimary)?.id || files[0]?.id || '');
  }

  useEffect(() => {
    let active = true;
    Promise.all([
      runAuthenticated(jobApi.published),
      runAuthenticated(jobApi.myApplications),
      runAuthenticated(cvApi.list),
    ]).then(([published, mine, files]) => {
      if (!active) {
        return;
      }
      setJobs(published);
      setApplications(mine);
      setCvs(files);
      setCvId(files.find((file) => file.isPrimary)?.id || files[0]?.id || '');
    }).catch((cause) => {
      if (active) {
        setError(cause.message);
      }
    }).finally(() => {
      if (active) {
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [runAuthenticated]);

  const matchByJob = useMemo(() => new Map([...matches, ...intlMatches].map((item) => [item.jobId, item])), [matches, intlMatches]);
  const visibleJobs = useMemo(() => jobs.filter((job) => {
    const text = `${job.title} ${job.companyName} ${job.location ?? ''}`.toLocaleLowerCase('tr-TR');
    return text.includes(search.trim().toLocaleLowerCase('tr-TR')) && (!modelFilter || job.workModel === modelFilter) && (!typeFilter || job.employmentType === typeFilter);
  }).sort((a, b) => sortBySkills ? (matchByJob.get(b.id)?.matchedCount ?? 0) - (matchByJob.get(a.id)?.matchedCount ?? 0) : 0), [jobs, search, sortBySkills, matchByJob, modelFilter, typeFilter]);
  const matchedJobs = jobs.filter((job) => (matchByJob.get(job.id)?.matchedSkills?.length ?? 0) > 0).slice(0, 4);
  const growthJobs = jobs.filter((job) => matchByJob.get(job.id)?.missingSkills?.some((name) => missingSkills.includes(name))).slice(0, 4);
  const activeApplication = selectedJob && applications.find((item) => item.jobId === selectedJob.id && item.status !== 'geri_cekildi');
  const internationalList = useMemo(() => rankInternationalJobs(international, matchByJob, { onlyRelevant: matchedOnly, sortByScore: sortBySkills }).filter((job) => {
    if (entryOnly && !job.isEntryLevel) return false;
    const text = `${job.title} ${job.companyName} ${job.location ?? ''}`.toLocaleLowerCase('tr-TR');
    return text.includes(search.trim().toLocaleLowerCase('tr-TR')) && (!modelFilter || job.workModel === modelFilter) && (!typeFilter || job.employmentType === typeFilter);
  }), [international, matchByJob, matchedOnly, sortBySkills, entryOnly, search, modelFilter, typeFilter]);
  const demandHave = useMemo(() => marketDemand(intlMatches, 'matchedSkills').slice(0, 5), [intlMatches]);
  const demandMissing = useMemo(() => marketDemand(intlMatches, 'missingSkills').filter((item) => missingSkills.includes(item.name)).slice(0, 5), [intlMatches, missingSkills]);
  const entryCount = useMemo(() => international.filter((job) => job.isEntryLevel).length, [international]);
  const matchedInternational = useMemo(() => rankInternationalJobs(international, matchByJob).length, [international, matchByJob]);
  const list = scope === 'international' ? internationalList : visibleJobs;
  const pageCount = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const pageItems = list.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  useEffect(() => { setPage(1); }, [scope, search, modelFilter, typeFilter, sortBySkills, matchedOnly, entryOnly]);
  function goToPage(next) {
    setPage(next);
    listTop.current?.scrollIntoView({ block: 'start' });
  }
  const reasonsFor = (job) => explainJob(job, profile, matchByJob.get(job.id)?.matchedSkills ?? [], i18n.language === 'en' ? 'en' : 'tr', (skill) => i18n.t(skill));

  async function apply(event) {
    event.preventDefault();
    if (!selectedJob || busy) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      const created = await runAuthenticated((token) => jobApi.apply(token, selectedJob.id, {
        cvFileId: cvId || null,
        coverLetter: coverLetter.trim() || null,
      }));
      setApplications((items) => [created, ...items]);
      setNotice(i18n.t('Başvurun gönderildi.'));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  async function draftCoverLetter() {
    if (!selectedJob || busy) return;
    setBusy(true); setError('');
    try {
      const result = await runAuthenticated((token) => jobApi.draftCoverLetter(token, selectedJob.id, i18n.language === 'en' ? 'en' : 'tr'));
      setCoverLetter(result.text);
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  }

  async function withdraw(applicationId) {
    if (busy) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      await runAuthenticated((token) => jobApi.withdraw(token, applicationId));
      setApplications((items) => items.map((item) => item.id === applicationId ? { ...item, status: 'geri_cekildi' } : item));
      setNotice(i18n.t('Başvurun geri çekildi.'));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  async function openJob(job) {
    setError('');
    setNotice('');
    try {
      const current = await runAuthenticated((token) => jobApi.get(token, job.id));
      if (current.status !== 'yayinda' || (current.applicationDeadline && new Date(current.applicationDeadline) <= new Date())) {
        setJobs((items) => items.filter((item) => item.id !== job.id));
        setError(i18n.t('Bu ilan artık başvuru kabul etmiyor.'));
        return;
      }
      setSelectedJob(current);
      setView('detail');
    } catch (cause) {
      setError(cause.message);
      await refresh().catch(() => {});
    }
  }

  // “İlana hazırlan” ekranından gelindiğinde ilgili ilan doğrudan açılır.
  useEffect(() => {
    const linkedJob = new URLSearchParams(window.location.search).get('job');
    if (linkedJob) {
      window.history.replaceState(null, '', '/candidate-jobs');
      if (linkedJob.startsWith('arbeitnow:')) {
        setScope('international');
        jobApi.internationalJob(linkedJob).then((job) => { setSelectedIntl(job); setView('intl-detail'); }).catch((cause) => setError(cause.message));
      } else openJob({ id: linkedJob });
    }
  }, []);

  const en = i18n.language === 'en';
  const statusLabels = { gonderildi: i18n.t("Gönderildi"), inceleniyor: i18n.t("İnceleniyor"), mulakat: i18n.t("Mülakat"), teklif: i18n.t('Teklif'), reddedildi: i18n.t('Reddedildi'), geri_cekildi: i18n.t("Geri çekildi") };
  const shortcutGroups = [[en ? 'Matches your skills' : 'Becerilerine uyanlar', matchedJobs, 'matchedSkills'], [en ? 'Worth growing into' : 'Gelişmek için uygun', growthJobs, 'missingSkills']].filter(([, items]) => items.length > 0);
  const activeCount = applications.filter((item) => item.status !== 'geri_cekildi').length;
  const filtersActive = Boolean(search.trim() || modelFilter || typeFilter || entryOnly);
  const clearFilters = () => { setSearch(''); setModelFilter(''); setTypeFilter(''); setEntryOnly(false); };

  if (view === 'intl-detail' && selectedIntl) return <main className="in"><JobDetail job={selectedIntl} match={matchByJob.get(selectedIntl.id)} reasons={reasonsFor(selectedIntl)} when={postedLabel(selectedIntl.postedAt, en)} en={en} onBack={() => { setView('jobs'); setSelectedIntl(null); }} onOpenRoadmap={onOpenRoadmap} onPrepare={onPrepare}>
    <section className="card on stack apply"><h2>{en ? 'Apply' : 'Başvur'}</h2><p className="sub">{en ? 'This listing is hosted by the employer’s own site. You apply there, not through Pathora.' : 'Bu ilan işverenin kendi sitesinde yayınlanıyor. Başvuru Pathora üzerinden değil, orada yapılır.'}</p><a href={selectedIntl.applyUrl} target="_blank" rel="noopener noreferrer" className="btn a wide">{en ? 'Apply on source site' : 'İlan sitesinde başvur'}<Ic n="link" s={18} /></a><p className="sm dim">{en ? 'Source' : 'Kaynak'}: <a href={selectedIntl.sourceUrl} target="_blank" rel="noopener noreferrer">{selectedIntl.source}</a></p></section>
  </JobDetail></main>;

  if (!loading && view === 'detail' && selectedJob) return <main className="in">
    {error && <p role="alert" className="msg bad mb-4">{error}</p>}{notice && <p role="status" className="msg ok mb-4">{notice}</p>}
    <JobDetail job={selectedJob} match={matchByJob.get(selectedJob.id)} reasons={reasonsFor(selectedJob)} when={`${i18n.t('Son başvuru:')} ${formatDate(selectedJob.applicationDeadline)}`} en={en} onBack={() => setView('jobs')} onPrepare={onPrepare}>
      {activeApplication ? <section className="card stack apply"><h2>{i18n.t('Başvur')}</h2><p className="tag ok self"><Ic n="ok" s={16} />{i18n.t('Bu ilana başvurdun.')}</p><More onClick={() => setView('applications')}>{en ? 'My applications' : 'Başvurularım'}</More></section>
        : <form onSubmit={apply} className="card stack apply"><h2>{i18n.t('Başvur')}</h2>
          {cvs.length === 0 ? <p className="sub sm">{i18n.t('CV eklemeden de başvurabilirsin. CV yüklemek istersen')} <button type="button" onClick={onOpenCvs} className="alink">{i18n.t('CV Dosyalarım')}</button> {i18n.t('ekranına git.')}</p>
            : <label className="f">{i18n.t('CV dosyası')}<select value={cvId} onChange={(event) => setCvId(event.target.value)}><option value="">{i18n.t('CV ekleme')}</option>{cvs.map((file) => <option key={file.id} value={file.id}>{file.fileName || file.originalFileName || i18n.t('CV dosyası')}{file.isPrimary ? ` · ${i18n.t('Birincil')}` : ''}</option>)}</select></label>}
          <button type="button" disabled={busy} onClick={draftCoverLetter} className="btn g">{en ? 'Draft with AI' : 'Yapay zekâ ile ön yazı taslağı'}</button>
          <label className="f">{i18n.t('Ön yazı (isteğe bağlı)')}<textarea maxLength={3000} rows={6} value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} placeholder={i18n.t('Bu pozisyona neden başvurduğunu anlat.')} /></label>
          <button type="submit" disabled={busy} className="btn a wide">{busy ? i18n.t('Gönderiliyor...') : i18n.t('Başvuruyu gönder')} <Go /></button>
        </form>}
    </JobDetail></main>;

  return <main className="in">
    <Head title={i18n.t('İş fırsatları')} text={i18n.t('Yayımdaki ilanları incele ve uygun pozisyonlara başvur.')} />
    <div className="seg big" role="tablist" aria-label={i18n.t('İş ilanları görünümü')}>
      <button type="button" role="tab" aria-selected={view !== 'applications'} onClick={() => { setView('jobs'); setSelectedJob(null); setError(''); }}>{i18n.t('İlanlar')} {!loading && <span className="dim">{jobs.length}</span>}</button>
      <button type="button" role="tab" aria-selected={view === 'applications'} onClick={() => { setView('applications'); setError(''); }}>{en ? 'My applications' : 'Başvurularım'} <span className="dim">{activeCount}</span></button>
    </div>
    {error && <p role="alert" className="msg bad sec1">{error}</p>}{notice && <p role="status" className="msg ok sec1">{notice}</p>}
    {scope === 'international' && feedFailed.international && <p role="alert" className="msg bad sec1">{en ? 'International listings could not be loaded. Refresh the page to try again.' : 'Uluslararası ilanlar yüklenemedi. Sayfayı yenileyip tekrar dene.'}</p>}
    {feedFailed.matches && <p role="status" className="msg sec1">{en ? 'Match scores could not be loaded right now. Listings are still shown.' : 'Eşleşme yüzdeleri şu an yüklenemedi. İlanlar yine de listeleniyor.'}</p>}
    {loading ? <PathoraLoader key={view === 'applications' ? 'applications' : 'jobs'} message={view === 'applications' ? i18n.t('Başvuruların getiriliyor…') : i18n.t('İş ilanları getiriliyor…')} />
      : view === 'applications' ? <section className="sec0">
        {applications.length === 0 ? <Empty as="h2" title={i18n.t('Henüz başvurun yok.')} text={en ? 'Applications you send will appear here with their progress.' : 'Gönderdiğin başvurular ilerleme durumuyla burada görünür.'}><button type="button" onClick={() => setView('jobs')} className="btn p">{en ? 'Browse jobs' : 'İlanlara göz at'} <Go /></button></Empty>
          : <ul className="stack">{applications.map((item) => { const job = jobs.find((entry) => entry.id === item.jobId); const companyName = job?.companyName || item.companyName; return <li key={item.id} className="card stack appc">
            <div className="row sp top apphead"><div className="row top"><CompanyLogo name={companyName} /><div><h2 className="h3 brk">{job?.title || item.jobTitle || i18n.t('Arşivlenmiş veya kapanmış ilan')}</h2><p className="sm dim brk">{companyName && `${companyName} · `}{!job && item.jobTitle && `${en ? 'Listing closed' : 'İlan kapandı'} · `}{en ? 'Applied' : 'Başvuru'} {formatDate(item.createdAt)}</p></div></div>
              <div className="row appact"><span className={`tag ${statusTagTone(item.status)}`}>{statusLabels[item.status] ?? item.status}</span>{pipeline.includes(item.status) && <button type="button" disabled={busy} onClick={() => withdraw(item.id)} className="btn g sm danger">{i18n.t('Başvuruyu geri çek')}</button>}</div></div>
            <ApplicationProgress status={item.status} labels={statusLabels} />
          </li>; })}</ul>}</section>
      : <>
        <div className="stack filters">
          <div className="row wrap">
            <div className="seg" role="group" aria-label={en ? 'Listing source' : 'İlan kaynağı'}>
              <button type="button" aria-pressed={scope === 'local'} onClick={() => setScope('local')}>Pathora <span className="dim">{jobs.length}</span></button>
              <button type="button" aria-pressed={scope === 'international'} onClick={() => setScope('international')}>{en ? 'International' : 'Uluslararası'} <span className="dim">{international.length}</span></button>
            </div>
            <label className="search grow"><Ic n="find" /><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={i18n.t('Pozisyon, şirket veya konum ara')} aria-label={i18n.t('İlanlarda ara')} /></label>
          </div>
          <div className="fl overflow-x-auto" role="group" aria-label={en ? 'Filters' : 'Filtreler'}>
            {scope === 'international' && <button type="button" className="chip" aria-pressed={entryOnly} onClick={() => setEntryOnly((value) => !value)}>{en ? `Junior & intern (${entryCount})` : `Junior ve stajyer (${entryCount})`}</button>}
            {Object.entries(workModels).filter(([key]) => scope === 'local' || key !== 'hibrit').map(([key, label]) => <button key={key} type="button" className="chip" aria-pressed={modelFilter === key} onClick={() => setModelFilter((value) => value === key ? '' : key)}>{i18n.t(label)}</button>)}
            <span className="vr" />
            {Object.entries(employmentTypes).map(([key, label]) => <button key={key} type="button" className="chip" aria-pressed={typeFilter === key} onClick={() => setTypeFilter((value) => value === key ? '' : key)}>{i18n.t(label)}</button>)}
            <span className="vr" />
            <button type="button" className="chip" onClick={() => setSortBySkills((value) => !value)} aria-pressed={sortBySkills}><Ic n="aim" s={18} />{en ? 'Best skill match first' : 'Becerilerime göre sırala'}</button>
          </div>
        </div>
        {scope === 'local' && !filtersActive && matchedInternational > 0 && <div className="banner row sp wrap"><p>{en ? `${matchedInternational} international listings match your profile. They are kept separate from the list below.` : `Profiline uyan ${matchedInternational} uluslararası ilan var. Aşağıdaki listeden ayrı tutuluyor.`}</p><More onClick={() => setScope('international')}>{en ? 'View international' : 'Uluslararası ilanlara bak'}</More></div>}
        {scope === 'international' && <><p className="banner">{en ? 'Real English-language listings from Europe that do not require another language. You apply on the employer’s own site, not through Pathora.' : 'Avrupa’dan, İngilizce dışında dil şartı olmayan gerçek ilanlar. Başvuru Pathora üzerinden değil, ilanın kendi sitesinde yapılır.'}</p><label className="ck"><input type="checkbox" checked={matchedOnly} onChange={(event) => setMatchedOnly(event.target.checked)} /><span>{en ? 'Only matches for my profile' : 'Sadece profilime uyanlar'}</span></label></>}
        {scope === 'international' && international.length > 0 && (demandHave.length > 0 || demandMissing.length > 0) && <MarketSummary have={demandHave} missing={demandMissing} total={international.length} en={en} onOpenRoadmap={onOpenRoadmap} onOpenResources={onOpenResources} />}
        {scope === 'local' && !filtersActive && shortcutGroups.length > 0 && <div className="duo sec0">{shortcutGroups.map(([title, items, field]) => <section key={title}><h2>{title}</h2><ul className="card list sec1">{items.slice(0, 3).map((job) => <li key={job.id}><button type="button" onClick={() => openJob(job)} className="jrow"><CompanyLogo name={job.companyName} /><span><strong className="block brk">{job.title}</strong><span className="sm dim brk">{job.companyName}</span><span className="row wrap chips">{(matchByJob.get(job.id)?.[field]?.slice(0, 3) ?? []).map((name) => <span key={name} className={`tag ${field === 'matchedSkills' ? 'ok' : ''}`}>{i18n.t(name)}</span>)}</span></span><Go /></button></li>)}</ul></section>)}</div>}
        <section className="sec0">
          <div ref={listTop} className="row sp scroll-mt-24"><h2>{scope === 'international' ? (en ? 'International opportunities' : 'Uluslararası fırsatlar') : (en ? 'All jobs' : 'Tüm ilanlar')}</h2><p className="dim" aria-live="polite">{list.length} {en ? 'jobs' : 'ilan'}</p></div>
          {list.length > 0 ? <ul className="cards">{pageItems.map((job) => scope === 'international'
            ? <JobCard key={job.id} abroad job={job} match={matchByJob.get(job.id)} reasons={reasonsFor(job)} foot={<PostedLabel job={job} en={en} />} onOpen={() => { setSelectedIntl(job); setView('intl-detail'); }} />
            : <JobCard key={job.id} job={job} match={matchByJob.get(job.id)} reasons={reasonsFor(job)} foot={<DeadlineLabel value={job.applicationDeadline} />} onOpen={() => openJob(job)} />)}</ul>
            : <div className="card stack empty sec1"><p className="sub">{scope === 'local' ? (jobs.length === 0 ? i18n.t('Şu anda yayında iş ilanı bulunmuyor.') : i18n.t('Aramana uygun ilan bulunamadı.'))
              : international.length === 0 ? (en ? 'International listings are unavailable right now. Please try again later.' : 'Uluslararası ilanlara şu an ulaşılamıyor. Lütfen daha sonra tekrar dene.') : matchedOnly && !filtersActive ? (en ? 'No international listing matches your target role or saved skills yet. Add skills to your profile or show all listings.' : 'Hedef rolün veya kayıtlı becerilerinle eşleşen uluslararası ilan henüz yok. Profiline beceri ekleyebilir ya da tüm ilanları gösterebilirsin.') : i18n.t('Aramana uygun ilan bulunamadı.')}</p>
              {scope === 'local' ? filtersActive && <button type="button" onClick={clearFilters} className="btn g">{en ? 'Clear filters' : 'Filtreleri temizle'}</button> : matchedOnly && <button type="button" onClick={() => setMatchedOnly(false)} className="btn g">{en ? 'Show all international listings' : 'Tüm uluslararası ilanları göster'}</button>}</div>}
          <Pagination page={safePage} pages={pageCount} onChange={goToPage} en={en} />
        </section>
      </>}
  </main>;
}
