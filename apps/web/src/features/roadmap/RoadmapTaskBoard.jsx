import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import { resourceTitle } from '../../shared/i18n/catalogName.js';
import i18n from '../../i18n.js';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { Go, Ic } from '../../design/icons.jsx';
import { roadmapTaskApi } from './roadmapApi.js';
import { isOverdue, weekList } from './roadmapProgress.js';
import { skillsApi } from '../skills/skillsApi.js';
import { SkillQuizModal } from '../skills/SkillQuizModal.jsx';
import { useConfirm } from '../../shared/ui/ConfirmDialog.jsx';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);
const types = { arastirma: 'Araştırma', pratik: 'Pratik', proje: 'Proje' };

function shortDate(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'tr-TR', { day: 'numeric', month: 'long' });
}

function TaskCard({ task, open, working, onToggle, onRemove, onOpenSkill }) {
  const { detail } = task;
  const hasHelp = Boolean(detail?.why || detail?.expectedOutput || detail?.steps?.length || detail?.resources?.length);
  const overdue = isOverdue(task);
  return <li className={`card task ${task.completed ? 'done' : ''}`}>
    <button type="button" className="tk" disabled={working} onClick={() => onToggle(task)} aria-pressed={task.completed} aria-label={task.completed ? L(`${task.title}: bitmedi olarak işaretle`, `Mark as not done: ${task.title}`) : L(`${task.title}: bitirdim`, `Mark as done: ${task.title}`)}><Ic n="ok" /></button>
    <div className="stack">
      <div className="row sp top"><h3 className="brk">{task.title}</h3><button type="button" className="ico sm" disabled={working} onClick={() => onRemove(task)} aria-label={L(`${task.title} görevini sil`, `Delete task: ${task.title}`)} title={L('Görevi sil', 'Delete task')}><Ic n="bin" s={20} /></button></div>
      {!task.completed && <p className="sub sm">{task.description}</p>}
      <div className="meta"><span><Ic n="time" />{L(`${task.estimatedHours} saat`, `${task.estimatedHours} hours`)}</span>{task.dueDate && <span className={overdue ? 'late' : undefined}><Ic n="date" />{shortDate(task.dueDate)}{overdue && ` · ${L('tarihi geçti', 'date passed')}`}</span>}<span><Ic n="road" />{i18n.t(types[task.type] ?? task.type)} · {i18n.t(task.skillName)}</span></div>
      {hasHelp && !task.completed && <details open={open}><summary><Ic n="next" s={18} />{L('Nasıl yapacağım?', 'How do I do it?')}</summary>
        <div className="stack how">
          {detail.steps?.length > 0 && <ol className="steps">{detail.steps.map((step, index) => <li key={index}><span>{step}</span></li>)}</ol>}
          {detail.expectedOutput && <p className="sm"><b>{L('Bitince elinde ne olacak:', 'What you will have at the end:')}</b> {detail.expectedOutput}</p>}
          {detail.why && <p className="sm"><b>{L('Neden önemli:', 'Why it matters:')}</b> {detail.why}</p>}
          {detail.resources?.length > 0 && <div className="sm"><b>{L('Yardımcı kaynaklar', 'Helpful resources')}</b><ul>{detail.resources.map((resource) => <li key={resource.url}><a href={resource.url} target="_blank" rel="noopener noreferrer" className="lk brk">{resourceTitle(resource)}<Ic n="link" s={16} /></a></li>)}</ul></div>}
        </div></details>}
      {!task.completed && <button type="button" onClick={() => onOpenSkill(task)} className="btn g sm self"><Ic n="book" s={20} />{L('Kaynakları ve testi aç', 'Open resources and test')}</button>}
    </div>
  </li>;
}

