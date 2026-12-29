import i18n from '../../../i18n.js';
import { daysUntil } from '../../marketplace/recruitment.js';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, BadgeCheck, CalendarDays, Check, Clock, FilePenLine, FileSearch, MapPin, MessageCircleQuestion, Search, Target, Undo2 } from 'lucide-react';
import { profileApi } from '../../profile/api/profileApi.js';
import { careerProfileApi } from '../../profile/api/careerProfileApi.js';
import { cvApi } from '../../profile/api/cvApi.js';
import { experienceApi } from '../../profile/api/experienceApi.js';
import { educationApi } from '../../profile/api/educationApi.js';
import { projectApi } from '../../profile/api/projectApi.js';
import { skillsApi } from '../../skills/skillsApi.js';
import { jobApi } from '../../marketplace/jobApi.js';
import { roadmapApi, roadmapTaskApi } from '../../roadmap/roadmapApi.js';
import { isOverdue, nextTask, weekStops } from '../../roadmap/roadmapProgress.js';
import { MapPanel, RouteMap } from '../../../shared/ui/RouteMap.jsx';

const tr = (en, trText) => (i18n.language === 'en' ? en : trText);

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return tr('Good morning', 'Günaydın');
  if (hour < 18) return tr('Good afternoon', 'İyi günler');
  return tr('Good evening', 'İyi akşamlar');
}

const settled = (result, fallback) => (result.status === 'fulfilled' && result.value != null ? result.value : fallback);

// Hedef rolün haftalık planı. Plan yoksa veya yüklenemezse ana sayfa yine çalışır.
async function loadPlan(token, selectedRoleId) {
  const roadmap = await roadmapApi.get(token, selectedRoleId);
  if (!roadmap?.roleId) return { roleId: null, roleName: roadmap?.targetTitle ?? '', tasks: [] };
  const role = roadmap.roles.find((item) => item.id === roadmap.roleId);
  const tasks = await roadmapTaskApi.list(token, roadmap.roleId);
  return { roleId: roadmap.roleId, roleName: (i18n.language === 'en' && role?.nameEn) || role?.name || roadmap.targetTitle || '', tasks };
}

function useDashboardData(runAuthenticated, selectedRoleId, language) {
  const [data, setData] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.allSettled([
      runAuthenticated(profileApi.getProfile),
      runAuthenticated(careerProfileApi.getCareerProfile),
      runAuthenticated(cvApi.list),
      runAuthenticated(experienceApi.list),
      runAuthenticated(educationApi.list),
      runAuthenticated(projectApi.list),
      runAuthenticated(skillsApi.getMap),
      runAuthenticated(jobApi.published),
      runAuthenticated(jobApi.matches),
      runAuthenticated(jobApi.myApplications),
      runAuthenticated((token) => loadPlan(token, selectedRoleId)),
    ]).then(([personal, career, cvs, experiences, educations, projects, skillMap, jobs, matches, applications, plan]) => {
      if (!active) return;
      setData({
        // Yüklenemeyen bilgi "yok" sayılırsa kişi kayıtlarının silindiğini sanır.
        failed: [personal, career, cvs, experiences, educations, projects, skillMap, jobs, applications, plan].some((item) => item.status === 'rejected'),
        personal: settled(personal, null),
        career: settled(career, null),
        cvs: settled(cvs, []),
        recordCount: [experiences, educations, projects].reduce((sum, item) => sum + settled(item, []).length, 0),
        skills: (settled(skillMap, { skills: [] }).skills ?? []).filter((skill) => skill.selected),
        jobs: settled(jobs, []),
        matches: settled(matches, []),
        applications: settled(applications, []),
        plan: settled(plan, null),
      });
    });
    return () => { active = false; };
  }, [runAuthenticated, selectedRoleId, language, attempt]);
  return [data, setData, () => { setData(null); setAttempt((value) => value + 1); }];
}

