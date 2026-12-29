import i18n from '../../i18n.js';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Briefcase, CalendarDays, Check, CheckCircle2, Laptop, MapPin, Search, Sparkles, X, ExternalLink, Globe, ChevronLeft, ChevronRight, GraduationCap, TrendingUp } from 'lucide-react';
import { cvApi } from '../profile/api/cvApi.js';
import { daysSince, daysUntil } from './recruitment.js';
import { jobApi } from './jobApi.js';
import { careerProfileApi } from '../profile/api/careerProfileApi.js';
import { roadmapApi } from '../roadmap/roadmapApi.js';
import { explainJob, rankInternationalJobs, marketDemand } from './jobRecommendation.js';

const workModels = { uzaktan: 'Uzaktan', hibrit: 'Hibrit', ofis: 'Ofis' };
const employmentTypes = { tam_zamanli: 'Tam zamanlı', yari_zamanli: 'Yarı zamanlı', staj: 'Staj', sozlesmeli: 'Sözleşmeli' };
const displaySkills = (names) => names.map((name) => i18n.t(name)).join(', ');

function formatDate(value) {
  if (!value) {
    return i18n.t('Belirtilmedi');
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? i18n.t('Belirtilmedi') : new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-US' : 'tr-TR', { dateStyle: 'medium' }).format(date);
}

const markTones = ['bg-wash text-ink', 'bg-ok-bg text-ok', 'bg-accent/20 text-accent-ink', 'bg-[#DCE6F2] text-link'];
function CompanyMark({ name, large = false }) {
  const label = (name || '?').trim();
  const letter = label.charAt(0).toLocaleUpperCase('tr-TR');
  const tone = markTones[[...label].reduce((sum, char) => sum + char.charCodeAt(0), 0) % markTones.length];
  return <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-lg font-display font-semibold ${tone} ${large ? 'size-16 text-3xl' : 'size-12 text-xl'}`}>{letter}</span>;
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
  if (days === null) return <span className="inline-flex items-center gap-1.5 text-sm text-muted"><CalendarDays size={15} aria-hidden="true" />{i18n.t('Belirtilmedi')}</span>;
  const urgent = days <= 3;
  const text = days === 0 ? (en ? 'Closes today' : 'Bugün son gün') : days === 1 ? (en ? '1 day left' : '1 gün kaldı') : (en ? `${days} days left` : `${days} gün kaldı`);
  return <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${urgent ? 'text-danger' : 'text-muted'}`}><CalendarDays size={15} aria-hidden="true" />{text}</span>;
}

function JobFacts({ job, quiet = false }) {
  const item = quiet ? 'inline-flex items-center gap-1.5 text-sm text-muted' : 'inline-flex items-center gap-1.5 rounded-md border border-line bg-paper px-2.5 py-1 text-sm text-ink';
  return <ul className={`flex flex-wrap ${quiet ? 'gap-x-4 gap-y-1.5' : 'gap-2'}`}>
    <li className={item}><MapPin size={15} className="shrink-0" aria-hidden="true" />{job.location || i18n.t('Konum belirtilmedi')}</li>
    <li className={item}><Laptop size={15} className="shrink-0" aria-hidden="true" />{i18n.t(workModels[job.workModel] ?? job.workModel)}</li>
    <li className={item}><Briefcase size={15} className="shrink-0" aria-hidden="true" />{i18n.t(employmentTypes[job.employmentType] ?? job.employmentType)}</li>
  </ul>;
}

function SkillTags({ match }) {
  const matched = match?.matchedSkills?.slice(0, 3) ?? [];
  const missing = match?.missingSkills?.slice(0, Math.max(0, 4 - matched.length)) ?? [];
  if (matched.length === 0 && missing.length === 0) return null;
  return <ul className="mt-4 flex flex-wrap gap-1.5" aria-label={i18n.language === 'en' ? 'Skills' : 'Beceriler'}>
    {matched.map((name) => <li key={`m-${name}`} className="inline-flex items-center gap-1 rounded-md bg-ok-bg px-2 py-1 text-[13px] font-semibold text-ok"><Check size={13} aria-hidden="true" />{i18n.t(name)}</li>)}
    {missing.map((name) => <li key={`x-${name}`} className="rounded-md bg-wash px-2 py-1 text-[13px] font-semibold text-muted">{i18n.t(name)}</li>)}
  </ul>;
}

const pipeline = ['gonderildi', 'inceleniyor', 'mulakat', 'teklif'];

