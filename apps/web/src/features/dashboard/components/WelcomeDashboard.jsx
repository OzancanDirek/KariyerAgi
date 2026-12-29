import { PathoraLoader } from '../../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../../i18n.js';
import { daysUntil } from '../../marketplace/recruitment.js';
import { useEffect, useMemo, useState } from 'react';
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
import { Scene } from '../../../design/Scene.jsx';
import { Go, Ic } from '../../../design/icons.jsx';
import { CompanyLogo, MatchTag, More, statusTagTone, Stops } from '../../../design/ui.jsx';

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
  return <>
    {justDone && <div role="status" className="msg ok row sp wrap"><span className="row tight"><Ic n="ok" s={18} /><b>{tr('Done. Your route moved forward.', 'Tamamlandı. Rotanda ilerledin.')}</b></span><button type="button" disabled={busy} onClick={onUndo} className="btn t"><Ic n="redo" s={18} />{tr('Undo', 'Geri al')}</button></div>}
    {error && <p role="alert" className="msg bad">{error}</p>}
    {task ? <>
      <h2 className="todayt brk">{task.title}</h2>
      <p className="sub clamp">{task.description}</p>
      <div className="meta"><span><Ic n="time" />{tr(`About ${task.estimatedHours} hours`, `Yaklaşık ${task.estimatedHours} saat`)}</span><span><Ic n="road" />{i18n.t(task.skillName)}</span>{isOverdue(task) && <span className="here"><Ic n="date" />{tr('Date passed, you can still do it', 'Tarihi geçti, yine de yapabilirsin')}</span>}</div>
      <div className="row wrap act">
        <button type="button" disabled={busy} onClick={onComplete} className="btn a"><Ic n="ok" />{busy ? tr('Saving...', 'Kaydediliyor...') : tr('I finished this', 'Bunu bitirdim')}</button>
        <button type="button" onClick={onOpen} className="btn g">{tr('How do I do it?', 'Nasıl yapacağım?')}</button>
      </div>
    </> : <p className="sub">{tr('Every task in this plan is done. Now is a good time to apply.', 'Bu plandaki tüm görevler bitti. Şimdi başvuru yapmak için iyi bir zaman.')}</p>}
  </>;
}

const statusLabels = () => ({ gonderildi: tr('Sent', 'Gönderildi'), inceleniyor: tr('In review', 'İnceleniyor'), mulakat: tr('Interview', 'Mülakat'), teklif: tr('Offer', 'Teklif'), reddedildi: tr('Rejected', 'Reddedildi'), geri_cekildi: tr('Withdrawn', 'Geri çekildi') });
const pipeline = ['gonderildi', 'inceleniyor', 'mulakat', 'teklif'];