function buildSteps(data, onNavigate) {
  return [
    { id: 'profile', short: tr('Profile', 'Profil'), label: tr('Complete your profile', 'Profilini tamamla'), why: tr('Employers and every tool here start from your basic details.', 'İşverenler ve buradaki tüm araçlar temel bilgilerinden başlar.'), done: Boolean(data?.personal?.firstName), go: () => onNavigate('profile-edit') },
    { id: 'goal', short: tr('Goal', 'Hedef'), label: tr('Set your career goal', 'Kariyer hedefini belirle'), why: tr('A target role lets Pathora rank jobs and plan your roadmap.', 'Hedef pozisyon, ilanları sıralamamızı ve yol haritanı çıkarmamızı sağlar.'), done: Boolean(data?.career?.targetTitle), go: () => onNavigate('career-goals') },
    { id: 'records', short: tr('Background', 'Geçmişin'), label: tr('Add experience or education', 'Deneyim ve eğitimini ekle'), why: tr('Your history is what your CV and job matches are built from.', 'CV’n ve ilan eşleşmelerin geçmişinden oluşturulur.'), done: (data?.recordCount ?? 0) > 0, go: () => onNavigate('records-experiences') },
    { id: 'cv', short: tr('CV', 'CV'), label: tr('Upload your CV', 'CV’ni yükle'), why: tr('Upload it once to analyse it and attach it to applications.', 'Bir kez yükle; analiz et ve başvurulara ekle.'), done: (data?.cvs?.length ?? 0) > 0, go: () => onNavigate('records-cv') },
    { id: 'skills', short: tr('Skills', 'Beceriler'), label: tr('Mark your skills', 'Becerilerini işaretle'), why: tr('Marked skills are what jobs are matched against.', 'İlanlar, işaretlediğin becerilerle eşleştirilir.'), done: (data?.skills?.length ?? 0) > 0, go: () => onNavigate('skill-map') },
  ];
}

function daysLeft(value) {
  if (!value) return null;
  const end = new Date(value);
  return Number.isNaN(end.getTime()) ? null : Math.max(0, daysUntil(end));
}

function deadlineText(value) {
  const days = daysLeft(value);
  if (days === null) return null;
  return days === 0 ? tr('Closes today', 'Bugün son gün') : days === 1 ? tr('1 day left', '1 gün kaldı') : tr(`${days} days left`, `${days} gün kaldı`);
}

