import i18n from '../../../i18n.js';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, Briefcase, CalendarDays, Check, Compass, FilePenLine, FileSearch, FileText, MapPin, MessageCircleQuestion, Network, Plus, Target } from 'lucide-react';
import { profileApi } from '../../profile/api/profileApi.js';
import { careerProfileApi } from '../../profile/api/careerProfileApi.js';
import { cvApi } from '../../profile/api/cvApi.js';
import { experienceApi } from '../../profile/api/experienceApi.js';
import { educationApi } from '../../profile/api/educationApi.js';
import { projectApi } from '../../profile/api/projectApi.js';
import { skillsApi } from '../../skills/skillsApi.js';
import { jobApi } from '../../marketplace/jobApi.js';

const tr = (en, trText) => (i18n.language === 'en' ? en : trText);

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return tr('Good morning', 'Günaydın');
  if (hour < 18) return tr('Good afternoon', 'İyi günler');
  return tr('Good evening', 'İyi akşamlar');
}

const settled = (result, fallback) => (result.status === 'fulfilled' && result.value != null ? result.value : fallback);

function useDashboardData(runAuthenticated) {
  const [data, setData] = useState(null);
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
    ]).then(([personal, career, cvs, experiences, educations, projects, skillMap, jobs, matches, applications]) => {
      if (!active) return;
      setData({
        personal: settled(personal, null),
        career: settled(career, null),
        cvs: settled(cvs, []),
        recordCount: [experiences, educations, projects].reduce((sum, item) => sum + settled(item, []).length, 0),
        skills: (settled(skillMap, { skills: [] }).skills ?? []).filter((skill) => skill.selected),
        jobs: settled(jobs, []),
        matches: settled(matches, []),
        applications: settled(applications, []),
      });
    });
    return () => { active = false; };
  }, [runAuthenticated]);
  return data;
}

function buildSteps(data, onNavigate) {
  return [
    { id: 'profile', label: tr('Complete your profile', 'Profilini tamamla'), why: tr('Employers and every tool here start from your basic details.', 'İşverenler ve buradaki tüm araçlar temel bilgilerinden başlar.'), done: Boolean(data?.personal?.firstName), go: () => onNavigate('profile-edit') },
    { id: 'goal', label: tr('Set your career goal', 'Kariyer hedefini belirle'), why: tr('A target role lets Pathora rank jobs and plan your roadmap.', 'Hedef pozisyon, ilanları sıralamamızı ve yol haritanı çıkarmamızı sağlar.'), done: Boolean(data?.career?.targetTitle), go: () => onNavigate('career-goals') },
    { id: 'records', label: tr('Add experience or education', 'Deneyim ve eğitimini ekle'), why: tr('Your history is what your CV and job matches are built from.', 'CV’n ve ilan eşleşmelerin geçmişinden oluşturulur.'), done: (data?.recordCount ?? 0) > 0, go: () => onNavigate('records-experiences') },
    { id: 'cv', label: tr('Upload your CV', 'CV’ni yükle'), why: tr('Upload it once to analyse it and attach it to applications.', 'Bir kez yükle; analiz et ve başvurulara ekle.'), done: (data?.cvs?.length ?? 0) > 0, go: () => onNavigate('records-cv') },
    { id: 'skills', label: tr('Mark your skills', 'Becerilerini işaretle'), why: tr('Marked skills are what jobs are matched against.', 'İlanlar, işaretlediğin becerilerle eşleştirilir.'), done: (data?.skills?.length ?? 0) > 0, go: () => onNavigate('skill-map') },
    { id: 'apply', label: tr('Send your first application', 'İlk başvurunu yap'), why: tr('Your profile is ready. Pick a role that fits and apply.', 'Profilin hazır. Sana uyan bir pozisyon seç ve başvur.'), done: (data?.applications?.length ?? 0) > 0, go: () => onNavigate('candidate-jobs') },
  ];
}

