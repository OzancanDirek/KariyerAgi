import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Go, Ic } from '../../design/icons.jsx';
import { Back } from '../../design/ui.jsx';
import { catalogName, providerName, resourceTitle } from '../../shared/i18n/catalogName.js';
import { learningResourceApi } from '../resources/learningResourceApi.js';
import { customCareerApi } from '../resources/customCareerApi.js';
import { roadmapTaskApi } from '../roadmap/roadmapApi.js';
import { skillsApi } from '../skills/skillsApi.js';
import { SkillQuizModal } from '../skills/SkillQuizModal.jsx';
import { inLanguage, sameSkill, skillsToLearn } from './learningModel.js';
import { useLearningPath } from './useLearningPath.js';

const types = { dokumantasyon: 'Dokümantasyon', kurs: 'Kurs', makale: 'Makale', video: 'Video', uygulama: 'Uygulama' };
const levels = { baslangic: 'Başlangıç', orta: 'Orta', ileri: 'İleri' };

/* Yolun bir durağı: solda numara ve çizgi, sağda içerik. */
const Step = ({ number, title, lead, done, children }) => <li className={done ? 'd' : ''}><span className="dot" aria-hidden="true">{done ? <Ic n="ok" /> : number}</span><section className="card stack"><h2>{title}</h2>{lead && <p className="sub sm">{lead}</p>}{children}</section></li>;