const markTones = ['bg-wash text-ink', 'bg-ok-bg text-ok', 'bg-accent/20 text-accent-ink', 'bg-[#DCE6F2] text-link'];
function CompanyMark({ name, size = 'size-11 text-lg' }) {
  const label = (name || '?').trim();
  const tone = markTones[[...label].reduce((sum, char) => sum + char.charCodeAt(0), 0) % markTones.length];
  return <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-lg font-display font-semibold ${size} ${tone}`}>{label.charAt(0).toLocaleUpperCase('tr-TR')}</span>;
}

function setupStops(steps) {
  const current = steps.find((step) => !step.done);
  return steps.map((step) => ({
    id: step.id,
    label: step.short,
    detail: step.done ? tr('Done', 'Tamam') : undefined,
    state: step.done ? 'done' : step === current ? 'current' : 'todo',
    onSelect: step.go,
  }));
}

/* Bugünün tek görevi: buradan işaretlenir, rota aynı ekranda ilerler. */
function TodayTask({ task, justDone, busy, error, onComplete, onUndo, onOpen }) {
  return <div className="rounded-lg bg-surface p-5 text-ink sm:p-6">
    {justDone && <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-md bg-ok-bg px-4 py-2 text-base text-ok">
      <span className="flex min-w-0 items-center gap-2 font-semibold"><Check size={18} className="shrink-0" aria-hidden="true" />{tr('Done. Your route moved forward.', 'Tamamlandı. Rotanda ilerledin.')}</span>
      <button type="button" disabled={busy} onClick={onUndo} className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4 disabled:opacity-50"><Undo2 size={16} aria-hidden="true" />{tr('Undo', 'Geri al')}</button>
    </div>}
    {error && <p role="alert" className="mb-4 rounded-md bg-danger-bg px-4 py-3 text-base text-danger">{error}</p>}
    {task ? <>
      <h2 className="font-display text-2xl font-semibold leading-tight [overflow-wrap:anywhere]">{task.title}</h2>
      <p className="mt-2 line-clamp-2 text-base leading-7 text-muted">{task.description}</p>
      <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-base text-ink"><span className="inline-flex items-center gap-2"><Clock size={17} className="text-muted" aria-hidden="true" />{tr(`About ${task.estimatedHours} hours`, `Yaklaşık ${task.estimatedHours} saat`)}</span><span className="text-muted">{i18n.t(task.skillName)}</span>{isOverdue(task) && <span className="font-semibold text-accent-ink">{tr('Date passed, you can still do it', 'Tarihi geçti, yine de yapabilirsin')}</span>}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={onOpen} className="inline-flex min-h-12 items-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover">{tr('How do I do it?', 'Nasıl yapacağım?')}<ArrowRight size={18} aria-hidden="true" /></button>
        <button type="button" disabled={busy} onClick={onComplete} className="inline-flex min-h-12 items-center gap-2 rounded-md border border-line-strong bg-surface px-5 text-base font-semibold text-ink hover:bg-wash disabled:opacity-50"><Check size={18} aria-hidden="true" />{busy ? tr('Saving...', 'Kaydediliyor...') : tr('I finished this', 'Bunu bitirdim')}</button>
      </div>
    </> : <p className="text-lg leading-8">{tr('Every task in this plan is done. Now is a good time to apply.', 'Bu plandaki tüm görevler bitti. Şimdi başvuru yapmak için iyi bir zaman.')}</p>}
  </div>;
}

const statusLabels = () => ({ gonderildi: tr('Sent', 'Gönderildi'), inceleniyor: tr('In review', 'İnceleniyor'), mulakat: tr('Interview', 'Mülakat'), teklif: tr('Offer', 'Teklif'), reddedildi: tr('Rejected', 'Reddedildi'), geri_cekildi: tr('Withdrawn', 'Geri çekildi') });
const statusTone = (status) => status === 'teklif' || status === 'mulakat' ? 'bg-ok-bg text-ok' : status === 'reddedildi' ? 'bg-danger-bg text-danger' : status === 'geri_cekildi' ? 'bg-wash text-muted' : 'bg-accent/20 text-accent-ink';
const pipeline = ['gonderildi', 'inceleniyor', 'mulakat', 'teklif'];

function SectionHead({ id, title, action, onAction }) {
  return <div className="flex items-end justify-between gap-4"><h2 id={id} className="font-display text-2xl font-semibold text-ink sm:text-[1.75rem]">{title}</h2>{action && <button type="button" onClick={onAction} className="group inline-flex min-h-10 shrink-0 items-center gap-1.5 text-sm font-semibold text-link hover:text-ink">{action}<ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></button>}</div>;
}

function JobCard({ job, match, count, onOpen }) {
  const skills = match?.matchedSkills?.slice(0, 3) ?? [];
  const days = daysLeft(job.applicationDeadline);
  const left = deadlineText(job.applicationDeadline);
  return <li><button type="button" onClick={onOpen} className="group flex h-full w-full flex-col rounded-lg border border-line-strong bg-surface p-5 text-left transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-ink motion-reduce:hover:translate-y-0">
    <span className="flex items-start justify-between gap-3"><CompanyMark name={job.companyName} />{count > 0 && <span className="inline-flex items-center gap-1 rounded-md bg-ok-bg px-2 py-1 text-[13px] font-semibold text-ok"><Check size={13} aria-hidden="true" />{tr(`${count} matching`, `${count} eşleşme`)}</span>}</span>
    <strong className="mt-4 block text-lg font-semibold leading-snug text-ink [overflow-wrap:anywhere]">{job.title}</strong>
    <span className="mt-1 block truncate text-base text-muted">{job.companyName}</span>
    <span className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">{job.location && <span className="inline-flex items-center gap-1"><MapPin size={14} aria-hidden="true" />{job.location}</span>}{left && <span className={`inline-flex items-center gap-1 ${days <= 3 ? 'font-semibold text-danger' : ''}`}><CalendarDays size={14} aria-hidden="true" />{left}</span>}</span>
    {skills.length > 0 && <span className="mt-4 flex flex-wrap gap-1.5">{skills.map((name) => <span key={name} className="rounded-md bg-wash px-2 py-0.5 text-[13px] font-semibold text-ink">{i18n.t(name)}</span>)}</span>}
    <span className="mt-auto flex items-center justify-between pt-5 text-sm font-semibold text-ink"><span>{tr('View listing', 'İlanı incele')}</span><ArrowUpRight size={17} className="text-soft transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden="true" /></span>
  </button></li>;
}

export function WelcomeDashboard({ user, runAuthenticated, selectedRoleId, onNavigate }) {
  const language = i18n.language === 'en' ? 'en' : 'tr';
  const [data, setData, retry] = useDashboardData(runAuthenticated, selectedRoleId, language);
  const [busy, setBusy] = useState(false);
  const [taskError, setTaskError] = useState('');
  const [justDone, setJustDone] = useState(null);
  const loading = data === null;
  const steps = useMemo(() => buildSteps(data, onNavigate), [data, onNavigate]);
  const firstName = data?.personal?.firstName || user?.firstName || '';

  const ranked = useMemo(() => {
    if (!data) return [];
    const byId = new Map(data.matches.map((item) => [item.jobId, item]));
    return data.jobs
      .map((job) => ({ job, match: byId.get(job.id), count: byId.get(job.id)?.matchedSkills?.length ?? 0 }))
      .sort((a, b) => b.count - a.count);
  }, [data]);
  const top = ranked.slice(0, 3);
  const jobCount = data?.jobs?.length ?? 0;
  const labels = statusLabels();
  const recentApplications = [...(data?.applications ?? [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4);
  const findJob = (id) => data?.jobs?.find((job) => job.id === id);

  // Kurulum bitmediyse rota kurulum adımlarını, bittiyse haftalık planı gösterir.
  const nextSetup = steps.find((step) => !step.done);
  const tasks = data?.plan?.tasks ?? [];
  const hasPlan = !nextSetup && tasks.length > 0;
  const task = hasPlan ? nextTask(tasks) : null;
  const goal = data?.plan?.roleName || data?.career?.targetTitle || tr('The job you want', 'İstediğin iş');
  const stops = hasPlan ? weekStops(tasks, language, () => onNavigate('roadmap')) : [...setupStops(steps), { id: 'plan', label: tr('Weekly plan', 'Haftalık plan'), state: nextSetup ? 'todo' : 'current', onSelect: () => onNavigate('roadmap') }];
  const doneTasks = tasks.filter((item) => item.completed).length;

  async function setCompleted(target, completed) {
    setBusy(true); setTaskError('');
    try {
      await runAuthenticated((token) => roadmapTaskApi.setCompleted(token, data.plan.roleId, target.id, completed));
      setData((current) => ({ ...current, plan: { ...current.plan, tasks: current.plan.tasks.map((item) => item.id === target.id ? { ...item, completed } : item) } }));
      setJustDone(completed ? target : null);
    } catch (failure) {
      setTaskError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  const heading = nextSetup ? tr('Let’s set up your route.', 'Rotanı birlikte kuralım.')
    : !hasPlan ? tr('Your route is ready to be drawn.', 'Sıra yol haritanda.')
      : task ? tr('Here is your next step.', 'İşte sıradaki adımın.')
        : tr('You reached the end of your plan.', 'Planının sonuna geldin.');
  const lead = nextSetup ? nextSetup.why
    : !hasPlan ? tr('We turn the skills you are missing into small weekly tasks, so you always know what to do next.', 'Eksik becerilerini küçük haftalık görevlere bölelim. Böylece her gün ne yapacağını bilirsin.')
      : tr(`You have finished ${doneTasks} of ${tasks.length} tasks on the way to your goal.`, `Hedefine giden yolda ${tasks.length} görevin ${doneTasks} tanesini bitirdin.`);
  const cta = nextSetup ? { label: nextSetup.label, go: nextSetup.go }
    : !hasPlan ? { label: tr('Create my roadmap', 'Yol haritamı oluştur'), go: () => onNavigate('roadmap') }
      : !task ? { label: tr('See jobs for me', 'Bana uygun ilanları gör'), go: () => onNavigate('candidate-jobs') } : null;

  const wishes = [
    ['candidate-jobs', Search, tr('I am looking for a job', 'İş arıyorum'), tr('See open jobs and apply', 'Açık ilanları gör ve başvur')],
    ['cv-builder', FilePenLine, tr('I need a CV', 'CV hazırlamak istiyorum'), tr('Six easy steps, then download it', '6 kolay adımda hazırla ve indir')],
    ['cv-analysis', FileSearch, tr('Is my CV good enough?', 'CV’m yeterince iyi mi?'), tr('Get a score and suggestions', 'Puanını ve önerileri gör')],
    ['interview-practice', MessageCircleQuestion, tr('I have an interview coming up', 'Mülakata gireceğim'), tr('Practise with five questions', '5 soruyla prova yap')],
    ['skill-map', Target, tr('What should I learn?', 'Ne öğrenmeliyim?'), tr('See which missing skill employers want most', 'İşverenler en çok hangi eksiğini istiyor, gör')],
    ['skill-card', BadgeCheck, tr('I want to show my skills', 'Becerilerimi göstermek istiyorum'), tr('Get a card you can share', 'Paylaşabileceğin bir kart al')],
  ];

  return <main className="mx-auto max-w-7xl px-5 py-6 text-ink sm:px-8 md:py-10">
    {data?.failed && <div role="alert" className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-danger/40 bg-danger-bg px-4 py-2 text-base text-danger"><span>{tr('Some of your details could not be loaded, so this page may look incomplete. Nothing was deleted.', 'Bazı bilgilerin yüklenemedi, bu yüzden sayfa eksik görünebilir. Hiçbir kaydın silinmedi.')}</span><button type="button" onClick={retry} className="min-h-11 font-semibold underline underline-offset-4">{i18n.t('Tekrar dene')}</button></div>}
    <MapPanel aria-labelledby="dash-title" aria-busy={loading}>
      {loading ? <div className="min-h-[520px] p-6 sm:p-10"><h1 id="dash-title" className="text-lg text-white/80">{tr('Loading your route...', 'Rotan hazırlanıyor...')}</h1></div> : <div className="page-in p-6 sm:p-10 lg:p-12">
        <div className={`grid grid-cols-1 items-center gap-8 ${hasPlan ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12' : ''}`}>
          <div className="min-w-0">
            <p className="text-lg text-white/80">{greeting()}{firstName ? `, ${firstName}` : ''}</p>
            <h1 id="dash-title" className="mt-2 max-w-[16ch] font-display text-4xl font-semibold leading-[1.05] tracking-[-0.02em] sm:text-5xl xl:text-6xl">{heading}</h1>
            <p className="mt-4 max-w-[46ch] text-lg leading-8 text-white/85">{lead}</p>
            {cta && <button type="button" onClick={cta.go} className="mt-7 inline-flex min-h-14 items-center gap-3 rounded-md bg-white px-6 text-lg font-semibold text-ink hover:bg-wash focus-visible:outline-white">{cta.label}<ArrowRight size={20} aria-hidden="true" /></button>}
          </div>
          {hasPlan && (task || justDone) && <TodayTask task={task} justDone={justDone} busy={busy} error={taskError} onComplete={() => setCompleted(task, true)} onUndo={() => setCompleted(justDone, false)} onOpen={() => onNavigate('roadmap', '#gorevler')} />}
        </div>
        <div className="mt-10 border-t border-white/15 pt-6"><RouteMap stops={stops} goal={goal} compactOnPhone={hasPlan} label={tr('Your route to your goal', 'Hedefine giden rotan')} /></div>
      </div>}
    </MapPanel>

    <section aria-labelledby="dash-wishes" className="mt-12">
      <SectionHead id="dash-wishes" title={tr('What would you like to do?', 'Ne yapmak istiyorsun?')} />
      <ul className="mt-4 grid border-t border-line-strong md:grid-cols-2 md:gap-x-10">{wishes.map(([screen, Icon, title, text]) => <li key={screen} className="border-b border-line-strong">
        <button type="button" onClick={() => onNavigate(screen)} className="group flex min-h-[84px] w-full items-center gap-4 py-3 text-left">
          <Icon size={28} strokeWidth={1.7} className="shrink-0 text-ink" aria-hidden="true" />
          <span className="min-w-0 flex-1"><span className="block text-lg font-semibold leading-7 text-ink underline-offset-4 group-hover:underline">{title}</span><span className="block text-base text-muted">{text}</span></span>
          <ArrowRight size={21} className="shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-ink motion-reduce:transition-none" aria-hidden="true" />
        </button></li>)}</ul>
    </section>

    {recentApplications.length > 0 && <section aria-labelledby="dash-apps" className="mt-14">
      <SectionHead id="dash-apps" title={tr('Where are my applications?', 'Başvurularım ne durumda?')} action={tr('See all', 'Tümünü gör')} onAction={() => onNavigate('candidate-jobs')} />
      <ul className="mt-5 divide-y divide-line overflow-hidden rounded-lg border border-line-strong bg-surface">{recentApplications.map((item) => {
        const job = findJob(item.jobId);
        const stage = pipeline.indexOf(item.status);
        return <li key={item.id} className="grid items-center gap-x-6 gap-y-3 p-4 sm:grid-cols-[minmax(0,1fr)_200px_auto] sm:px-5">
          <span className="flex min-w-0 items-center gap-4"><CompanyMark name={job?.companyName} size="size-11 text-lg" /><span className="min-w-0"><strong className="block text-base text-ink [overflow-wrap:anywhere]">{job?.title || tr('Archived or closed listing', 'Arşivlenmiş veya kapanmış ilan')}</strong><span className="block truncate text-base text-muted">{job?.companyName}</span></span></span>
          <span className="grid grid-cols-4 gap-1" aria-hidden="true">{pipeline.map((step, index) => <span key={step} className={`h-2 rounded-sm ${stage >= index ? (item.status === 'teklif' ? 'bg-ok' : 'bg-ink') : 'bg-line'}`} />)}</span>
          <span className="flex flex-wrap items-center gap-3 sm:justify-end"><span className={`rounded-md px-2.5 py-1 text-base font-semibold ${statusTone(item.status)}`}>{labels[item.status] ?? item.status}</span>{item.status === 'mulakat' && job && <button type="button" onClick={() => onNavigate('interview-practice', `?job=${encodeURIComponent(item.jobId)}`)} className="inline-flex min-h-11 items-center gap-1.5 text-base font-semibold text-link underline underline-offset-4 hover:text-ink">{tr('Practise for it', 'Provasını yap')}</button>}</span>
        </li>;
      })}</ul>
    </section>}

    <section aria-labelledby="dash-jobs" className="mt-14">
      <SectionHead id="dash-jobs" title={tr('Jobs for you', 'Sana uygun ilanlar')} action={jobCount > 0 ? tr(`All ${jobCount} jobs`, `Tüm ilanlar (${jobCount})`) : null} onAction={() => onNavigate('candidate-jobs')} />
      {loading ? <div className="mt-5 h-56" aria-busy="true" /> : top.length === 0
        ? <div className="mt-5 rounded-lg border border-dashed border-line-strong p-8 text-center"><p className="text-base leading-7 text-muted">{tr('Open listings will appear here, ordered by how well they fit your skills.', 'Açık ilanlar, becerilerine uyum sırasıyla burada görünecek.')}</p></div>
        : <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{top.map((item) => <JobCard key={item.job.id} {...item} onOpen={() => onNavigate('candidate-jobs', `?job=${encodeURIComponent(item.job.id)}`)} />)}</ul>}
      {top.length > 0 && <p className="mt-4 text-sm leading-6 text-muted">{tr('Matches compare your saved skills with listing text; they are not a hiring prediction.', 'Eşleşmeler kayıtlı becerilerinle ilan metnini karşılaştırır; işe alınma tahmini değildir.')}</p>}
    </section>
  </main>;
}