function JobRow({ job, match, count, onOpen }) {
  const skills = match?.matchedSkills?.slice(0, 3) ?? [];
  const left = deadlineText(job.applicationDeadline);
  return <li><button type="button" onClick={onOpen} className="jrow"><CompanyLogo name={job.companyName} />
    <span><strong className="block brk">{job.title}</strong><span className="sm dim brk">{[job.companyName, job.location].filter(Boolean).join(', ')}{left && `. ${left}`}</span>{skills.length > 0 && <span className="row wrap chips">{skills.map((name) => <span key={name} className="tag">{i18n.t(name)}</span>)}</span>}</span>
    <span className="stack end"><MatchTag count={count} /><span className="lk sm">{tr('View listing', 'İlanı incele')}</span></span></button></li>;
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
    ['candidate-jobs', 'find', tr('I am looking for a job', 'İş arıyorum'), tr('See open jobs and apply', 'Açık ilanları gör ve başvur')],
    ['cv-builder', 'cv', tr('I need a CV', 'CV hazırlamak istiyorum'), tr('Six easy steps, then download it', '6 kolay adımda hazırla ve indir')],
    ['cv-analysis', 'shield', tr('Is my CV good enough?', 'CV’m yeterince iyi mi?'), tr('Get a score and suggestions', 'Puanını ve önerileri gör')],
    ['interview-practice', 'chat', tr('I have an interview coming up', 'Mülakata gireceğim'), tr('Practise with five questions', '5 soruyla prova yap')],
    ['skill-map', 'aim', tr('What should I learn?', 'Ne öğrenmeliyim?'), tr('See which missing skill employers want most', 'İşverenler en çok hangi eksiğini istiyor, gör')],
    ['skill-card', 'card', tr('I want to show my skills', 'Becerilerimi göstermek istiyorum'), tr('Get a card you can share', 'Paylaşabileceğin bir kart al')],
  ];

  if (loading) return <main><PathoraLoader message={i18n.t('Kariyer yol haritan hazırlanıyor…')} /></main>;

  // Basamaklar gerçek ilerlemeyi gösterir: kurulumda duraklar, plan varken görevler. Çok görevli planda haftalar.
  const steps3d = hasPlan && tasks.length <= 12 ? tasks.map((item) => item.completed) : stops.map((stop) => stop.state === 'done');
  const here = steps3d.indexOf(false);

  return <main className="in">
    {data.failed && <div role="alert" className="msg bad row sp wrap mb-4"><span>{tr('Some of your details could not be loaded, so this page may look incomplete. Nothing was deleted.', 'Bazı bilgilerin yüklenemedi, bu yüzden sayfa eksik görünebilir. Hiçbir kaydın silinmedi.')}</span><button type="button" onClick={retry} className="btn t">{i18n.t('Tekrar dene')}</button></div>}
    <section className="card on today" aria-labelledby="dash-title">
      <Scene name="stairs" tone="dark" eager n={steps3d.length} state={{ at: here < 0 ? steps3d.length : here, done: steps3d }} label={tr(`${steps3d.filter(Boolean).length} of ${steps3d.length} steps are done`, `${steps3d.length} basamağın ${steps3d.filter(Boolean).length} tanesi tamam`)} />
      <div className="tx">
        <p className="sub">{greeting()}{firstName ? `, ${firstName}` : ''}</p>
        <h1 id="dash-title">{heading}</h1>
        <p className="sub">{lead}</p>
        {cta && <div className="row wrap act"><button type="button" onClick={cta.go} className="btn a">{cta.label} <Go /></button></div>}
        {hasPlan && (task || justDone) && <TodayTask task={task} justDone={justDone} busy={busy} error={taskError} onComplete={() => setCompleted(task, true)} onUndo={() => setCompleted(justDone, false)} onOpen={() => onNavigate('roadmap', '#gorevler')} />}
      </div>
      <Stops stops={stops} goal={goal} label={tr('Your route to your goal', 'Hedefine giden rotan')} />
    </section>

    <section className="sec" aria-labelledby="dash-wishes"><h2 id="dash-wishes">{tr('What would you like to do?', 'Ne yapmak istiyorsun?')}</h2>
      <ul className="quick">{wishes.map(([screen, icon, title, text]) => <li key={screen}><button type="button" onClick={() => onNavigate(screen)}><Ic n={icon} /><b>{title}</b><span className="sm dim">{text}</span></button></li>)}</ul>
    </section>

    <div className="duo sec">
      {recentApplications.length > 0 && <section aria-labelledby="dash-apps"><div className="row sp"><h2 id="dash-apps">{tr('Where are my applications?', 'Başvurularım ne durumda?')}</h2><More onClick={() => onNavigate('candidate-jobs')}>{tr('See all', 'Tümünü gör')}</More></div>
        <ul className="card list apps">{recentApplications.map((item) => {
          const job = findJob(item.jobId);
          const stage = pipeline.indexOf(item.status);
          return <li key={item.id} className="arow"><CompanyLogo name={job?.companyName || item.companyName} />
            <span><strong className="block brk">{job?.title || item.jobTitle || tr('Archived or closed listing', 'Arşivlenmiş veya kapanmış ilan')}</strong><span className="sm dim brk">{job?.companyName || item.companyName}</span>{item.status === 'mulakat' && job && <button type="button" onClick={() => onNavigate('interview-practice', `?job=${encodeURIComponent(item.jobId)}`)} className="alink sm">{tr('Practise for it', 'Provasını yap')}</button>}</span>
            <span className={`stage4 ${item.status === 'teklif' ? 'w' : ''}`} aria-hidden="true">{pipeline.map((step, index) => <i key={step} className={stage >= index ? 'x' : ''} />)}</span>
            <span className={`tag ${statusTagTone(item.status)}`}>{labels[item.status] ?? item.status}</span></li>;
        })}</ul></section>}
      <section aria-labelledby="dash-jobs"><div className="row sp"><h2 id="dash-jobs">{tr('Jobs for you', 'Sana uygun ilanlar')}</h2>{jobCount > 0 && <More onClick={() => onNavigate('candidate-jobs')}>{tr(`All ${jobCount} jobs`, `Tüm ilanlar (${jobCount})`)}</More>}</div>
        {top.length === 0 ? <div className="card empty"><p className="sub">{tr('Open listings will appear here, ordered by how well they fit your skills.', 'Açık ilanlar, becerilerine uyum sırasıyla burada görünecek.')}</p></div>
          : <ul className="list card fits">{top.map((item) => <JobRow key={item.job.id} {...item} onOpen={() => onNavigate('candidate-jobs', `?job=${encodeURIComponent(item.job.id)}`)} />)}</ul>}
      </section>
    </div>
    {top.length > 0 && <p className="sm dim sec1">{tr('Matches compare your saved skills with listing text; they are not a hiring prediction.', 'Eşleşmeler kayıtlı becerilerinle ilan metnini karşılaştırır; işe alınma tahmini değildir.')}</p>}
  </main>;
}