function ApplicationProgress({ status, labels }) {
  const index = pipeline.indexOf(status);
  const ended = index === -1;
  return <ol className="grid grid-cols-4 gap-1.5" aria-label={ended ? labels[status] : labels[pipeline[index]]}>
    {pipeline.map((step, position) => {
      const reached = !ended && position <= index;
      const current = !ended && position === index;
      return <li key={step} className="min-w-0">
        <span className={`block h-1.5 rounded-sm ${reached ? (status === 'teklif' ? 'bg-ok' : 'bg-ink') : 'bg-line'}`} aria-hidden="true" />
        <span className={`mt-1.5 hidden truncate text-xs sm:block ${current ? 'font-semibold text-ink' : 'text-soft'}`}>{labels[step]}</span>
      </li>;
    })}
  </ol>;
}

const PAGE_SIZE = 8;

function pageWindow(page, pages) {
  const set = new Set([1, pages, page - 1, page, page + 1]);
  const numbers = [...set].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return numbers.flatMap((n, i) => (i > 0 && n - numbers[i - 1] > 1 ? ['gap-' + n, n] : [n]));
}

function Pagination({ page, pages, onChange, en }) {
  if (pages <= 1) return null;
  const btn = 'inline-flex size-10 items-center justify-center rounded-md border text-sm font-semibold tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-40';
  return <nav className="mt-8 flex items-center justify-between gap-3 sm:justify-center" aria-label={en ? 'Pagination' : 'Sayfalama'}>
    <button type="button" disabled={page === 1} onClick={() => onChange(page - 1)} aria-label={en ? 'Previous page' : 'Önceki sayfa'} className={`${btn} border-line-strong bg-surface text-ink hover:bg-wash`}><ChevronLeft size={18} aria-hidden="true" /></button>
    <p className="text-sm font-semibold text-ink sm:hidden" aria-live="polite">{en ? `Page ${page} of ${pages}` : `Sayfa ${page} / ${pages}`}</p>
    <ol className="hidden items-center gap-1.5 sm:flex">{pageWindow(page, pages).map((item) => typeof item === 'string'
      ? <li key={item} className="px-1 text-soft" aria-hidden="true">…</li>
      : <li key={item}><button type="button" onClick={() => onChange(item)} aria-current={item === page ? 'page' : undefined} aria-label={en ? `Page ${item}` : `Sayfa ${item}`} className={`${btn} ${item === page ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink hover:bg-wash'}`}>{item}</button></li>)}</ol>
    <button type="button" disabled={page === pages} onClick={() => onChange(page + 1)} aria-label={en ? 'Next page' : 'Sonraki sayfa'} className={`${btn} border-line-strong bg-surface text-ink hover:bg-wash`}><ChevronRight size={18} aria-hidden="true" /></button>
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

function InternationalCard({ job, reasons, en, matched, missing, onOpen }) {
  const posted = postedLabel(job.postedAt, en);
  return <li className="group relative flex min-w-0 flex-col rounded-md border border-line-strong bg-surface p-5 transition-colors hover:border-ink focus-within:border-ink">
    <div className="flex flex-wrap items-start gap-4"><CompanyMark name={job.companyName} />
      <div className="min-w-0 flex-[1_1_9rem]"><h3 className="text-lg font-semibold leading-snug text-ink [overflow-wrap:anywhere]"><button type="button" onClick={onOpen} className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">{job.title}</button></h3><p className="mt-0.5 text-base text-muted">{job.companyName}</p></div>
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <span className="inline-flex items-center gap-1 rounded-md border border-line-strong bg-wash px-2 py-1 text-[13px] font-semibold text-ink"><Globe size={13} aria-hidden="true" />{en ? 'International' : 'Uluslararası'}</span>
        {matched.length > 0 && <span className="inline-flex items-center gap-1 rounded-md bg-ok-bg px-2 py-1 text-[13px] font-semibold text-ok"><Check size={13} aria-hidden="true" />{en ? `${matched.length} matching` : `${matched.length} eşleşme`}</span>}
      </div></div>
    <div className="mt-4"><JobFacts job={job} quiet /></div>
    <p className="mt-4 line-clamp-2 text-[15px] leading-6 text-muted">{job.description}</p>
    <SkillTags match={{ matchedSkills: matched, missingSkills: missing }} />
    {reasons.length > 0 && <p className="mt-4 flex items-start gap-2 text-sm leading-6 text-ink"><Sparkles size={15} className="mt-1 shrink-0 text-accent-ink" aria-hidden="true" /><span>{reasons.slice(0, 2).join(' ')}</span></p>}
    <div className="mt-auto pt-5"><div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line pt-4"><span className="inline-flex flex-wrap items-center gap-2 text-sm text-muted">{isNew(job.postedAt) && <span className="rounded-md bg-accent/20 px-1.5 py-0.5 text-xs font-semibold text-accent-ink">{en ? 'New' : 'Yeni'}</span>}{job.isEntryLevel && <span className="inline-flex items-center gap-1 text-xs font-semibold text-ink"><GraduationCap size={14} aria-hidden="true" />Junior</span>}{posted}</span><span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">{en ? 'View listing' : 'İlanı incele'}<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden="true" /></span></div></div>
  </li>;
}

function DemandList({ title, items, total, tone, en }) {
  return <div className="min-w-0 flex-1"><h3 className="text-sm font-semibold text-ink">{title}</h3>
    <ul className="mt-2 flex flex-wrap gap-1.5">{items.map((item) => <li key={item.name} className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[13px] font-semibold ${tone}`}>{i18n.t(item.name)}<span className="font-medium tabular-nums opacity-80">{item.count}</span></li>)}</ul>
    <span className="sr-only">{en ? `out of ${total} listings` : `${total} ilan içinde`}</span></div>;
}

function MarketSummary({ have, missing, total, en, onOpenRoadmap, onOpenResources }) {
  const btn = 'inline-flex min-h-10 items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3.5 text-sm font-semibold text-ink hover:bg-wash';
  return <section className="mt-6 rounded-md border border-line-strong bg-surface p-5" aria-labelledby="market-title">
    <h2 id="market-title" className="flex items-center gap-2 font-display text-xl font-semibold text-ink"><TrendingUp size={18} className="text-muted" aria-hidden="true" />{en ? `What ${total} European listings ask for` : `${total} Avrupa ilanı senden ne istiyor?`}</h2>
    <p className="mt-1 text-sm leading-6 text-muted">{en ? 'Numbers show how many of these listings mention each skill.' : 'Rakamlar, becerinin kaç ilanda geçtiğini gösterir.'}</p>
    <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:gap-8">
      {have.length > 0 && <DemandList title={en ? 'Skills you already have' : 'Sahip olduğun beceriler'} items={have} total={total} tone="bg-ok-bg text-ok" en={en} />}
      {missing.length > 0 && <DemandList title={en ? 'In demand, not in your profile yet' : 'İlanlarda sık geçen, profilinde olmayanlar'} items={missing} total={total} tone="bg-wash text-ink" en={en} />}
    </div>
    {missing.length > 0 && (onOpenRoadmap || onOpenResources) && <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">{onOpenRoadmap && <button type="button" onClick={onOpenRoadmap} className={btn}>{en ? 'See my roadmap' : 'Yol haritama git'}<ArrowRight size={15} aria-hidden="true" /></button>}{onOpenResources && <button type="button" onClick={onOpenResources} className={btn}>{en ? 'Learning resources' : 'Öğrenme kaynakları'}<ArrowRight size={15} aria-hidden="true" /></button>}</div>}
  </section>;
}

function PreparePanel({ panel, en, onPrepare }) {
  return <div className={`${panel} p-5`}><h3 className="text-lg font-semibold text-ink">{en ? 'Not ready yet?' : 'Henüz hazır değil misin?'}</h3><p className="mt-1 text-base leading-7 text-muted">{en ? 'Close the skill gap, fit your CV, practise the interview, then apply. Five steps for this job.' : 'Eksik beceri, CV, mülakat provası ve başvuru: bu ilana 5 adımda hazırlan.'}</p><button type="button" onClick={onPrepare} className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong bg-surface px-4 text-base font-semibold text-ink hover:bg-wash">{en ? 'Prepare for this job' : 'Bu ilana hazırlan'}<ArrowRight size={17} aria-hidden="true" /></button></div>;
}

function InternationalDetail({ job, reasons, matched, missing, en, panel, onBack, onOpenRoadmap, onPrepare }) {
  const posted = postedLabel(job.postedAt, en);
  return <section className="mt-6"><button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-link hover:text-ink"><ArrowLeft size={17} aria-hidden="true" /> {i18n.t("İlanlara dön")}</button>
    <div className={`${panel} mt-2 flex flex-wrap items-start gap-5 p-6`}><CompanyMark name={job.companyName} large /><div className="min-w-0 flex-1"><h2 className="font-display text-3xl font-semibold text-ink">{job.title}</h2><p className="mt-1 text-lg font-semibold text-link">{job.companyName}</p><div className="mt-4"><JobFacts job={job} /></div></div>{posted && <p className="flex items-center gap-2 rounded-md bg-wash px-3 py-2 text-sm text-ink"><CalendarDays size={16} aria-hidden="true" />{posted}</p>}</div>
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className={`${panel} p-6 sm:p-8`}><div className="whitespace-pre-wrap text-base leading-8 text-ink [overflow-wrap:anywhere]">{job.description}</div></div>
      <div className="space-y-6 lg:sticky lg:top-24">
        <div className={`${panel} p-5`}><h3 className="font-display text-xl font-semibold text-ink">{en ? 'Apply' : 'Başvur'}</h3><p className="mt-2 text-sm leading-6 text-muted">{en ? 'This listing is hosted by the employer’s own site. You apply there, not through Pathora.' : 'Bu ilan işverenin kendi sitesinde yayınlanıyor. Başvuru Pathora üzerinden değil, orada yapılır.'}</p><a href={job.applyUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-ink px-6 text-base font-semibold text-white hover:bg-ink-hover">{en ? 'Apply on source site' : 'İlan sitesinde başvur'}<ExternalLink size={17} aria-hidden="true" /></a><p className="mt-3 text-sm text-muted">{en ? 'Source' : 'Kaynak'}: <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-link underline">{job.source}</a></p></div>
        {onPrepare && <PreparePanel panel={panel} en={en} onPrepare={() => onPrepare(job.id)} />}
        <div className={`${panel} border-accent/60 bg-surface p-5`}><h3 className="flex items-center gap-2 text-lg font-semibold text-ink"><Sparkles size={18} className="text-accent-ink" aria-hidden="true" />{i18n.t("Bu ilan neden ilgini çekebilir?")}</h3>{reasons.length ? <ul className="mt-3 list-disc space-y-1 pl-5 text-base leading-7 text-ink">{reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul> : <p className="mt-2 text-base leading-7 text-muted">{i18n.t("Profilindeki hedef, çalışma tercihleri veya kaydettiğin becerilerle ilanın metni arasında açık bir eşleşme bulamadık. İlanı yine de inceleyip başvurabilirsin.")}</p>}
          <SkillTags match={{ matchedSkills: matched, missingSkills: missing }} />
          {missing.length > 0 && onOpenRoadmap && <button type="button" onClick={onOpenRoadmap} className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-link hover:text-ink">{en ? 'Plan these skills in my roadmap' : 'Bu becerileri yol haritamda planla'}<ArrowRight size={15} aria-hidden="true" /></button>}
          <p className="mt-3 text-sm leading-6 text-muted">{i18n.t("Bu açıklama kayıtlı bilgilerin ve ilan metninin karşılaştırmasıdır; uygunluk puanı ya da işe alınma tahmini değildir.")}</p></div>
      </div>
    </div></section>;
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
  const fieldCls = 'mt-2 min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink';
  const tabCls = (on) => `-mb-px min-h-12 border-b-2 px-1 text-base font-semibold transition-colors ${on ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'}`;
  const panel = 'rounded-md border border-line-strong bg-surface';
  const scopeCls = (on) => `inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded px-4 text-sm font-semibold transition-colors sm:flex-none ${on ? 'bg-ink text-white' : 'text-ink hover:bg-wash'}`;
  const countCls = (on) => `rounded px-1.5 text-xs font-semibold tabular-nums ${on ? 'bg-white/20 text-white' : 'bg-wash text-muted'}`;
  const chipCls = (on) => `inline-flex min-h-10 items-center gap-1.5 rounded-md border px-3.5 text-sm font-semibold transition-colors ${on ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink hover:bg-wash'}`;
  const statusLabels = { gonderildi: i18n.t("Gönderildi"), inceleniyor: i18n.t("İnceleniyor"), mulakat: i18n.t("Mülakat"), teklif: i18n.t('Teklif'), reddedildi: i18n.t('Reddedildi'), geri_cekildi: i18n.t("Geri çekildi") };
  const statusTone = (status) => status === 'teklif' || status === 'mulakat' ? 'bg-ok-bg text-ok' : status === 'reddedildi' ? 'bg-danger-bg text-danger' : status === 'geri_cekildi' ? 'bg-wash text-muted' : 'bg-accent/20 text-accent-ink';
  const shortcutGroups = [[en ? 'Matches your skills' : 'Becerilerine uyanlar', matchedJobs, 'matchedSkills'], [en ? 'Worth growing into' : 'Gelişmek için uygun', growthJobs, 'missingSkills']].filter(([, items]) => items.length > 0);
  const activeCount = applications.filter((item) => item.status !== 'geri_cekildi').length;
  const filtersActive = Boolean(search.trim() || modelFilter || typeFilter || entryOnly);
  return <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 md:py-14">
    <div className="page-in">
      <h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{i18n.t("İş fırsatları")}</h1>
      <p className="mt-3 max-w-[56ch] text-base leading-7 text-muted">{i18n.t("Yayımdaki ilanları incele ve uygun pozisyonlara başvur.")}</p>
      <div className="mt-8 flex gap-8 border-b border-line-strong" role="tablist" aria-label={i18n.t("İş ilanları görünümü")}>
        <button type="button" role="tab" aria-selected={view !== 'applications'} onClick={() => { setView('jobs'); setSelectedJob(null); setError(''); }} className={tabCls(view !== 'applications')}>{i18n.t("İlanlar")}{!loading && <span className="ml-2 text-sm font-medium text-soft">{jobs.length}</span>}</button>
        <button type="button" role="tab" aria-selected={view === 'applications'} onClick={() => { setView('applications'); setError(''); }} className={tabCls(view === 'applications')}>{en ? 'My applications' : 'Başvurularım'}<span className="ml-2 text-sm font-medium text-soft">{activeCount}</span></button>
      </div>
    </div>
    {error && <p role="alert" className="mt-5 rounded-md border border-danger/40 bg-danger-bg p-4 text-base text-danger">{error}</p>}{notice && <p role="status" className="mt-5 rounded-md border border-ok/40 bg-ok-bg p-4 text-base text-ok">{notice}</p>}
    {scope === 'international' && feedFailed.international && <p role="alert" className="mt-5 rounded-md border border-danger/40 bg-danger-bg p-4 text-base text-danger">{en ? 'International listings could not be loaded. Refresh the page to try again.' : 'Uluslararası ilanlar yüklenemedi. Sayfayı yenileyip tekrar dene.'}</p>}
    {feedFailed.matches && <p role="status" className="mt-5 rounded-md border border-line-strong bg-wash p-4 text-base text-ink">{en ? 'Match scores could not be loaded right now. Listings are still shown.' : 'Eşleşme yüzdeleri şu an yüklenemedi. İlanlar yine de listeleniyor.'}</p>}
    {loading ? <p className="mt-8 text-base text-muted">{i18n.t("İlanlar yükleniyor...")}</p> : view === 'applications' ? <section className="mt-8">
      {applications.length === 0 ? <div className={`${panel} flex flex-col items-center px-6 py-14 text-center`}><Briefcase size={28} className="text-soft" aria-hidden="true" /><p className="mt-4 font-display text-xl font-semibold text-ink">{i18n.t("Henüz başvurun yok.")}</p><p className="mt-2 max-w-[44ch] text-base leading-7 text-muted">{en ? 'Applications you send will appear here with their progress.' : 'Gönderdiğin başvurular ilerleme durumuyla burada görünür.'}</p><button type="button" onClick={() => setView('jobs')} className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover">{en ? 'Browse jobs' : 'İlanlara göz at'}<ArrowRight size={17} aria-hidden="true" /></button></div>
      : <ul className="grid gap-4">{applications.map((item) => { const job = jobs.find((entry) => entry.id === item.jobId); const open = pipeline.includes(item.status); return <li key={item.id} className={`${panel} p-5 sm:p-6`}>
        <div className="flex flex-wrap items-start gap-4"><CompanyMark name={job?.companyName} />
          <div className="min-w-0 flex-1"><h2 className="text-lg font-semibold text-ink [overflow-wrap:anywhere]">{job?.title || i18n.t("Arşivlenmiş veya kapanmış ilan")}</h2><p className="mt-0.5 text-base text-muted">{job?.companyName || `${i18n.t('İlan kimliği:')} ${item.jobId}`}<span aria-hidden="true"> · </span>{en ? 'Applied' : 'Başvuru'} {formatDate(item.createdAt)}</p></div>
          <span className={`inline-flex items-center rounded-md px-3 py-1.5 text-sm font-semibold ${statusTone(item.status)}`}>{statusLabels[item.status] ?? item.status}</span></div>
        <div className="mt-5"><ApplicationProgress status={item.status} labels={statusLabels} /></div>
        {open && <div className="mt-4 flex justify-end border-t border-line pt-4"><button type="button" disabled={busy} onClick={() => withdraw(item.id)} className="min-h-10 rounded-md px-3 text-sm font-semibold text-danger hover:bg-danger-bg disabled:opacity-50">{i18n.t("Başvuruyu geri çek")}</button></div>}
      </li>; })}</ul>}</section>
      : view === 'intl-detail' && selectedIntl ? <InternationalDetail job={selectedIntl} reasons={reasonsFor(selectedIntl)} matched={matchByJob.get(selectedIntl.id)?.matchedSkills ?? []} missing={matchByJob.get(selectedIntl.id)?.missingSkills ?? []} onPrepare={onPrepare} en={en} panel={panel} onBack={() => { setView('jobs'); setSelectedIntl(null); }} onOpenRoadmap={onOpenRoadmap} />
      : view === 'detail' && selectedJob ? <section className="mt-6"><button type="button" onClick={() => setView('jobs')} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-link hover:text-ink"><ArrowLeft size={17} aria-hidden="true" /> {i18n.t("İlanlara dön")}</button>
        <div className={`${panel} mt-2 flex flex-wrap items-start gap-5 p-6`}><CompanyMark name={selectedJob.companyName} large /><div className="min-w-0 flex-1"><h2 className="font-display text-3xl font-semibold text-ink">{selectedJob.title}</h2><p className="mt-1 text-lg font-semibold text-link">{selectedJob.companyName}</p><div className="mt-4"><JobFacts job={selectedJob} /></div></div><p className="flex items-center gap-2 rounded-md bg-wash px-3 py-2 text-sm text-ink"><CalendarDays size={16} aria-hidden="true" />{i18n.t("Son başvuru:")} <strong>{formatDate(selectedJob.applicationDeadline)}</strong></p></div>
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className={`${panel} p-6 sm:p-8`}><div className="whitespace-pre-wrap text-base leading-8 text-ink [overflow-wrap:anywhere]">{selectedJob.description}</div></div>
          <div className="space-y-6 lg:sticky lg:top-24">
            <div className={`${panel} p-5`}>{activeApplication ? <p className="flex items-center gap-2 text-lg font-semibold text-ok"><CheckCircle2 size={20} aria-hidden="true" /> {i18n.t("Bu ilana başvurdun.")}</p> : <form onSubmit={apply} className="space-y-4"><h3 className="font-display text-xl font-semibold text-ink">{i18n.t("Başvur")}</h3>{cvs.length === 0 ? <p className="text-base text-muted">{i18n.t("CV eklemeden de başvurabilirsin. CV yüklemek istersen")} <button type="button" onClick={onOpenCvs} className="font-semibold text-link underline">{i18n.t("CV Dosyalarım")}</button> {i18n.t("ekranına git.")}</p> : <label className="block text-sm font-semibold text-ink">{i18n.t("CV dosyası")}<select value={cvId} onChange={(event) => setCvId(event.target.value)} className={`${fieldCls} font-normal`}><option value="">{i18n.t("CV ekleme")}</option>{cvs.map((file) => <option key={file.id} value={file.id}>{file.fileName || file.originalFileName || i18n.t("CV dosyası")}{file.isPrimary ? ` · ${i18n.t('Birincil')}` : ''}</option>)}</select></label>}<button type="button" disabled={busy} onClick={draftCoverLetter} className="min-h-11 w-full rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-wash disabled:opacity-50">{i18n.language === 'en' ? 'Draft with AI' : 'Yapay zekâ ile ön yazı taslağı'}</button><label className="block text-sm font-semibold text-ink">{i18n.t("Ön yazı (isteğe bağlı)")}<textarea maxLength={3000} rows={6} value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} className={`${fieldCls} font-normal`} placeholder={i18n.t("Bu pozisyona neden başvurduğunu anlat.")} /></label><button type="submit" disabled={busy} className="min-h-12 w-full rounded-md bg-ink px-6 text-base font-semibold text-white hover:bg-ink-hover disabled:opacity-50">{busy ? i18n.t("Gönderiliyor...") : i18n.t("Başvuruyu gönder")}</button></form>}</div>
            {onPrepare && <PreparePanel panel={panel} en={en} onPrepare={() => onPrepare(selectedJob.id)} />}
            <div className={`${panel} border-accent/60 bg-surface p-5`}><h3 className="flex items-center gap-2 text-lg font-semibold text-ink"><Sparkles size={18} className="text-accent-ink" aria-hidden="true" />{i18n.t("Bu ilan neden ilgini çekebilir?")}</h3>{reasonsFor(selectedJob).length ? <ul className="mt-3 list-disc space-y-1 pl-5 text-base leading-7 text-ink">{reasonsFor(selectedJob).map((reason) => <li key={reason}>{reason}</li>)}</ul> : <p className="mt-2 text-base leading-7 text-muted">{i18n.t("Profilindeki hedef, çalışma tercihleri veya kaydettiğin becerilerle ilanın metni arasında açık bir eşleşme bulamadık. İlanı yine de inceleyip başvurabilirsin.")}</p>}<p className="mt-3 text-sm leading-6 text-muted">{i18n.t("Bu açıklama kayıtlı bilgilerin ve ilan metninin karşılaştırmasıdır; uygunluk puanı ya da işe alınma tahmini değildir.")}</p></div>
          </div>
        </div></section>
      : <section className="mt-8">
        <div className="inline-flex w-full flex-wrap gap-1 rounded-md border border-line-strong bg-surface p-1 sm:w-auto" role="group" aria-label={en ? 'Listing source' : 'İlan kaynağı'}>
          <button type="button" aria-pressed={scope === 'local'} onClick={() => setScope('local')} className={scopeCls(scope === 'local')}><Briefcase size={16} aria-hidden="true" />Pathora<span className={countCls(scope === 'local')}>{jobs.length}</span></button>
          <button type="button" aria-pressed={scope === 'international'} onClick={() => setScope('international')} className={scopeCls(scope === 'international')}><Globe size={16} aria-hidden="true" />{en ? 'International' : 'Uluslararası'}<span className={countCls(scope === 'international')}>{international.length}</span></button>
        </div>
        <div className={`${panel} mt-4 p-3`}><label className="flex min-h-12 items-center gap-3 rounded-md bg-paper px-3 text-muted focus-within:ring-2 focus-within:ring-ink"><Search size={19} aria-hidden="true" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={i18n.t("Pozisyon, şirket veya konum ara")} aria-label={i18n.t("İlanlarda ara")} className="w-full bg-transparent text-base text-ink outline-none" />{search && <button type="button" onClick={() => setSearch('')} aria-label={en ? 'Clear search' : 'Aramayı temizle'} className="flex size-8 shrink-0 items-center justify-center rounded-md hover:bg-wash"><X size={16} aria-hidden="true" /></button>}</label></div>
        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label={en ? 'Filters' : 'Filtreler'}>
          {Object.entries(workModels).filter(([key]) => scope === 'local' || key !== 'hibrit').map(([key, label]) => <button key={key} type="button" aria-pressed={modelFilter === key} onClick={() => setModelFilter((value) => value === key ? '' : key)} className={chipCls(modelFilter === key)}>{i18n.t(label)}</button>)}
          <span className="mx-1 hidden h-6 w-px bg-line-strong sm:block" aria-hidden="true" />
          {Object.entries(employmentTypes).map(([key, label]) => <button key={key} type="button" aria-pressed={typeFilter === key} onClick={() => setTypeFilter((value) => value === key ? '' : key)} className={chipCls(typeFilter === key)}>{i18n.t(label)}</button>)}
          {scope === 'international' && <button type="button" aria-pressed={entryOnly} onClick={() => setEntryOnly((value) => !value)} className={chipCls(entryOnly)}><GraduationCap size={15} aria-hidden="true" />{en ? `Junior & intern (${entryCount})` : `Junior ve stajyer (${entryCount})`}</button>}
          {<button type="button" onClick={() => setSortBySkills((value) => !value)} aria-pressed={sortBySkills} className={`${chipCls(sortBySkills)} sm:ml-auto`}><Sparkles size={15} aria-hidden="true" />{en ? 'Best skill match first' : 'Becerilerime göre sırala'}</button>}
        </div>
        {scope === 'local' && !filtersActive && matchedInternational > 0 && <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-line-strong bg-wash px-4 py-3"><p className="flex items-center gap-2.5 text-sm leading-6 text-ink"><Globe size={17} className="shrink-0 text-muted" aria-hidden="true" />{en ? `${matchedInternational} international listings match your profile. They are kept separate from the list below.` : `Profiline uyan ${matchedInternational} uluslararası ilan var. Aşağıdaki listeden ayrı tutuluyor.`}</p><button type="button" onClick={() => setScope('international')} className="inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-link hover:text-ink">{en ? 'View international' : 'Uluslararası ilanlara bak'}<ArrowRight size={15} aria-hidden="true" /></button></div>}
        {scope === 'international' && <div className="mt-6 flex flex-col gap-3 rounded-md border border-line-strong bg-wash px-4 py-3 sm:flex-row sm:items-center"><Globe size={18} className="hidden shrink-0 text-muted sm:block" aria-hidden="true" /><div className="min-w-0 flex-1"><p className="text-sm leading-6 text-ink">{en ? 'Real English-language listings from Europe that do not require another language. You apply on the employer’s own site, not through Pathora.' : 'Avrupa’dan, İngilizce dışında dil şartı olmayan gerçek ilanlar. Başvuru Pathora üzerinden değil, ilanın kendi sitesinde yapılır.'}</p></div><label className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 text-sm font-semibold text-ink"><input type="checkbox" checked={matchedOnly} onChange={(event) => setMatchedOnly(event.target.checked)} className="size-4 accent-[var(--color-ink)]" />{en ? 'Only matches for my profile' : 'Sadece profilime uyanlar'}</label></div>}
        {scope === 'international' && international.length > 0 && (demandHave.length > 0 || demandMissing.length > 0) && <MarketSummary have={demandHave} missing={demandMissing} total={international.length} en={en} onOpenRoadmap={onOpenRoadmap} onOpenResources={onOpenResources} />}
        {scope === 'local' && shortcutGroups.length > 0 && !filtersActive && <div className="mt-10 grid gap-8 md:grid-cols-2">{shortcutGroups.map(([title, items, field]) => <section key={title}><h2 className="font-display text-xl font-semibold text-ink">{title}</h2><ul className="mt-3 grid gap-2">{items.slice(0, 3).map((job) => <li key={job.id}><button type="button" onClick={() => openJob(job)} className="group flex min-h-16 w-full items-center gap-3 rounded-md border border-line bg-surface p-3 text-left transition-colors hover:border-ink"><CompanyMark name={job.companyName} /><span className="min-w-0 flex-1"><strong className="block truncate text-base text-ink">{job.title}</strong><span className="block truncate text-sm text-muted">{job.companyName}</span><span className="block truncate text-sm font-semibold text-ok">{displaySkills(matchByJob.get(job.id)?.[field]?.slice(0, 3) ?? [])}</span></span><ArrowRight size={17} className="shrink-0 text-soft transition-transform group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden="true" /></button></li>)}</ul></section>)}</div>}
        <div ref={listTop} className="mt-10 flex scroll-mt-24 items-baseline justify-between gap-4"><h2 className="font-display text-2xl font-semibold text-ink">{scope === 'international' ? (en ? 'International opportunities' : 'Uluslararası fırsatlar') : (en ? 'All jobs' : 'Tüm ilanlar')}</h2><p className="text-sm text-muted" aria-live="polite">{list.length} {en ? 'jobs' : 'ilan'}</p></div>
        {scope === 'local' && (list.length === 0 ? <div className={`${panel} mt-4 flex flex-col items-center px-6 py-12 text-center`}><Search size={26} className="text-soft" aria-hidden="true" /><p className="mt-4 text-base text-muted">{jobs.length === 0 ? i18n.t("Şu anda yayında iş ilanı bulunmuyor.") : i18n.t("Aramana uygun ilan bulunamadı.")}</p>{filtersActive && <button type="button" onClick={() => { setSearch(''); setModelFilter(''); setTypeFilter(''); setEntryOnly(false); }} className="mt-4 min-h-10 rounded-md border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-wash">{en ? 'Clear filters' : 'Filtreleri temizle'}</button>}</div>
        : <ul className="mt-4 grid gap-4 lg:grid-cols-2">{pageItems.map((job) => { const match = matchByJob.get(job.id); const matchedCount = match?.matchedSkills?.length ?? 0; return <li key={job.id} className="group relative flex min-w-0 flex-col rounded-md border border-line-strong bg-surface p-5 transition-colors hover:border-ink focus-within:border-ink">
          <div className="flex flex-wrap items-start gap-4"><CompanyMark name={job.companyName} />
            <div className="min-w-0 flex-[1_1_9rem]"><h3 className="text-lg font-semibold leading-snug text-ink [overflow-wrap:anywhere]"><button type="button" onClick={() => openJob(job)} className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">{job.title}</button></h3><p className="mt-0.5 text-base text-muted">{job.companyName}</p></div>
            {matchedCount > 0 && <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-ok-bg px-2 py-1 text-[13px] font-semibold text-ok"><Check size={13} aria-hidden="true" />{en ? `${matchedCount} matching` : `${matchedCount} eşleşme`}</span>}</div>
          <div className="mt-4"><JobFacts job={job} quiet /></div>
          <p className="mt-4 line-clamp-2 whitespace-pre-wrap text-[15px] leading-6 text-muted">{job.description}</p>
          <SkillTags match={match} />
          {reasonsFor(job).length > 0 && <p className="mt-4 flex items-start gap-2 text-sm leading-6 text-ink"><Sparkles size={15} className="mt-1 shrink-0 text-accent-ink" aria-hidden="true" /><span>{reasonsFor(job)[0]}</span></p>}
          <div className="mt-auto pt-5"><div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line pt-4"><DeadlineLabel value={job.applicationDeadline} /><span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">{i18n.t("İlanı incele")}<ArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden="true" /></span></div></div>
        </li>; })}</ul>)}
        {scope === 'international' && (list.length === 0 ? <div className={`${panel} mt-4 flex flex-col items-center px-6 py-12 text-center`}><Globe size={26} className="text-soft" aria-hidden="true" /><p className="mt-4 max-w-[48ch] text-base leading-7 text-muted">{international.length === 0 ? (en ? 'International listings are unavailable right now. Please try again later.' : 'Uluslararası ilanlara şu an ulaşılamıyor. Lütfen daha sonra tekrar dene.') : matchedOnly && !filtersActive ? (en ? 'No international listing matches your target role or saved skills yet. Add skills to your profile or show all listings.' : 'Hedef rolün veya kayıtlı becerilerinle eşleşen uluslararası ilan henüz yok. Profiline beceri ekleyebilir ya da tüm ilanları gösterebilirsin.') : i18n.t("Aramana uygun ilan bulunamadı.")}</p>{matchedOnly && <button type="button" onClick={() => setMatchedOnly(false)} className="mt-4 min-h-10 rounded-md border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-wash">{en ? 'Show all international listings' : 'Tüm uluslararası ilanları göster'}</button>}</div>
        : <ul className="mt-4 grid gap-4 lg:grid-cols-2">{pageItems.map((job) => <InternationalCard key={job.id} job={job} reasons={reasonsFor(job)} en={en} matched={matchByJob.get(job.id)?.matchedSkills ?? []} missing={matchByJob.get(job.id)?.missingSkills ?? []} onOpen={() => { setSelectedIntl(job); setView('intl-detail'); }} />)}</ul>)}
        <Pagination page={safePage} pages={pageCount} onChange={goToPage} en={en} />
      </section>}
  </main>;
}