const ExternalLink = ({ href, children, note }) => <li className="srow"><a href={href} target="_blank" rel="noopener noreferrer"><b className="brk">{children}</b>{note && <span className="sm dim">{note}</span>}</a><Ic n="link" s={18} /></li>;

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

  if (error || path.error) return <main><p role="alert" className="msg bad">{error || path.error}</p><button type="button" onClick={onOpenSkills} className="btn g sec1">{L('Becerilerime dön', 'Back to my skills')}</button></main>;
  if (!guide || !roadmap) return <main><PathoraLoader message={i18n.t('Beceri sayfası açılıyor…')} /></main>;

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

  const testRow = (key, label, count, passed, disabled, start) => <li key={key} className="srow"><button type="button" disabled={disabled} onClick={start}><b className="brk">{label}</b><span className="sm dim">{count}</span></button>{passed ? <span className="tag ok"><Ic n="ok" s={14} />{L('Geçtin', 'Passed')}</span> : <Ic n="next" s={18} />}</li>;

  return <main className="in">
    <Back onClick={onOpenSkills}>{L('Becerilerim', 'My skills')}</Back>
    <div className="ph"><h1 className="brk">{title}</h1>{facts && <p className="sub">{facts}</p>}{selected && <p className="tag ok self"><Ic n="ok" s={14} />{verified ? L('Becerilerinde kayıtlı ve testle doğrulandı', 'In your skills and verified by a test') : L('Becerilerinde kayıtlı', 'In your skills')}</p>}</div>

    <div className="side3">
      <ol className="path4">
        <Step number={1} title={L('Öğren', 'Learn')} lead={L('Önce bu üç konuyu çalış. Konuya dokununca o konunun videoları YouTube’da aranır.', 'Study these three topics first. Tap a topic to search for videos about it on YouTube.')}>
          <ul className="list">{guide.topics.map((topic) => <ExternalLink key={topic.tr} href={lang === 'en' ? topic.videoUrlEn : topic.videoUrlTr}>{topic[lang]}</ExternalLink>)}</ul>
          {guide.resources.length > 0 && <><h3>{L('Seçtiğimiz kaynaklar', 'Resources we picked')}</h3>
            <ul className="list">{guide.resources.map((item) => <ExternalLink key={item.id} href={item.url} note={[providerName(item), i18n.t(types[item.type] ?? item.type), i18n.t(levels[item.level] ?? item.level), item.language === 'tr' ? L('Türkçe', 'Turkish') : L('İngilizce', 'English'), item.paid ? i18n.t('Ücretli') : i18n.t('Ücretsiz')].join(', ')}>{resourceTitle(item)}</ExternalLink>)}</ul></>}
          {lesson?.sections?.length > 0 && <><h3>{L('Pathora’nın kısa dersi', 'Pathora’s short lesson')}</h3>
            {bank.practice && <p className="sm dim">{L('Yapay zekâ hazırladı, yönetici onayı bekliyor.', 'Prepared by AI, waiting for admin approval.')}</p>}
            <div className="list">{lesson.sections.map((section, index) => <details key={section.id} open={index === 0}><summary><Ic n="next" s={18} /><span className="brk">{section.title?.[lang] ?? section.id}</span></summary>
              <div className="stack how">{section.lesson?.map((item, part) => <div key={part} className="stack"><p>{item.text?.[lang]}</p>{item.code && <pre>{item.code}</pre>}</div>)}</div></details>)}</div></>}
          {!bank && canPrepare && path.ready && <><h3>{L('Burada okumak ister misin?', 'Would you like to read it here?')}</h3><p className="sub sm">{L('Yapay zekâ bu beceri için kısa bir ders ve test hazırlasın. Bir kez hazırlanır, herkes kullanır. Günde en fazla 3 tane hazırlayabilirsin.', 'Let AI prepare a short lesson and test for this skill. It is prepared once and shared with everyone. You can prepare up to 3 a day.')}</p>
            {preparing ? <PathoraLoader variant="inline" message={i18n.t('Testin hazırlanıyor…')} hint={L('Yapay zekâ ders ve testi hazırlıyor, bir dakikayı bulabilir.', 'AI is preparing the lesson and test, it can take up to a minute.')} /> : <button type="button" onClick={prepare} className="btn g sm self">{L('Kısa ders ve test hazırla', 'Prepare a short lesson and test')}</button>}
            {testError && <p role="alert" className="msg bad">{testError}</p>}</>}
          <h3>{L('Başka kaynak ara', 'Look for more')}</h3><p className="sub sm">{L('Bu düğmeler sitede aramayı senin için yapar. Sonuçları biz seçmiyoruz.', 'These buttons run the search for you. We do not choose the results.')}</p>
          <div className="row wrap chips">{searches.map((item) => <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer" className="chip">{item.provider}{item.provider === 'YouTube' && ` (${item.language === 'tr' ? L('Türkçe', 'Turkish') : L('İngilizce', 'English')})`}<Ic n="link" s={16} /><span className="sr">{L(', yeni sekmede açılır', ', opens in a new tab')}</span></a>)}</div>
        </Step>

        <Step number={2} title={L('Uygula', 'Practise')} lead={L('Öğrendiğini küçük bir işle dene. Bitirdiğin çalışmayı CV’ne ve mülakata taşıyabilirsin.', 'Try what you learned on a small job. You can use the result in your CV and interviews.')} done={planTasks.length > 0 && planTasks.every((task) => task.completed)}>
          <p>{exercise}</p>
          {planTasks.length > 0 && <button type="button" onClick={onOpenPlan} className="lk sm self">{planTasks.every((task) => task.completed) ? L('Planındaki görevini bitirdin', 'You finished the task in your plan') : L(`Planında ${planTasks[0].week}. haftada görevin var`, `You have a task for this in week ${planTasks[0].week} of your plan`)} <Go /></button>}
        </Step>

        <Step number={3} title={L('Kendini dene', 'Test yourself')} lead={bank ? L('Dersi okuduktan sonra kısa testleri çöz. İstediğin kadar tekrar edebilirsin.', 'Take the short tests after reading the lesson. You can repeat them as often as you like.') : canPrepare ? L('Bu becerinin testi henüz yok. 1. adımdaki düğmeyle ders ve testi birlikte hazırlatabilirsin.', 'There is no test for this skill yet. You can have the lesson and test prepared with the button in step 1.') : L('Bu becerinin testi yok. Yaptığın çalışmayı birine gösterip görüş almak da iyi bir denemedir.', 'There is no test for this skill. Showing your work to someone and asking for feedback is also a good check.')} done={Boolean(tested)}>
          {bank && lesson && <ul className="list">
            {lesson.sections?.map((section) => testRow(section.id, section.title?.[lang] ?? section.id, L('5 soru', '5 questions'), passedIn.has(section.id), false, () => setQuiz({ type: 'tutorial', sectionId: section.id })))}
            {gate && testRow('gate', L('Beceri testi', 'Skill test'), L('8 soru. Geçersen beceri doğrulanmış olarak eklenir.', '8 questions. If you pass, the skill is added as verified.'), verified, verified, () => setQuiz({ type: 'skill_gate' }))}
          </ul>}
        </Step>

        <Step number={4} title={selected ? L('Becerilerinde', 'In your skills') : L('Becerilerine ekle', 'Add it to your skills')} lead={selected ? L('İlan eşleşmelerin ve planın bu beceriyi biliyor.', 'Your job matches and plan know about this skill.') : gate && !verified ? L('Bu beceri, 8 soruluk testi geçince eklenir.', 'This skill is added when you pass the 8-question test.') : L('Hazır hissettiğinde ekle. İlan eşleşmelerin ve planın hemen güncellenir.', 'Add it when you feel ready. Your job matches and plan update right away.')} done={selected}>
          {!selected && <>
            {!guide.skillId && <label className="f">{L('Hangi alana ait?', 'Which area is it in?')}<select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}><option value="">{i18n.t('Alan seç')}</option>{map.categories.map((category) => <option key={category.id} value={category.id}>{catalogName(category)}</option>)}</select></label>}
            <button type="button" disabled={saving || (!guide.skillId && !categoryId)} onClick={add} className="btn a self">{gate && !verified ? L('Testi çöz ve ekle', 'Take the test and add') : saving ? L('Ekleniyor...', 'Adding...') : L('Becerilerime ekle', 'Add to my skills')} <Go /></button></>}
          {saveError && <p role="alert" className="msg bad">{saveError}</p>}
          {added && <p role="status" className="msg ok">{L(`${title} becerilerine eklendi.`, `${title} was added to your skills.`)}</p>}
        </Step>
      </ol>

      <aside className="stack g18">
        {next && <section className="card on stack"><p className="sub">{L('Sıradaki becerin', 'Your next skill')}</p><h2 className="brk">{catalogName(next)}</h2><button type="button" onClick={() => onOpenSkill(next)} className="btn a sm self">{L('Öğrenmeye başla', 'Start learning')} <Go /></button></section>}
        {learn.length > 0 && <nav aria-labelledby="path-title" className="card"><h2 id="path-title" className="h3">{L('Öğrenme sıran', 'Your learning order')}</h2><ol className="steps sec1">{learn.slice(0, 8).map((item) => <li key={item.key}><button type="button" className="tl brk" aria-current={sameSkill(item, wanted) ? 'page' : undefined} onClick={() => onOpenSkill(item)}>{catalogName(item)}</button></li>)}</ol></nav>}
        {jobs.length > 0 && <section aria-labelledby="skill-jobs" className="card"><h2 id="skill-jobs" className="h3">{L('Bunu isteyen ilanlar', 'Listings that ask for it')}</h2><ul className="list sec1">{jobs.slice(0, 4).map((job) => <li key={job.id} className="srow"><button type="button" onClick={() => onPrepare(job.id)}><b className="brk">{job.title}</b><span className="sm dim brk">{job.companyName}</span></button><Ic n="next" s={18} /></li>)}</ul></section>}
      </aside>
    </div>

    {quiz && bank && <SkillQuizModal skill={quiz.type === 'skill_gate' ? { id: guide.skillId, name: guide.name, nameEn: guide.nameEn } : undefined} bankId={bank.id} sectionId={quiz.sectionId} type={quiz.type} runAuthenticated={runAuthenticated} onClose={() => setQuiz(null)} onPassed={passed} />}
  </main>;
}
