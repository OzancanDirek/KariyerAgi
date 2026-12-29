import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronDown, LoaderCircle, Plus, Search, Sparkles } from 'lucide-react';
import { catalogName, providerName, resourceTitle } from '../../shared/i18n/catalogName.js';
import { learningResourceApi } from '../resources/learningResourceApi.js';
import { customCareerApi } from '../resources/customCareerApi.js';
import { roadmapTaskApi } from '../roadmap/roadmapApi.js';
import { skillsApi } from '../skills/skillsApi.js';
import { SkillQuizModal } from '../skills/SkillQuizModal.jsx';
import { inLanguage, sameSkill, skillsToLearn } from './learningModel.js';
import { useLearningPath } from './useLearningPath.js';

const primary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:opacity-50';
const outline = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface px-5 text-base font-semibold text-ink hover:bg-wash disabled:opacity-50';
const types = { dokumantasyon: 'Dokümantasyon', kurs: 'Kurs', makale: 'Makale', video: 'Video', uygulama: 'Uygulama' };
const levels = { baslangic: 'Başlangıç', orta: 'Orta', ileri: 'İleri' };

/* Yolun bir durağı: solda numara ve çizgi, sağda içerik. */
function Step({ number, title, lead, done, last, children }) {
  return <li className="relative grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[3.25rem_minmax(0,1fr)] sm:gap-x-6">
    {!last && <span className={`absolute bottom-0 left-[1.3rem] top-12 border-l-2 sm:left-[1.55rem] ${done ? 'border-ok' : 'border-dashed border-line-strong'}`} aria-hidden="true" />}
    <span className={`flex size-11 items-center justify-center rounded-full font-display text-xl font-semibold sm:size-[3.25rem] ${done ? 'bg-ok text-white' : 'border-2 border-ink bg-surface text-ink'}`} aria-hidden="true">{done ? <Check size={24} strokeWidth={3} /> : number}</span>
    <section className={last ? '' : 'pb-14'}>
      <h2 className="pt-1.5 font-display text-2xl font-semibold text-ink sm:pt-2.5 sm:text-3xl">{title}</h2>
      {lead && <p className="mt-2 max-w-[62ch] text-base leading-7 text-muted">{lead}</p>}
      {children}
    </section>
  </li>;
}

function ExternalLink({ href, children, note }) {
  return <a href={href} target="_blank" rel="noopener noreferrer" className="group flex min-h-14 items-center gap-3 py-3 hover:bg-wash">
    <span className="min-w-0 flex-1 px-1"><span className="block text-lg font-semibold text-ink underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">{children}</span>{note && <span className="block text-base text-muted">{note}</span>}</span>
    <ArrowUpRight size={19} className="mr-1 shrink-0 text-muted group-hover:text-ink" aria-hidden="true" />
  </a>;
}

