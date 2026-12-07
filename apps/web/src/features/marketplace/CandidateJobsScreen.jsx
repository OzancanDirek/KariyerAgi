import i18n from '../../i18n.js';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BriefcaseBusiness, CalendarDays, CheckCircle2, MapPin, Search } from 'lucide-react';
import { cvApi } from '../profile/api/cvApi.js';
import { jobApi } from './jobApi.js';
import { careerProfileApi } from '../profile/api/careerProfileApi.js';
import { skillsApi } from '../skills/skillsApi.js';
import { explainJob } from './jobRecommendation.js';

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

export function CandidateJobsScreen({ runAuthenticated, onOpenCvs }) {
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
  const [selectedSkills, setSelectedSkills] = useState([]);
  const [matches, setMatches] = useState([]);
  const [sortBySkills, setSortBySkills] = useState(false);
  const [feedback, setFeedback] = useState({});

  useEffect(() => {
    let active = true;
    runAuthenticated(jobApi.matches).then((value) => { if (active) setMatches(value); }).catch(() => {});
    return () => { active = false; };
  }, [runAuthenticated]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([runAuthenticated(careerProfileApi.getCareerProfile), runAuthenticated(skillsApi.getMap)]).then(([career, skillMap]) => {
      if (!active) { return; }
      if (career.status === 'fulfilled') { setProfile(career.value); }
      if (skillMap.status === 'fulfilled') { setSelectedSkills(skillMap.value.skills.filter((skill) => skill.selected).map((skill) => skill.name)); }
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

  const matchByJob = useMemo(() => new Map(matches.map((item) => [item.jobId, item])), [matches]);
  const visibleJobs = useMemo(() => jobs.filter((job) => {
    const text = `${job.title} ${job.companyName} ${job.location ?? ''}`.toLocaleLowerCase('tr-TR');
    return text.includes(search.trim().toLocaleLowerCase('tr-TR'));
  }).sort((a, b) => sortBySkills ? (matchByJob.get(b.id)?.matchedCount ?? 0) - (matchByJob.get(a.id)?.matchedCount ?? 0) : 0), [jobs, search, sortBySkills, matchByJob]);
  const matchedJobs = jobs.filter((job) => (matchByJob.get(job.id)?.matchedSkills?.length ?? 0) > 0).slice(0, 4);
  const growthJobs = jobs.filter((job) => (matchByJob.get(job.id)?.missingSkills?.length ?? 0) > 0).slice(0, 4);
  const activeApplication = selectedJob && applications.find((item) => item.jobId === selectedJob.id && item.status !== 'geri_cekildi');
  const reasonsFor = (job) => explainJob(job, profile, selectedSkills, i18n.language === 'en' ? 'en' : 'tr', (skill) => i18n.t(skill));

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

  async function sendFeedback(jobId, useful) {
    try {
      await runAuthenticated((token) => jobApi.feedback(token, jobId, useful));
      setFeedback((current) => ({ ...current, [jobId]: useful }));
    } catch (cause) { setError(cause.message); }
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

  return <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
    <div className="rounded-[28px] bg-[#243B64] p-7 text-white sm:p-9"><div className="flex items-center gap-3 text-[#9AD8CE]"><BriefcaseBusiness size={25} /><span className="text-sm font-bold uppercase tracking-widest">{i18n.t("İş ilanları")}</span></div><h1 className="mt-5 text-3xl font-bold">{i18n.t("İş fırsatları")}</h1><p className="mt-3 max-w-2xl text-[#D3DEEF]">{i18n.t("Yayımdaki ilanları incele ve uygun pozisyonlara başvur.")}</p></div>
    <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label={i18n.t("İş ilanları görünümü")}><button type="button" role="tab" aria-selected={view !== 'applications'} onClick={() => { setView('jobs'); setSelectedJob(null); setError(''); }} className={`rounded-xl px-5 py-3 font-semibold ${view !== 'applications' ? 'bg-[#243B64] text-white' : 'border border-[#D8E0EA] bg-white text-[#243B64]'}`}>{i18n.t("İlanlar")}</button><button type="button" role="tab" aria-selected={view === 'applications'} onClick={() => { setView('applications'); setError(''); }} className={`rounded-xl px-5 py-3 font-semibold ${view === 'applications' ? 'bg-[#243B64] text-white' : 'border border-[#D8E0EA] bg-white text-[#243B64]'}`}>{i18n.t("Başvurularım (")}{applications.filter((item) => item.status !== 'geri_cekildi').length})</button></div>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}{notice && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-emerald-800">{notice}</p>}
    {loading ? <p className="mt-8 text-[#718096]">{i18n.t("İlanlar yükleniyor...")}</p> : view === 'applications' ? <section className="mt-6 space-y-4">{applications.length === 0 ? <p className="rounded-2xl border border-dashed border-[#D8E0EA] bg-white p-8 text-center text-[#718096]">{i18n.t("Henüz başvurun yok.")}</p> : applications.map((item) => { const job = jobs.find((entry) => entry.id === item.jobId); return <article key={item.id} className="rounded-2xl border border-[#D8E0EA] bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-bold text-[#243B64]">{job?.title || i18n.t("Arşivlenmiş veya kapanmış ilan")}</h2><p className="mt-1 text-sm text-[#64748B]">{job?.companyName || `${i18n.t('İlan kimliği:')} ${item.jobId}`} · {formatDate(item.createdAt)}</p><span className="mt-3 inline-block rounded-full bg-[#EEF3F8] px-3 py-1 text-sm text-[#243B64]">{{ gonderildi: i18n.t("Gönderildi"), inceleniyor: i18n.t("İnceleniyor"), mulakat: i18n.t("Mülakat"), teklif: i18n.t('Teklif'), reddedildi: i18n.t('Reddedildi'), geri_cekildi: i18n.t("Geri çekildi") }[item.status] ?? item.status}</span></div>{['gonderildi', 'inceleniyor', 'mulakat', 'teklif'].includes(item.status) && <button type="button" disabled={busy} onClick={() => withdraw(item.id)} className="rounded-xl border border-red-200 px-4 py-2 font-semibold text-red-700 disabled:opacity-50">{i18n.t("Başvuruyu geri çek")}</button>}</div></article>; })}</section>
      : view === 'detail' && selectedJob ? <section className="mt-6 rounded-3xl border border-[#D8E0EA] bg-white p-6 shadow-sm sm:p-8"><button type="button" onClick={() => setView('jobs')} className="inline-flex items-center gap-2 text-sm font-semibold text-[#5276A7]"><ArrowLeft size={17} /> {i18n.t("İlanlara dön")}</button><h2 className="mt-6 text-3xl font-bold text-[#243B64]">{selectedJob.title}</h2><p className="mt-2 font-semibold text-[#5276A7]">{selectedJob.companyName}</p><div className="mt-5 flex flex-wrap gap-3 text-sm text-[#52627A]"><span className="flex items-center gap-1"><MapPin size={16} />{selectedJob.location || i18n.t('Konum belirtilmedi')}</span><span>{i18n.t(workModels[selectedJob.workModel] ?? selectedJob.workModel)}</span><span>{i18n.t(employmentTypes[selectedJob.employmentType] ?? selectedJob.employmentType)}</span><span className="flex items-center gap-1"><CalendarDays size={16} />{i18n.t("Son başvuru:")} {formatDate(selectedJob.applicationDeadline)}</span></div><div className="mt-6 whitespace-pre-wrap border-t border-[#E8EDF3] pt-6 leading-7 text-[#334155]">{selectedJob.description}</div><div className="mt-6 rounded-2xl border border-[#CFE6E0] bg-[#F2FAF8] p-5"><h3 className="font-bold text-[#236C61]">{i18n.t("Bu ilan neden ilgini çekebilir?")}</h3>{reasonsFor(selectedJob).length ? <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#3E6862]">{reasonsFor(selectedJob).map((reason) => <li key={reason}>{reason}</li>)}</ul> : <p className="mt-2 text-sm text-[#54736E]">{i18n.t("Profilindeki hedef, çalışma tercihleri veya kaydettiğin becerilerle ilanın metni arasında açık bir eşleşme bulamadık. İlanı yine de inceleyip başvurabilirsin.")}</p>}<p className="mt-3 text-xs text-[#6D8983]">{i18n.t("Bu açıklama kayıtlı bilgilerin ve ilan metninin karşılaştırmasıdır; uygunluk puanı ya da işe alınma tahmini değildir.")}</p></div><div className="mt-8 border-t border-[#E8EDF3] pt-6">{activeApplication ? <p className="flex items-center gap-2 font-semibold text-emerald-800"><CheckCircle2 size={19} /> {i18n.t("Bu ilana başvurdun.")}</p> : <form onSubmit={apply} className="space-y-4"><h3 className="text-xl font-bold text-[#243B64]">{i18n.t("Başvur")}</h3>{cvs.length === 0 ? <p className="text-sm text-[#64748B]">{i18n.t("CV eklemeden de başvurabilirsin. CV yüklemek istersen")} <button type="button" onClick={onOpenCvs} className="font-semibold text-[#5276A7] underline">{i18n.t("CV Dosyalarım")}</button> {i18n.t("ekranına git.")}</p> : <label className="block max-w-xl text-sm font-semibold text-[#334155]">{i18n.t("CV dosyası")}<select value={cvId} onChange={(event) => setCvId(event.target.value)} className="mt-2 w-full rounded-xl border border-[#D8E0EA] bg-white px-4 py-3"><option value="">{i18n.t("CV ekleme")}</option>{cvs.map((file) => <option key={file.id} value={file.id}>{file.fileName || file.originalFileName || i18n.t("CV dosyası")}{file.isPrimary ? ` · ${i18n.t('Birincil')}` : ''}</option>)}</select></label>}<button type="button" disabled={busy} onClick={draftCoverLetter} className="rounded-xl border border-[#B7D8D1] bg-[#EAF7F3] px-4 py-2 text-sm font-semibold text-[#236C61] disabled:opacity-50">{i18n.language === 'en' ? 'Draft with AI' : 'Yapay zekâ ile ön yazı taslağı'}</button><label className="block text-sm font-semibold text-[#334155]">{i18n.t("Ön yazı (isteğe bağlı)")}<textarea maxLength={3000} rows={5} value={coverLetter} onChange={(event) => setCoverLetter(event.target.value)} className="mt-2 w-full rounded-xl border border-[#D8E0EA] px-4 py-3" placeholder={i18n.t("Bu pozisyona neden başvurduğunu anlat.")} /></label><button type="submit" disabled={busy} className="rounded-xl bg-[#243B64] px-6 py-3 font-semibold text-white disabled:opacity-50">{busy ? i18n.t("Gönderiliyor...") : i18n.t("Başvuruyu gönder")}</button></form>}</div></section>
      : <section className="mt-6"><label className="flex max-w-xl items-center gap-3 rounded-xl border border-[#D8E0EA] bg-white px-4 py-3 text-[#718096]"><Search size={19} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={i18n.t("Pozisyon, şirket veya konum ara")} aria-label={i18n.t("İlanlarda ara")} className="w-full outline-none" /></label><div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={() => setSortBySkills((value) => !value)} aria-pressed={sortBySkills} className={`rounded-xl border px-4 py-2 text-sm font-semibold ${sortBySkills ? 'border-[#2C9B8C] bg-[#EAF7F3] text-[#21796D]' : 'border-[#D8E0EA] bg-white text-[#243B64]'}`}>{i18n.language === 'en' ? 'Sort by my skills' : 'Becerilerime göre sırala'}</button></div>{[...[[i18n.language === 'en' ? 'Jobs matching your skills' : 'Becerilerine uyan ilanlar', matchedJobs, 'matchedSkills'], [i18n.language === 'en' ? 'Jobs to grow into' : 'Geliştireceğin becerileri isteyen ilanlar', growthJobs, 'missingSkills']]].map(([title, items, field]) => items.length > 0 && <section key={title} className="mt-6"><h2 className="text-lg font-bold text-[#243B64]">{title}</h2><div className="mt-3 flex gap-3 overflow-x-auto pb-2">{items.map((job) => <button key={job.id} type="button" onClick={() => openJob(job)} className="min-w-60 max-w-72 rounded-2xl border border-[#D8E0EA] bg-white p-4 text-left shadow-sm"><strong className="block text-[#243B64]">{job.title}</strong><span className="mt-1 block text-xs text-[#64748B]">{job.companyName}</span><span className="mt-3 block text-xs font-semibold text-[#287F72]">{displaySkills(matchByJob.get(job.id)?.[field]?.slice(0, 3) ?? [])}</span></button>)}</div></section>)}<h2 className="mt-7 text-lg font-bold text-[#243B64]">{i18n.language === 'en' ? 'Pathora jobs' : 'Pathora ilanları'}</h2>{visibleJobs.length === 0 ? <p className="mt-3 rounded-2xl border border-dashed border-[#D8E0EA] bg-white p-8 text-center text-[#718096]">{jobs.length === 0 ? i18n.t("Şu anda yayında iş ilanı bulunmuyor.") : i18n.t("Aramana uygun ilan bulunamadı.")}</p> : <div className="mt-3 grid gap-4">{visibleJobs.map((job) => <article key={job.id} className="rounded-2xl border border-[#D8E0EA] bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-4"><div><h2 className="text-xl font-bold text-[#243B64]">{job.title}</h2><p className="mt-1 font-semibold text-[#5276A7]">{job.companyName}</p><p className="mt-3 text-sm text-[#64748B]">{job.location || i18n.t('Konum belirtilmedi')} · {i18n.t(workModels[job.workModel] ?? job.workModel)} · {i18n.t(employmentTypes[job.employmentType] ?? job.employmentType)}</p><p className="mt-2 text-xs text-[#8794A8]">{i18n.t("Son başvuru:")} {formatDate(job.applicationDeadline)}</p></div><button type="button" onClick={() => openJob(job)} className="rounded-xl bg-[#243B64] px-5 py-3 font-semibold text-white">{i18n.t("İlanı incele")}</button></div><p className="mt-4 line-clamp-3 whitespace-pre-wrap text-sm text-[#52627A]">{job.description}</p>{matchByJob.get(job.id)?.matchedSkills?.length > 0 && <p className="mt-3 text-xs font-semibold text-[#287F72]">{i18n.language === 'en' ? 'Matching skills' : 'Eşleşen beceriler'}: {displaySkills(matchByJob.get(job.id).matchedSkills.slice(0, 4))}</p>}{matchByJob.get(job.id)?.missingSkills?.length > 0 && <p className="mt-1 text-xs font-semibold text-[#B36A33]">{i18n.language === 'en' ? 'Skills to learn' : 'Öğrenilecek beceriler'}: {displaySkills(matchByJob.get(job.id).missingSkills.slice(0, 4))}</p>}{reasonsFor(job).length > 0 && <p className="mt-3 rounded-lg bg-[#EAF7F3] px-3 py-2 text-sm font-semibold text-[#267C6F]">{reasonsFor(job)[0]}</p>}<div className="mt-3 flex items-center gap-2 text-xs text-[#64748B]"><span>{i18n.language === 'en' ? 'Was this useful?' : 'Bu öneri faydalı mıydı?'}</span><button type="button" onClick={() => sendFeedback(job.id, feedback[job.id] === true ? null : true)} aria-pressed={feedback[job.id] === true} className="rounded-lg border px-2 py-1">👍</button><button type="button" onClick={() => sendFeedback(job.id, feedback[job.id] === false ? null : false)} aria-pressed={feedback[job.id] === false} className="rounded-lg border px-2 py-1">👎</button></div></article>)}</div>}</section>}
  </main>;
}