function daysLeft(value) {
  if (!value) return null;
  const end = new Date(value);
  return Number.isNaN(end.getTime()) ? null : Math.max(0, Math.ceil((end.getTime() - Date.now()) / 86400000));
}

function deadlineText(value) {
  const days = daysLeft(value);
  if (days === null) return null;
  return days === 0 ? tr('Last day', 'Son gün') : days === 1 ? tr('1 day left', '1 gün kaldı') : tr(`${days} days left`, `${days} gün kaldı`);
}

const markTones = ['bg-wash text-ink', 'bg-ok-bg text-ok', 'bg-accent/20 text-accent-ink', 'bg-[#DCE6F2] text-link'];
function CompanyMark({ name, size = 'size-11 text-lg' }) {
  const label = (name || '?').trim();
  const tone = markTones[[...label].reduce((sum, char) => sum + char.charCodeAt(0), 0) % markTones.length];
  return <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-lg font-display font-semibold ${size} ${tone}`}>{label.charAt(0).toLocaleUpperCase('tr-TR')}</span>;
}

/* Boş profil alanı: kesikli çerçeveli, tıklanınca ilgili ekrana götüren yuva */
function EmptySlot({ children, onClick }) {
  return <button type="button" onClick={onClick} className="inline-flex min-h-9 items-center gap-1.5 rounded-md border border-dashed border-line-strong px-2.5 text-sm font-semibold text-link transition-colors hover:border-ink hover:bg-paper hover:text-ink"><Plus size={14} aria-hidden="true" />{children}</button>;
}

function ProfileRow({ icon: Icon, label, children }) {
  return <div className="flex items-center gap-3 border-t border-line py-3 first:border-t-0">
    <Icon size={17} className="shrink-0 text-soft" aria-hidden="true" />
    <span className="w-24 shrink-0 text-sm text-muted">{label}</span>
    <span className="min-w-0 flex-1 text-sm font-semibold text-ink">{children}</span>
  </div>;
}

/* Hero'nun sağındaki imza öğe: profilin bugünkü hâli, eksikleri davet eden yuvalarla */
function ProfilePreview({ data, steps, done, firstName, lastName, matchingJobs, onNavigate }) {
  const [shown, setShown] = useState(false);
  useEffect(() => { const timer = setTimeout(() => setShown(true), 60); return () => clearTimeout(timer); }, []);
  const initials = `${firstName[0] || ''}${lastName[0] || ''}`.toLocaleUpperCase('tr-TR') || 'P';
  const target = data?.career?.targetTitle?.trim();
  const industry = data?.career?.targetIndustry?.trim();
  const skills = data?.skills ?? [];
  const primaryCv = data?.cvs?.find((file) => file.isPrimary) ?? data?.cvs?.[0];
  const records = data?.recordCount ?? 0;

  return <div className="relative mx-auto w-full min-w-0 max-w-[440px] lg:mx-0 lg:ml-auto">
    <div aria-hidden="true" className={`absolute inset-0 rounded-xl bg-white/[0.07] transition-all duration-700 ease-out motion-reduce:transition-none ${shown ? 'translate-x-4 translate-y-4 rotate-[2.5deg]' : 'translate-x-0 translate-y-0 rotate-0'}`} />
    <div aria-hidden="true" className={`absolute inset-0 rounded-xl bg-white/[0.12] transition-all delay-75 duration-700 ease-out motion-reduce:transition-none ${shown ? 'translate-x-2 translate-y-2 rotate-[1.2deg]' : 'translate-x-0 translate-y-0 rotate-0'}`} />
    <article aria-label={tr('Your profile today', 'Profilinin bugünkü hâli')} className={`relative rounded-xl bg-surface p-6 text-ink transition-all duration-700 ease-out motion-reduce:transition-none sm:p-7 ${shown ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}>
      <div className="flex items-start gap-4">
        <span className="relative flex size-16 shrink-0 items-center justify-center rounded-lg bg-ink font-display text-2xl font-semibold text-white" aria-hidden="true">
          {initials}
          <span className="absolute -bottom-1 -right-1 size-3.5 bg-accent ring-[3px] ring-surface" />
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="truncate font-display text-2xl font-semibold leading-tight">{`${firstName} ${lastName}`.trim() || tr('Your name', 'Adın')}</p>
          <div className="mt-1.5">{target
            ? <p className="truncate text-base text-muted">{target}{industry ? <span className="text-soft"> · {industry}</span> : null}</p>
            : <EmptySlot onClick={() => onNavigate('career-goals')}>{tr('Add target role', 'Hedef pozisyon ekle')}</EmptySlot>}</div>
        </div>
      </div>

      <div className="mt-6">
        <p className="text-xs font-semibold text-muted">{tr('Skills', 'Beceriler')}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {skills.length > 0
            ? <>{skills.slice(0, 6).map((skill) => <span key={skill.id ?? skill.name} className="rounded-md bg-wash px-2.5 py-1 text-sm font-semibold text-ink">{i18n.t(skill.name)}</span>)}{skills.length > 6 && <span className="rounded-md px-1.5 py-1 text-sm font-semibold text-soft">+{skills.length - 6}</span>}</>
            : <EmptySlot onClick={() => onNavigate('skill-map')}>{tr('Mark your skills', 'Becerilerini işaretle')}</EmptySlot>}
        </div>
      </div>

      <div className="mt-5">
        <ProfileRow icon={Briefcase} label={tr('History', 'Geçmiş')}>{records > 0 ? tr(`${records} records`, `${records} kayıt`) : <EmptySlot onClick={() => onNavigate('records-experiences')}>{tr('Add experience', 'Deneyim ekle')}</EmptySlot>}</ProfileRow>
        <ProfileRow icon={FileText} label="CV">{primaryCv ? <span className="block truncate">{primaryCv.fileName || primaryCv.originalFileName || tr('Uploaded', 'Yüklendi')}</span> : <EmptySlot onClick={() => onNavigate('records-cv')}>{tr('Upload CV', 'CV yükle')}</EmptySlot>}</ProfileRow>
      </div>

      <div className="mt-4 border-t border-line pt-5">
        <div className="flex items-baseline justify-between gap-3"><p className="text-sm font-semibold text-ink">{tr('Profile strength', 'Profil gücü')}</p><p className="text-sm tabular-nums text-muted"><strong className="font-semibold text-ink">{done}</strong> / {steps.length}</p></div>
        <ol className="mt-2.5 grid gap-1" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }} aria-hidden="true">
          {steps.map((step, index) => <li key={step.id} className="h-2 overflow-hidden rounded-sm bg-wash"><span className={`block h-full origin-left transition-transform duration-500 ease-out motion-reduce:transition-none ${step.done ? 'bg-ink' : ''}`} style={{ transform: shown && step.done ? 'scaleX(1)' : 'scaleX(0)', transitionDelay: `${300 + index * 90}ms` }} /></li>)}
        </ol>
      </div>
    </article>
    {matchingJobs > 0 && <button type="button" onClick={() => onNavigate('candidate-jobs')} className={`group absolute -bottom-9 left-4 flex items-center gap-3 rounded-lg bg-white py-2.5 pl-2.5 pr-4 text-left text-ink ring-1 ring-line transition-all delay-500 duration-500 ease-out hover:ring-ink motion-reduce:transition-none sm:-left-8 ${shown ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}>
      <span className="flex size-9 items-center justify-center rounded-md bg-ok-bg text-ok" aria-hidden="true"><Check size={18} strokeWidth={2.6} /></span>
      <span><span className="block text-sm font-semibold leading-5">{tr(`${matchingJobs} jobs fit this profile`, `${matchingJobs} ilan bu profile uyuyor`)}</span><span className="block text-xs text-muted">{tr('Based on your skills', 'Becerilerine göre')}</span></span>
      <ArrowRight size={15} className="ml-1 text-soft transition-transform group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden="true" />
    </button>}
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

export function WelcomeDashboard({ user, runAuthenticated, onNavigate }) {
  const data = useDashboardData(runAuthenticated);
  const loading = data === null;
  const steps = useMemo(() => buildSteps(data, onNavigate), [data, onNavigate]);
  const done = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done);
  const firstName = data?.personal?.firstName || user?.firstName || '';
  const lastName = data?.personal?.lastName || user?.lastName || '';

  const ranked = useMemo(() => {
    if (!data) return [];
    const byId = new Map(data.matches.map((item) => [item.jobId, item]));
    return data.jobs
      .map((job) => ({ job, match: byId.get(job.id), count: byId.get(job.id)?.matchedSkills?.length ?? 0 }))
      .sort((a, b) => b.count - a.count);
  }, [data]);
  const top = ranked.slice(0, 3);
  const matchingJobs = ranked.filter((item) => item.count > 0).length;
  const jobCount = data?.jobs?.length ?? 0;
  const labels = statusLabels();
  const recentApplications = [...(data?.applications ?? [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4);
  const findJob = (id) => data?.jobs?.find((job) => job.id === id);

  const lead = loading ? '' : jobCount === 0
    ? tr('There are no open listings right now. Keep your profile ready for the next ones.', 'Şu anda açık ilan yok. Yenileri için profilini hazır tut.')
    : matchingJobs > 0
      ? tr(`${jobCount} open listings today, and ${matchingJobs} of them fit skills you already have.`, `Bugün ${jobCount} açık ilan var; ${matchingJobs} tanesi zaten sahip olduğun becerilere uyuyor.`)
      : tr(`${jobCount} open listings today. Mark your skills to see which ones fit you.`, `Bugün ${jobCount} açık ilan var. Hangilerinin sana uyduğunu görmek için becerilerini işaretle.`);

  const tools = [
    ['cv-analysis', FileSearch, tr('CV analysis', 'CV analizi')],
    ['interview-practice', MessageCircleQuestion, tr('Interview practice', 'Mülakat provası')],
    ['roadmap', Compass, tr('Career roadmap', 'Yol haritası')],
    ['skill-map', Network, tr('Skill map', 'Beceri haritası')],
    ['cv-builder', FilePenLine, tr('CV builder', 'CV oluşturucu')],
  ];

  return <div className="text-ink">
    <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 md:py-12">
      <section aria-labelledby="dash-title" className="relative overflow-hidden rounded-xl bg-ink text-white">
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full text-white/[0.06]"><defs><pattern id="dash-ledger" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="currentColor" strokeWidth="1" /></pattern></defs><rect width="100%" height="100%" fill="url(#dash-ledger)" /></svg>
        <div className="relative grid grid-cols-1 items-center gap-14 p-6 pb-16 sm:p-10 sm:pb-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:gap-16 lg:p-14 xl:p-16">
          <div className="page-in min-w-0">
            <p className="text-base font-semibold text-white/70">{greeting()}{firstName ? `, ${firstName}` : ''}</p>
            <h1 id="dash-title" className="mt-3 max-w-[15ch] font-display text-4xl font-semibold leading-[1.02] tracking-[-0.02em] sm:text-5xl xl:text-[3.75rem]">
              {loading ? ' ' : next ? tr('Your next role starts with one step.', 'Bir sonraki işin tek bir adımla başlıyor.') : tr('You are ready. Go get the role.', 'Hazırsın. Şimdi sıra o işte.')}
            </h1>
            <p className="mt-5 min-h-7 max-w-[48ch] text-lg leading-8 text-white/80">{lead}</p>
            {!loading && <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-4">
              {next
                ? <button type="button" onClick={next.go} className="group inline-flex min-h-[52px] items-center gap-2.5 rounded-md bg-white px-6 text-base font-semibold text-ink transition-colors hover:bg-wash">{next.label}<ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></button>
                : <button type="button" onClick={() => onNavigate('candidate-jobs')} className="group inline-flex min-h-[52px] items-center gap-2.5 rounded-md bg-white px-6 text-base font-semibold text-ink transition-colors hover:bg-wash">{tr('See jobs for you', 'Sana uygun ilanları gör')}<ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" /></button>}
              {next && <p className="max-w-[34ch] text-sm leading-6 text-white/65">{next.why}</p>}
            </div>}
          </div>
          {!loading && <ProfilePreview data={data} steps={steps} done={done} firstName={firstName} lastName={lastName} matchingJobs={matchingJobs} onNavigate={onNavigate} />}
        </div>
      </section>

      <nav aria-label={tr('Quick access', 'Hızlı erişim')} className="mt-6 flex gap-2 overflow-x-auto pb-1">
        {tools.map(([screen, Icon, title]) => <button key={screen} type="button" onClick={() => onNavigate(screen)} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-ink"><Icon size={17} className="text-muted" aria-hidden="true" />{title}</button>)}
      </nav>

      <section aria-labelledby="dash-jobs" className="mt-14">
        <SectionHead id="dash-jobs" title={tr('Jobs for you', 'Sana uygun ilanlar')} action={jobCount > 0 ? tr(`All ${jobCount} jobs`, `Tüm ilanlar (${jobCount})`) : null} onAction={() => onNavigate('candidate-jobs')} />
        {loading ? <div className="mt-5 h-56" aria-busy="true" /> : top.length === 0
          ? <div className="mt-5 rounded-lg border border-dashed border-line-strong p-8 text-center"><p className="text-base leading-7 text-muted">{tr('Open listings will appear here, ordered by how well they fit your skills.', 'Açık ilanlar, becerilerine uyum sırasıyla burada görünecek.')}</p></div>
          : <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{top.map((item) => <JobCard key={item.job.id} {...item} onOpen={() => onNavigate('candidate-jobs')} />)}</ul>}
      </section>

      {recentApplications.length > 0 && <section aria-labelledby="dash-apps" className="mt-14">
        <SectionHead id="dash-apps" title={tr('Your applications', 'Başvurularım')} action={tr('Manage', 'Yönet')} onAction={() => onNavigate('candidate-jobs')} />
        <ul className="mt-5 divide-y divide-line overflow-hidden rounded-lg border border-line-strong bg-surface">{recentApplications.map((item) => {
          const job = findJob(item.jobId);
          const stage = pipeline.indexOf(item.status);
          return <li key={item.id} className="grid items-center gap-x-5 gap-y-3 p-4 sm:grid-cols-[minmax(0,1fr)_220px_auto] sm:px-5">
            <span className="flex min-w-0 items-center gap-4"><CompanyMark name={job?.companyName} size="size-10 text-base" /><span className="min-w-0"><strong className="block truncate text-base text-ink">{job?.title || tr('Archived or closed listing', 'Arşivlenmiş veya kapanmış ilan')}</strong><span className="block truncate text-sm text-muted">{job?.companyName}</span></span></span>
            <span className="grid grid-cols-4 gap-1" aria-hidden="true">{pipeline.map((step, index) => <span key={step} className={`h-1.5 rounded-sm ${stage >= index ? (item.status === 'teklif' ? 'bg-ok' : 'bg-ink') : 'bg-line'}`} />)}</span>
            <span className={`justify-self-start rounded-md px-2.5 py-1 text-sm font-semibold sm:justify-self-end ${statusTone(item.status)}`}>{labels[item.status] ?? item.status}</span>
          </li>;
        })}</ul>
      </section>}

      {!loading && <p className="mt-14 flex items-center gap-2 text-sm text-soft"><Target size={15} aria-hidden="true" />{tr('Matches compare your saved skills with listing text; they are not a hiring prediction.', 'Eşleşmeler kayıtlı becerilerinle ilan metnini karşılaştırır; işe alınma tahmini değildir.')}</p>}
    </main>
  </div>;
}