/** Tek becerinin sayfası. Planım, Becerilerim, Kaynaklar ve ilan hazırlığı aynı sayfaya gelir. */
export function SkillScreen({ target, runAuthenticated, selectedRoleId, onOpenSkill, onOpenSkills, onOpenPlan, onPrepare }) {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'tr';
  const L = (tr, en) => (lang === 'en' ? en : tr);
  const path = useLearningPath(runAuthenticated, selectedRoleId);
  const [guide, setGuide] = useState(null);
  const [error, setError] = useState('');
  const [ownText, setOwnText] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [lesson, setLesson] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [preparing, setPreparing] = useState(false);
  const [testError, setTestError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let active = true;
    runAuthenticated((token) => learningResourceApi.skill(token, target))
      .then((value) => { if (active) setGuide(value); }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [runAuthenticated, target.skillId, target.name]);

  const { roadmap, map, skills } = path;
  const roleId = roadmap?.roleId ?? null;
  const personal = Boolean(roadmap?.isCustomRole);
  useEffect(() => {
    if (!roleId) { setTasks([]); return undefined; }
    let active = true;
    runAuthenticated((token) => roadmapTaskApi.list(token, roleId)).then((value) => { if (active) setTasks(value); }).catch(() => {});
    if (personal) runAuthenticated((token) => customCareerApi.latest(token)).then((value) => { if (active) setOwnText(value?.confirmedSkills ?? null); }).catch(() => {});
    return () => { active = false; };
  }, [runAuthenticated, roleId, personal, lang]);

  const wanted = useMemo(() => ({ skillId: guide?.skillId ?? target.skillId, name: guide?.name ?? target.name }), [guide, target]);
  const skill = skills.find((item) => sameSkill(item, wanted)) ?? null;
  // Rolde olmayan ama testi hazır beceriler için de test bulunur.
  const bank = skill?.bank ?? path.banks.find((item) => sameSkill({ name: item.skillName }, wanted)) ?? null;
  const bankId = bank?.id;
  useEffect(() => {
    if (!bankId) { setLesson(null); return undefined; }
    let active = true;
    runAuthenticated((token) => skillsApi.quizBank(token, bankId)).then((value) => { if (active) setLesson(value); }).catch(() => {});
    return () => { active = false; };
  }, [runAuthenticated, bankId]);

  if (error || path.error) return <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8"><p role="alert" className="rounded-md bg-danger-bg p-4 text-base text-danger">{error || path.error}</p><button type="button" onClick={onOpenSkills} className={`${outline} mt-5`}>{L('Becerilerime dön', 'Back to my skills')}</button></main>;
  if (!guide || !roadmap) return <main className="mx-auto max-w-7xl px-5 py-10 text-lg text-muted sm:px-8" role="status">{L('Beceri sayfası açılıyor...', 'Opening the skill page...')}</main>;

  const title = catalogName(guide);
  const role = roadmap.roles.find((item) => item.id === roleId);
  const roleName = role ? catalogName(role) : roadmap.targetTitle;
  const selected = Boolean(skill?.selected);
  const passedLessons = skill?.lessonsPassed ?? new Set();
  const attemptsFor = path.attempts.filter((item) => bank && item.banka_kodu === bank.id && item.gecti_mi);
  const passedIn = passedLessons.size ? passedLessons : new Set(attemptsFor.filter((item) => item.sinav_turu === 'tutorial').map((item) => item.bolum_kodu));
  const verified = Boolean(skill?.verified);
  const gate = Boolean(bank && !bank.practice);
  const tested = verified || (bank && lesson?.sections?.length > 0 && lesson.sections.every((section) => passedIn.has(section.id)));
  const canPrepare = Boolean(guide.skillId && skill && (skill.inRole || skill.selected));
  const jobIds = new Set(skill?.jobIds ?? []);
  const jobs = [...path.jobs, ...path.abroad].filter((job) => jobIds.has(job.id));
  const planTasks = tasks.filter((task) => sameSkill({ name: task.skillName }, { name: wanted.name }));
  const own = ownText?.find((item) => sameSkill({ skillId: item.catalogSkillId, name: item.name }, wanted));
  const exercise = !guide.nameEn && own && inLanguage(own.exercise, lang) ? own.exercise : guide.exercise?.[lang];
  const learn = skillsToLearn(skills);
  const next = learn.find((item) => !sameSkill(item, wanted));
  const searches = [...guide.searches].sort((a, b) => Number(b.language === lang) - Number(a.language === lang));
  const facts = [
    skill?.inRole && (skill.required ? L(`${roleName} için temel beceri.`, `Essential for ${roleName}.`) : L(`${roleName} için seni öne çıkaran beceri.`, `Helps you stand out as ${roleName}.`)),
    jobs.length > 0 && L(`Şu an ${jobs.length} ilanda isteniyor.`, `${jobs.length} current ${jobs.length === 1 ? 'listing asks' : 'listings ask'} for it.`),
  ].filter(Boolean).join(' ');

  async function prepare() {
    setPreparing(true); setTestError('');
    try {
      const created = await runAuthenticated((token) => skillsApi.generateQuiz(token, guide.skillId, roleId));
      path.setExtra((current) => ({ ...current, banks: [...current.banks.filter((item) => item.id !== created.id), created] }));
    } catch (failure) { setTestError(failure.message); }
    finally { setPreparing(false); }
  }

  async function add() {
    if (gate && !verified) { setQuiz({ type: 'skill_gate' }); return; }
    setSaving(true); setSaveError('');
    try {
      await runAuthenticated((token) => (guide.skillId ? skillsApi.add(token, guide.skillId) : skillsApi.addCustom(token, guide.name, categoryId)));
      setAdded(true); path.reload();
    } catch (failure) { setSaveError(failure.message); }
    finally { setSaving(false); }
  }

  async function passed() {
    if (quiz.type === 'skill_gate' && !selected) await runAuthenticated((token) => skillsApi.add(token, guide.skillId));
    if (quiz.type === 'skill_gate') setAdded(true);
    path.reload();
  }

  const prepareButton = <button type="button" disabled={preparing} onClick={prepare} className={outline}>{preparing ? <LoaderCircle size={19} className="animate-spin" aria-hidden="true" /> : <Sparkles size={19} aria-hidden="true" />}{preparing ? L('Hazırlanıyor, bir dakikayı bulabilir', 'Preparing, it can take a minute') : L('Kısa ders ve test hazırla', 'Prepare a short lesson and test')}</button>;

  return <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 md:py-12">
    <button type="button" onClick={onOpenSkills} className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-link hover:text-ink"><ArrowLeft size={18} aria-hidden="true" />{L('Becerilerim', 'My skills')}</button>
    <header className="page-in mt-3 border-b-2 border-ink pb-8">
      <h1 className="font-display text-4xl font-semibold leading-[1.05] text-ink [overflow-wrap:anywhere] sm:text-6xl">{title}</h1>
      {facts && <p className="mt-4 max-w-[60ch] text-lg leading-8 text-muted">{facts}</p>}
      {selected && <p className="mt-4 inline-flex items-center gap-2 rounded-md bg-ok-bg px-3 py-2 text-base font-semibold text-ok"><Check size={19} aria-hidden="true" />{verified ? L('Becerilerinde kayıtlı ve testle doğrulandı', 'In your skills and verified by a test') : L('Becerilerinde kayıtlı', 'In your skills')}</p>}
    </header>

    <div className="mt-12 grid items-start gap-x-14 gap-y-14 lg:grid-cols-[minmax(0,1fr)_19rem]">
    <ol className="min-w-0">
      <Step number={1} title={L('Öğren', 'Learn')} lead={L('Önce bu üç konuyu çalış. Konuya dokununca o konunun videoları YouTube’da aranır.', 'Study these three topics first. Tap a topic to search for videos about it on YouTube.')}>
        <ul className="mt-5 divide-y divide-line-strong border-y border-line-strong">{guide.topics.map((topic) => <li key={topic.tr}><ExternalLink href={lang === 'en' ? topic.videoUrlEn : topic.videoUrlTr}>{topic[lang]}</ExternalLink></li>)}</ul>
        {guide.resources.length > 0 && <div className="mt-9"><h3 className="text-xl font-semibold text-ink">{L('Seçtiğimiz kaynaklar', 'Resources we picked')}</h3>
          <ul className="mt-2 divide-y divide-line border-y border-line">{guide.resources.map((item) => <li key={item.id}><ExternalLink href={item.url} note={[providerName(item), i18n.t(types[item.type] ?? item.type), i18n.t(levels[item.level] ?? item.level), item.language === 'tr' ? L('Türkçe', 'Turkish') : L('İngilizce', 'English'), item.paid ? i18n.t('Ücretli') : i18n.t('Ücretsiz')].join(', ')}>{resourceTitle(item)}</ExternalLink></li>)}</ul></div>}
        {lesson?.sections?.length > 0 && <div className="mt-9"><h3 className="text-xl font-semibold text-ink">{L('Pathora’nın kısa dersi', 'Pathora’s short lesson')}</h3>
          {bank.practice && <p className="mt-1 text-base text-muted">{L('Yapay zekâ hazırladı, yönetici onayı bekliyor.', 'Prepared by AI, waiting for admin approval.')}</p>}
          <div className="mt-2 divide-y divide-line border-y border-line">{lesson.sections.map((section, index) => <details key={section.id} className="group" open={index === 0}><summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-1 text-lg font-semibold text-ink [&::-webkit-details-marker]:hidden"><span className="min-w-0 flex-1">{section.title?.[lang] ?? section.id}</span><ChevronDown size={20} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" /></summary>
            <div className="max-w-[68ch] space-y-3 px-1 pb-5 text-base leading-7 text-ink">{section.lesson?.map((item, part) => <div key={part}><p>{item.text?.[lang]}</p>{item.code && <pre className="mt-2 overflow-x-auto rounded-md bg-wash p-3 text-sm leading-6">{item.code}</pre>}</div>)}</div></details>)}</div></div>}
        {!bank && canPrepare && path.ready && <div className="mt-9"><h3 className="text-xl font-semibold text-ink">{L('Burada okumak ister misin?', 'Would you like to read it here?')}</h3><p className="mb-4 mt-1 max-w-[62ch] text-base leading-7 text-muted">{L('Yapay zekâ bu beceri için kısa bir ders ve test hazırlasın. Bir kez hazırlanır, herkes kullanır. Günde en fazla 3 tane hazırlayabilirsin.', 'Let AI prepare a short lesson and test for this skill. It is prepared once and shared with everyone. You can prepare up to 3 a day.')}</p>{prepareButton}{testError && <p role="alert" className="mt-3 text-base font-semibold text-danger">{testError}</p>}</div>}
        <div className="mt-9"><h3 className="text-xl font-semibold text-ink">{L('Başka kaynak ara', 'Look for more')}</h3><p className="mt-1 max-w-[62ch] text-base leading-7 text-muted">{L('Bu düğmeler sitede aramayı senin için yapar. Sonuçları biz seçmiyoruz.', 'These buttons run the search for you. We do not choose the results.')}</p>
          <div className="mt-4 flex flex-wrap gap-2.5">{searches.map((item) => <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer" className={outline}><Search size={17} aria-hidden="true" />{item.provider}{item.provider === 'YouTube' && ` (${item.language === 'tr' ? L('Türkçe', 'Turkish') : L('İngilizce', 'English')})`}<span className="sr-only">{L(', yeni sekmede açılır', ', opens in a new tab')}</span></a>)}</div></div>
      </Step>

      <Step number={2} title={L('Uygula', 'Practise')} lead={L('Öğrendiğini küçük bir işle dene. Bitirdiğin çalışmayı CV’ne ve mülakata taşıyabilirsin.', 'Try what you learned on a small job. You can use the result in your CV and interviews.')} done={planTasks.length > 0 && planTasks.every((task) => task.completed)}>
        <p className="mt-5 max-w-[60ch] rounded-md bg-wash p-5 text-lg leading-8 text-ink">{exercise}</p>
        {planTasks.length > 0 && <button type="button" onClick={onOpenPlan} className="mt-4 inline-flex min-h-11 items-center gap-2 text-left text-base font-semibold text-link underline underline-offset-4 hover:text-ink">{planTasks.every((task) => task.completed) ? L('Planındaki görevini bitirdin', 'You finished the task in your plan') : L(`Planında ${planTasks[0].week}. haftada görevin var`, `You have a task for this in week ${planTasks[0].week} of your plan`)}<ArrowRight size={18} aria-hidden="true" /></button>}
      </Step>

      <Step number={3} title={L('Kendini dene', 'Test yourself')} lead={bank ? L('Dersi okuduktan sonra kısa testleri çöz. İstediğin kadar tekrar edebilirsin.', 'Take the short tests after reading the lesson. You can repeat them as often as you like.') : canPrepare ? L('Bu becerinin testi henüz yok. 1. adımdaki düğmeyle ders ve testi birlikte hazırlatabilirsin.', 'There is no test for this skill yet. You can have the lesson and test prepared with the button in step 1.') : L('Bu becerinin testi yok. Yaptığın çalışmayı birine gösterip görüş almak da iyi bir denemedir.', 'There is no test for this skill. Showing your work to someone and asking for feedback is also a good check.')} done={Boolean(tested)}>
        {bank && lesson && <ul className="mt-5 divide-y divide-line-strong border-y border-line-strong">
          {lesson.sections?.map((section) => <li key={section.id}><button type="button" onClick={() => setQuiz({ type: 'tutorial', sectionId: section.id })} className="flex min-h-14 w-full items-center gap-4 px-1 py-3 text-left hover:bg-wash"><span className="min-w-0 flex-1 text-lg font-semibold text-ink">{section.title?.[lang] ?? section.id}<span className="block text-base font-normal text-muted">{L('5 soru', '5 questions')}</span></span>{passedIn.has(section.id) ? <span className="inline-flex shrink-0 items-center gap-1.5 text-base font-semibold text-ok"><Check size={19} aria-hidden="true" />{L('Geçtin', 'Passed')}</span> : <span className="inline-flex shrink-0 items-center gap-1.5 text-base font-semibold text-link">{L('Çöz', 'Solve')}<ArrowRight size={18} aria-hidden="true" /></span>}</button></li>)}
          {gate && <li><button type="button" disabled={verified} onClick={() => setQuiz({ type: 'skill_gate' })} className="flex min-h-14 w-full items-center gap-4 px-1 py-3 text-left hover:bg-wash disabled:hover:bg-transparent"><span className="min-w-0 flex-1 text-lg font-semibold text-ink">{L('Beceri testi', 'Skill test')}<span className="block text-base font-normal text-muted">{L('8 soru. Geçersen beceri doğrulanmış olarak eklenir.', '8 questions. If you pass, the skill is added as verified.')}</span></span>{verified ? <span className="inline-flex shrink-0 items-center gap-1.5 text-base font-semibold text-ok"><Check size={19} aria-hidden="true" />{L('Geçtin', 'Passed')}</span> : <span className="inline-flex shrink-0 items-center gap-1.5 text-base font-semibold text-link">{L('Çöz', 'Solve')}<ArrowRight size={18} aria-hidden="true" /></span>}</button></li>}
        </ul>}
      </Step>

      <Step number={4} last title={selected ? L('Becerilerinde', 'In your skills') : L('Becerilerine ekle', 'Add it to your skills')} lead={selected ? L('İlan eşleşmelerin ve planın bu beceriyi biliyor.', 'Your job matches and plan know about this skill.') : gate && !verified ? L('Bu beceri, 8 soruluk testi geçince eklenir.', 'This skill is added when you pass the 8-question test.') : L('Hazır hissettiğinde ekle. İlan eşleşmelerin ve planın hemen güncellenir.', 'Add it when you feel ready. Your job matches and plan update right away.')} done={selected}>
        {!selected && <div className="mt-5 flex flex-wrap items-end gap-3">
          {!guide.skillId && <label className="text-base font-semibold text-ink">{L('Hangi alana ait?', 'Which area is it in?')}<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="mt-2 block min-h-12 rounded-md border border-line-strong bg-surface px-3 text-base font-normal text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink"><option value="">{i18n.t('Alan seç')}</option>{map.categories.map((category) => <option key={category.id} value={category.id}>{catalogName(category)}</option>)}</select></label>}
          <button type="button" disabled={saving || (!guide.skillId && !categoryId)} onClick={add} className={primary}>{gate && !verified ? <>{L('Testi çöz ve ekle', 'Take the test and add')}<ArrowRight size={18} aria-hidden="true" /></> : <><Plus size={19} aria-hidden="true" />{saving ? L('Ekleniyor...', 'Adding...') : L('Becerilerime ekle', 'Add to my skills')}</>}</button>
        </div>}
        {saveError && <p role="alert" className="mt-3 text-base font-semibold text-danger">{saveError}</p>}
        {added && <p role="status" className="mt-4 text-lg font-semibold text-ok">{L(`${title} becerilerine eklendi.`, `${title} was added to your skills.`)}</p>}
        {next && <div className="mt-8 rounded-lg bg-ink p-6 text-white"><p className="text-base text-white/80">{L('Sıradaki becerin', 'Your next skill')}</p><button type="button" onClick={() => onOpenSkill(next)} className="group mt-1 flex w-full items-center justify-between gap-4 text-left focus-visible:outline-white"><span className="font-display text-2xl font-semibold underline-offset-4 group-hover:underline sm:text-3xl">{catalogName(next)}</span><ArrowRight size={26} className="shrink-0" aria-hidden="true" /></button></div>}
      </Step>
    </ol>

    <aside className="space-y-10 lg:sticky lg:top-8">
      {learn.length > 0 && <nav aria-labelledby="path-title"><h2 id="path-title" className="font-display text-xl font-semibold text-ink">{L('Öğrenme sıran', 'Your learning order')}</h2>
        <ul className="mt-2 divide-y divide-line border-y border-line">{learn.slice(0, 8).map((item) => { const here = sameSkill(item, wanted); return <li key={item.key}><button type="button" aria-current={here ? 'page' : undefined} onClick={() => onOpenSkill(item)} className={`flex min-h-12 w-full items-center gap-3 py-2 text-left text-base [overflow-wrap:anywhere] ${here ? 'font-semibold text-ink' : 'text-link underline-offset-4 hover:text-ink hover:underline'}`}><span className={`size-2.5 shrink-0 ${here ? 'bg-accent' : 'border border-line-strong'}`} aria-hidden="true" />{catalogName(item)}</button></li>; })}</ul></nav>}
      {jobs.length > 0 && <section aria-labelledby="skill-jobs"><h2 id="skill-jobs" className="font-display text-xl font-semibold text-ink">{L('Bunu isteyen ilanlar', 'Listings that ask for it')}</h2>
        <ul className="mt-2 divide-y divide-line border-y border-line">{jobs.slice(0, 4).map((job) => <li key={job.id}><button type="button" onClick={() => onPrepare(job.id)} className="group flex min-h-14 w-full items-center gap-3 py-2.5 text-left"><span className="min-w-0 flex-1"><span className="block text-base font-semibold text-ink underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">{job.title}</span><span className="block text-base text-muted">{job.companyName}</span></span><ArrowRight size={18} className="shrink-0 text-muted" aria-hidden="true" /></button></li>)}</ul></section>}
    </aside>
    </div>

    {quiz && bank && <SkillQuizModal skill={quiz.type === 'skill_gate' ? { id: guide.skillId, name: guide.name, nameEn: guide.nameEn } : undefined} bankId={bank.id} sectionId={quiz.sectionId} type={quiz.type} runAuthenticated={runAuthenticated} onClose={() => setQuiz(null)} onPassed={passed} />}
  </main>;
}