export function RoadmapTaskBoard({ roleId, runAuthenticated, tasks, setTasks, loading, loadError, week, currentWeek, onWeekChange, missingCount, onOpenSkill }) {
  useTranslation();
  const [confirm, confirmDialog] = useConfirm();
  const [working, setWorking] = useState(false);
  // Yeni plan kurulurken eski görevlerin yerinde yükleme görünür: '', 'ready' veya 'ai'.
  const [creating, setCreating] = useState('');
  const [error, setError] = useState('');
  const [chosenWeeks, setWeeks] = useState(4);
  // Haftada en çok iki görev olur; bütün eksik beceriler sığsın.
  const weeks = Math.max(chosenWeeks, Math.min(8, Math.ceil(missingCount / 2)));
  const [weeklyHours, setWeeklyHours] = useState(4);
  const [offer, setOffer] = useState(null);
  const [quizBanks, setQuizBanks] = useState([]);
  const [weeklyPasses, setWeeklyPasses] = useState([]);
  const [weeklyQuiz, setWeeklyQuiz] = useState(null);

  useEffect(() => {
    let active = true;
    setOffer(null);
    runAuthenticated((token) => roadmapTaskApi.readyPlan(token, roleId)).then((result) => { if (active) { setOffer(result); } }).catch((failure) => { if (active) { setError(failure.message); } });
    return () => { active = false; };
  }, [roleId, missingCount, runAuthenticated]);

  useEffect(() => {
    let active = true;
    runAuthenticated(async (token) => Promise.all([skillsApi.quizBanks(token), skillsApi.quizAttempts(token)]))
      .then(([banks, attempts]) => { if (active) { setQuizBanks(banks); setWeeklyPasses(attempts.filter((item) => item.sinav_turu === 'weekly' && item.gecti_mi && item.meslek_id === roleId)); } })
      .catch((failure) => { if (active) { setError(failure.message); } });
    return () => { active = false; };
  }, [roleId, runAuthenticated]);

  const availableWeeks = weekList(tasks);
  const weekTasks = tasks.filter((task) => task.week === week);
  const openCount = weekTasks.filter((task) => !task.completed).length;
  const position = availableWeeks.indexOf(week);
  const overdueCount = tasks.filter(isOverdue).length;
  const quizForWeek = (number) => quizBanks.find((bank) => tasks.some((task) => task.week === number && task.skillName?.toLocaleLowerCase('tr-TR') === bank.skillName?.toLocaleLowerCase('tr-TR')));
  const passedWeek = (number) => weeklyPasses.some((item) => item.hafta === number);
  const quiz = week < Math.max(...availableWeeks, 0) ? quizForWeek(week) : null;
  const firstOpenId = weekTasks.find((task) => !task.completed)?.id;

  function startPlan(result) {
    onWeekChange(null);
    setTasks(result);
  }

  async function update(action, onSuccess, plan = '') {
    setWorking(true);
    setCreating(plan);
    setError('');
    try {
      const result = await runAuthenticated(action);
      onSuccess(result);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setWorking(false);
      setCreating('');
    }
  }

  async function createPlan() {
    if (tasks.length > 0 && !(await confirm(i18n.t('Mevcut planın arşivlenip yapay zekâ ile yeni bir plan oluşturulsun mu?'), { confirmLabel: i18n.t('Evet, yeniden oluştur'), danger: false }))) {
      return;
    }
    update((token) => roadmapTaskApi.createPlan(token, roleId, { weeks, weeklyHours }), startPlan, 'ai');
  }

  async function useReadyPlan() {
    if (tasks.length > 0 && !(await confirm(i18n.t('Mevcut planın arşivlenip hazır planla değiştirilsin mi?'), { confirmLabel: i18n.t('Evet, hazır planı kullan'), danger: false }))) {
      return;
    }
    update((token) => roadmapTaskApi.createReadyPlan(token, roleId), startPlan, 'ready');
  }

  function toggle(task) {
    update((token) => roadmapTaskApi.setCompleted(token, roleId, task.id, !task.completed), () => {
      // Görev bitince bakılan hafta değişmesin; kullanıcı sonucu görsün.
      onWeekChange(task.week);
      setTasks((current) => current.map((item) => item.id === task.id ? { ...item, completed: !task.completed } : item));
    });
  }

  async function remove(task) {
    if (!(await confirm(i18n.t('“{{title}}” görevini planından kaldırmak istiyor musun?', { title: task.title })))) { return; }
    update((token) => roadmapTaskApi.delete(token, roleId, task.id), () => {
      setTasks((current) => current.filter((item) => item.id !== task.id));
    });
  }

  const settings = <div className="two">
    <label className="f">{L('Kaç haftada bitsin?', 'How many weeks?')}<select value={weeks} onChange={(event) => setWeeks(Number(event.target.value))}>{[2, 3, 4, 5, 6, 7, 8].filter((value) => value * 2 >= Math.min(missingCount, 16)).map((value) => <option key={value} value={value}>{value} {i18n.t('hafta')}</option>)}</select></label>
    <label className="f">{L('Haftada kaç saat ayırırsın?', 'How many hours a week?')}<select value={weeklyHours} onChange={(event) => setWeeklyHours(Number(event.target.value))}>{[2, 4, 6, 8, 10, 12, 16, 20].map((value) => <option key={value} value={value}>{value} {i18n.t('saat')}</option>)}</select></label>
  </div>;

  return <section id="gorevler" aria-labelledby="tasks-title" className="scroll-mt-24">
    {(error || loadError) && <p role="alert" className="msg bad mb-4">{error || loadError}</p>}
    {loading ? <PathoraLoader message={i18n.t('Görevlerin yükleniyor…')} /> : creating ? <PathoraLoader message={i18n.t('Kariyer yol haritan hazırlanıyor…')} hint={creating === 'ai' ? L('Yapay zekâ planını hazırlıyor, bir dakikayı bulabilir.', 'AI is preparing your plan, it can take up to a minute.') : undefined} /> : tasks.length === 0 ? <>
      <h2 id="tasks-title">{missingCount ? L('Planını nasıl oluşturalım?', 'How should we build your plan?') : L('Bu rolün tüm becerileri sende var.', 'You have every skill for this role.')}</h2>
      {missingCount > 0 && <div className="stack sec1 g18">
        {offer?.available && <div className="card on stack">
          <h3>{L('Hazır planla hemen başla', 'Start now with a ready plan')}</h3>
          <p><b>{L(`${offer.taskCount} görev, ${offer.weeks} hafta, toplam ${offer.totalHours} saat`, `${offer.taskCount} tasks, ${offer.weeks} weeks, ${offer.totalHours} hours in total`)}</b></p>
          <p className="sub sm">{L('Bu meslek için önceden hazırlanmış genel bir plan. Yalnızca eksik becerilerin için görev içerir, beklemeden açılır.', 'A general plan prepared for this job. It only covers skills you are missing and opens straight away.')}</p>
          <button type="button" disabled={working} onClick={useReadyPlan} className="btn a self">{working ? i18n.t('Plan hazırlanıyor...') : L('Hazır planla başla', 'Start with the ready plan')} <Go /></button>
        </div>}
        <div className="card stack">
          <h3>{L('Bana özel plan hazırlansın', 'Make a plan just for me')}</h3>
          <p className="sub sm">{L('Yapay zekâ (Gemini), eksik becerilerine ve zamanına göre görev önerir. Hazırlanması biraz sürebilir.', 'AI (Gemini) suggests tasks based on your missing skills and your time. It can take a moment.')}</p>
          {settings}
          <button type="button" disabled={working} onClick={createPlan} className={`btn self ${offer?.available ? 'g' : 'a'}`}>{working ? i18n.t('Plan hazırlanıyor...') : L('Planımı hazırla', 'Prepare my plan')}</button>
        </div>
      </div>}
    </> : <>
      <div className="row sp">
        <div><h2 id="tasks-title">{L(`${week}. haftanın görevleri`, `Week ${week} tasks`)}</h2><p className="sm sub" aria-live="polite">{openCount === 0 ? L('Bu haftanın hepsi tamam.', 'Everything this week is done.') : L(`${openCount} görev kaldı. Bitirdiğinde soldaki kutuya dokun.`, `${openCount} left. Tap the box on the left when you finish one.`)}</p></div>
        <div className="row tight">
          <button type="button" className="ico" disabled={position <= 0} onClick={() => onWeekChange(availableWeeks[position - 1])} aria-label={L('Önceki hafta', 'Previous week')}><span className="flip"><Ic n="next" s={18} /></span></button>
          <button type="button" className="ico" disabled={position === availableWeeks.length - 1} onClick={() => onWeekChange(availableWeeks[position + 1])} aria-label={L('Sonraki hafta', 'Next week')}><Ic n="next" s={18} /></button>
        </div>
      </div>
      {overdueCount > 0 && <p role="status" className="msg sm sec1">{L(`${overdueCount} görevin tarihi geçti. Sorun değil, kaldığın yerden devam edebilirsin. Tarihleri yenilemek istersen aşağıdaki “Planımı değiştir” bölümünü aç.`, `${overdueCount} ${overdueCount > 1 ? 'tasks are' : 'task is'} past the date. That is fine, carry on from here. To get new dates, open “Change my plan” below.`)}</p>}
      <ul className="stack sec1">{weekTasks.map((task) => <TaskCard key={task.id} task={task} open={task.id === firstOpenId && week === currentWeek} working={working} onToggle={toggle} onRemove={remove} onOpenSkill={onOpenSkill} />)}</ul>
      {openCount === 0 && currentWeek !== null && currentWeek !== week && <button type="button" onClick={() => onWeekChange(null)} className="btn a sec1">{L(`${currentWeek}. haftaya geç`, `Go to week ${currentWeek}`)} <Go /></button>}
      {quiz && <div className="card row sp wrap sec1"><div><h3>{L('Haftanın kısa testi', 'Short test for this week')}</h3><p className="sub sm">{passedWeek(week) ? L('Bu testi geçtin.', 'You passed this test.') : openCount > 0 ? L('Haftanın görevlerini bitirince açılır.', 'Opens when you finish this week’s tasks.') : L('Öğrendiklerini birkaç soruyla dene.', 'Check what you learned with a few questions.')}</p></div>{passedWeek(week) ? <span className="tag ok"><Ic n="ok" s={14} />{L('Geçtin', 'Passed')}</span> : <button type="button" disabled={openCount > 0} onClick={() => setWeeklyQuiz({ bank: quiz, week })} className="btn g sm">{L('Testi çöz', 'Take the test')}</button>}</div>}
      <details className="card replan sec1"><summary><Ic n="next" s={18} />{L('Planımı değiştir', 'Change my plan')}</summary>
        <div className="stack how"><p className="sub sm">{L('Yeni bir plan oluşturursan şimdiki planın arşivlenir ve tarihler bugünden başlar.', 'If you create a new plan, the current one is archived and dates start from today.')}</p>{settings}
          <div className="row wrap"><button type="button" disabled={working || missingCount === 0} onClick={createPlan} className="btn p">{working ? i18n.t('Plan hazırlanıyor...') : L('Yapay zekâ ile yeni plan', 'New plan with AI')}</button>{offer?.available && <button type="button" disabled={working} onClick={useReadyPlan} className="btn g">{L('Hazır plana geç', 'Switch to the ready plan')}</button>}</div></div></details>
      <p className="sm dim sec1">{L('İlerleme, bitti olarak işaretlediğin görevleri sayar; beceri kazandığını veya işe alınacağını göstermez.', 'Progress counts the tasks you marked as done; it does not certify a skill or predict hiring.')}</p>
    </>}
    {confirmDialog}
    {weeklyQuiz && <SkillQuizModal bankId={weeklyQuiz.bank.id} type="weekly" roleId={roleId} week={weeklyQuiz.week} runAuthenticated={runAuthenticated} onClose={() => setWeeklyQuiz(null)} onPassed={async () => { const attempts = await runAuthenticated((token) => skillsApi.quizAttempts(token)); setWeeklyPasses(attempts.filter((item) => item.sinav_turu === 'weekly' && item.gecti_mi && item.meslek_id === roleId)); }} />}
  </section>;
}
