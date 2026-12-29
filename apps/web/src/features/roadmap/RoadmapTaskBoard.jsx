import { resourceTitle } from '../../shared/i18n/catalogName.js';
import i18n from '../../i18n.js';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Check, ChevronDown, Clock, Plus, Trash2 } from 'lucide-react';
import { roadmapTaskApi } from './roadmapApi.js';
import { isOverdue, weekList } from './roadmapProgress.js';
import { skillsApi } from '../skills/skillsApi.js';
import { SkillQuizModal } from '../skills/SkillQuizModal.jsx';
import { useConfirm } from '../../shared/ui/ConfirmDialog.jsx';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);
const types = { arastirma: 'Araştırma', pratik: 'Pratik', proje: 'Proje' };
const selectClass = 'mt-2 block min-h-12 rounded-md border border-line-strong bg-surface px-3 text-base font-normal text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink';
const primary = 'inline-flex min-h-12 items-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:opacity-50';
const outline = 'inline-flex min-h-12 items-center gap-2 rounded-md border border-line-strong bg-surface px-5 text-base font-semibold text-ink hover:bg-wash disabled:opacity-50';

function shortDate(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'tr-TR', { day: 'numeric', month: 'long' });
}

function TaskCard({ task, open, working, onToggle, onRemove, onOpenSkill }) {
  const { detail } = task;
  const hasHelp = Boolean(detail?.why || detail?.expectedOutput || detail?.steps?.length || detail?.resources?.length);
  const overdue = isOverdue(task);
  return <li className={`rounded-lg border p-5 sm:p-6 ${task.completed ? 'border-line bg-transparent' : 'border-line-strong bg-surface'}`}>
    <div className="flex items-start gap-4">
      <button type="button" disabled={working} onClick={() => onToggle(task)} aria-pressed={task.completed} aria-label={task.completed ? L(`${task.title}: bitmedi olarak işaretle`, `Mark as not done: ${task.title}`) : L(`${task.title}: bitirdim`, `Mark as done: ${task.title}`)} className={`flex size-11 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${task.completed ? 'border-ok bg-ok text-white' : 'border-line-strong bg-surface text-line-strong hover:border-ok hover:text-ok'}`}><Check size={24} strokeWidth={3} aria-hidden="true" /></button>
      <h3 className={`min-w-0 flex-1 pt-1.5 text-xl font-semibold leading-snug [overflow-wrap:anywhere] ${task.completed ? 'text-muted line-through' : 'text-ink'}`}>{task.title}</h3>
      <button type="button" disabled={working} onClick={() => onRemove(task)} aria-label={L(`${task.title} görevini sil`, `Delete task: ${task.title}`)} title={L('Görevi sil', 'Delete task')} className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-soft hover:bg-danger-bg hover:text-danger"><Trash2 size={19} aria-hidden="true" /></button>
    </div>
    <div className="mt-2 sm:ml-[60px]">
        {!task.completed && <p className="max-w-[68ch] text-base leading-7 text-muted">{task.description}</p>}
        <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-base text-ink">
          <span className="inline-flex items-center gap-2"><Clock size={17} className="text-muted" aria-hidden="true" />{L(`${task.estimatedHours} saat`, `${task.estimatedHours} hours`)}</span>
          {task.dueDate && <span className={`inline-flex items-center gap-2 ${overdue ? 'font-semibold text-accent-ink' : ''}`}><CalendarDays size={17} className={overdue ? '' : 'text-muted'} aria-hidden="true" />{shortDate(task.dueDate)}{overdue && ` · ${L('tarihi geçti', 'date passed')}`}</span>}
          <span className="text-muted">{i18n.t(types[task.type] ?? task.type)} · {i18n.t(task.skillName)}</span>
        </p>
        {!task.completed && <button type="button" onClick={() => onOpenSkill(task)} className={`${outline} mt-4`}><BookOpen size={18} aria-hidden="true" />{L('Kaynakları ve testi aç', 'Open resources and test')}</button>}
        {hasHelp && !task.completed && <details open={open} className="group mt-4 max-w-[70ch]">
          <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 text-base font-semibold text-link hover:text-ink [&::-webkit-details-marker]:hidden"><ChevronDown size={19} className="transition-transform group-open:rotate-180" aria-hidden="true" />{L('Nasıl yapacağım?', 'How do I do it?')}</summary>
          <div className="mt-2 space-y-4 text-base leading-7 text-ink">
            {detail.steps?.length > 0 && <ol className="space-y-2.5">{detail.steps.map((step, index) => <li key={index} className="flex gap-3"><span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-wash text-sm font-semibold" aria-hidden="true">{index + 1}</span><span className="min-w-0 pt-px">{step}</span></li>)}</ol>}
            {detail.expectedOutput && <p><strong>{L('Bitince elinde ne olacak:', 'What you will have at the end:')}</strong> {detail.expectedOutput}</p>}
            {detail.why && <p className="text-muted"><strong className="text-ink">{L('Neden önemli:', 'Why it matters:')}</strong> {detail.why}</p>}
            {detail.resources?.length > 0 && <p className="flex flex-wrap gap-x-5 gap-y-1"><strong className="w-full">{L('Yardımcı kaynaklar', 'Helpful resources')}</strong>{detail.resources.map((resource) => <a key={resource.url} href={resource.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-4">{resourceTitle(resource)}</a>)}</p>}
          </div>
        </details>}
    </div>
  </li>;
}

export function RoadmapTaskBoard({ roleId, runAuthenticated, tasks, setTasks, loading, loadError, week, currentWeek, onWeekChange, missingCount, onOpenSkill }) {
  useTranslation();
  const [confirm, confirmDialog] = useConfirm();
  const [working, setWorking] = useState(false);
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

  async function update(action, onSuccess) {
    setWorking(true);
    setError('');
    try {
      const result = await runAuthenticated(action);
      onSuccess(result);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setWorking(false);
    }
  }

  async function createPlan() {
    if (tasks.length > 0 && !(await confirm(i18n.t('Mevcut planın arşivlenip yapay zekâ ile yeni bir plan oluşturulsun mu?'), { confirmLabel: i18n.t('Evet, yeniden oluştur'), danger: false }))) {
      return;
    }
    update((token) => roadmapTaskApi.createPlan(token, roleId, { weeks, weeklyHours }), startPlan);
  }

  async function useReadyPlan() {
    if (tasks.length > 0 && !(await confirm(i18n.t('Mevcut planın arşivlenip hazır planla değiştirilsin mi?'), { confirmLabel: i18n.t('Evet, hazır planı kullan'), danger: false }))) {
      return;
    }
    update((token) => roadmapTaskApi.createReadyPlan(token, roleId), startPlan);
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

  const settings = <div className="flex flex-wrap gap-5">
    <label className="text-base font-semibold text-ink">{L('Kaç haftada bitsin?', 'How many weeks?')}<select value={weeks} onChange={(event) => setWeeks(Number(event.target.value))} className={selectClass}>{[2, 3, 4, 5, 6, 7, 8].filter((value) => value * 2 >= Math.min(missingCount, 16)).map((value) => <option key={value} value={value}>{value} {i18n.t('hafta')}</option>)}</select></label>
    <label className="text-base font-semibold text-ink">{L('Haftada kaç saat ayırırsın?', 'How many hours a week?')}<select value={weeklyHours} onChange={(event) => setWeeklyHours(Number(event.target.value))} className={selectClass}>{[2, 4, 6, 8, 10, 12, 16, 20].map((value) => <option key={value} value={value}>{value} {i18n.t('saat')}</option>)}</select></label>
  </div>;

  return <section id="gorevler" aria-labelledby="tasks-title" className="mt-12 scroll-mt-6">
    {(error || loadError) && <p role="alert" className="mb-5 rounded-md bg-danger-bg p-4 text-base text-danger">{error || loadError}</p>}
    {loading ? <p className="py-8 text-lg text-muted">{i18n.t('Görevler yükleniyor...')}</p> : tasks.length === 0 ? <>
      <h2 id="tasks-title" className="font-display text-3xl font-semibold text-ink">{missingCount ? L('Planını nasıl oluşturalım?', 'How should we build your plan?') : L('Bu rolün tüm becerileri sende var.', 'You have every skill for this role.')}</h2>
      {missingCount > 0 && <div className={`mt-6 grid items-start gap-6 ${offer?.available ? 'lg:grid-cols-2' : 'max-w-2xl'}`}>
        {offer?.available && <div className="rounded-lg border-2 border-ink bg-surface p-6">
          <h3 className="text-xl font-semibold text-ink">{L('Hazır planla hemen başla', 'Start now with a ready plan')}</h3>
          <p className="mt-2 text-base font-semibold text-ink">{L(`${offer.taskCount} görev, ${offer.weeks} hafta, toplam ${offer.totalHours} saat`, `${offer.taskCount} tasks, ${offer.weeks} weeks, ${offer.totalHours} hours in total`)}</p>
          <p className="mt-2 text-base leading-7 text-muted">{L('Bu meslek için önceden hazırlanmış genel bir plan. Yalnızca eksik becerilerin için görev içerir, beklemeden açılır.', 'A general plan prepared for this job. It only covers skills you are missing and opens straight away.')}</p>
          <button type="button" disabled={working} onClick={useReadyPlan} className={`${primary} mt-5`}>{working ? i18n.t('Plan hazırlanıyor...') : L('Hazır planla başla', 'Start with the ready plan')}<ArrowRight size={18} aria-hidden="true" /></button>
        </div>}
        <div className="rounded-lg border border-line-strong bg-surface p-6">
          <h3 className="text-xl font-semibold text-ink">{L('Bana özel plan hazırlansın', 'Make a plan just for me')}</h3>
          <p className="mt-2 text-base leading-7 text-muted">{L('Yapay zekâ (Gemini), eksik becerilerine ve zamanına göre görev önerir. Hazırlanması biraz sürebilir.', 'AI (Gemini) suggests tasks based on your missing skills and your time. It can take a moment.')}</p>
          <div className="mt-5">{settings}</div>
          <button type="button" disabled={working} onClick={createPlan} className={`${offer?.available ? outline : primary} mt-5`}><Plus size={18} aria-hidden="true" />{working ? i18n.t('Plan hazırlanıyor...') : L('Planımı hazırla', 'Prepare my plan')}</button>
        </div>
      </div>}
    </> : <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h2 id="tasks-title" className="font-display text-3xl font-semibold text-ink">{L(`${week}. haftanın görevleri`, `Week ${week} tasks`)}</h2>
          <p className="mt-1 text-lg text-muted" aria-live="polite">{openCount === 0 ? L('Bu haftanın hepsi tamam.', 'Everything this week is done.') : L(`${openCount} görev kaldı. Bitirdiğinde soldaki kutuya dokun.`, `${openCount} left. Tap the box on the left when you finish one.`)}</p></div>
        <div className="flex gap-2">
          <button type="button" disabled={position <= 0} onClick={() => onWeekChange(availableWeeks[position - 1])} className={`${outline} disabled:opacity-40`}><ArrowLeft size={18} aria-hidden="true" />{L('Önceki', 'Previous')}</button>
          <button type="button" disabled={position === availableWeeks.length - 1} onClick={() => onWeekChange(availableWeeks[position + 1])} className={`${outline} disabled:opacity-40`}>{L('Sonraki', 'Next')}<ArrowRight size={18} aria-hidden="true" /></button>
        </div>
      </div>
      {overdueCount > 0 && <p role="status" className="mt-5 border-l-4 border-accent bg-wash px-4 py-3 text-base leading-7 text-ink">{L(`${overdueCount} görevin tarihi geçti. Sorun değil, kaldığın yerden devam edebilirsin. Tarihleri yenilemek istersen aşağıdaki “Planımı değiştir” bölümünü aç.`, `${overdueCount} ${overdueCount > 1 ? 'tasks are' : 'task is'} past the date. That is fine, carry on from here. To get new dates, open “Change my plan” below.`)}</p>}
      <ul className="mt-6 space-y-4">{weekTasks.map((task) => <TaskCard key={task.id} task={task} open={task.id === firstOpenId && week === currentWeek} working={working} onToggle={toggle} onRemove={remove} onOpenSkill={onOpenSkill} />)}</ul>
      {openCount === 0 && currentWeek !== null && currentWeek !== week && <button type="button" onClick={() => onWeekChange(null)} className={`${primary} mt-6`}>{L(`${currentWeek}. haftaya geç`, `Go to week ${currentWeek}`)}<ArrowRight size={18} aria-hidden="true" /></button>}
      {quiz && <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line-strong p-5"><div><h3 className="text-lg font-semibold text-ink">{L('Haftanın kısa testi', 'Short test for this week')}</h3><p className="mt-0.5 text-base text-muted">{passedWeek(week) ? L('Bu testi geçtin.', 'You passed this test.') : openCount > 0 ? L('Haftanın görevlerini bitirince açılır.', 'Opens when you finish this week’s tasks.') : L('Öğrendiklerini birkaç soruyla dene.', 'Check what you learned with a few questions.')}</p></div>{passedWeek(week) ? <span className="inline-flex items-center gap-2 text-base font-semibold text-ok"><Check size={19} aria-hidden="true" />{L('Geçtin', 'Passed')}</span> : <button type="button" disabled={openCount > 0} onClick={() => setWeeklyQuiz({ bank: quiz, week })} className={outline}>{L('Testi çöz', 'Take the test')}</button>}</div>}
      <details className="group mt-8 border-y border-line-strong py-2">
        <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-base font-semibold text-ink [&::-webkit-details-marker]:hidden"><ChevronDown size={19} className="transition-transform group-open:rotate-180" aria-hidden="true" />{L('Planımı değiştir', 'Change my plan')}</summary>
        <div className="pb-5 pt-3"><p className="max-w-[64ch] text-base leading-7 text-muted">{L('Yeni bir plan oluşturursan şimdiki planın arşivlenir ve tarihler bugünden başlar.', 'If you create a new plan, the current one is archived and dates start from today.')}</p>
          <div className="mt-4">{settings}</div>
          <div className="mt-5 flex flex-wrap gap-3"><button type="button" disabled={working || missingCount === 0} onClick={createPlan} className={outline}>{working ? i18n.t('Plan hazırlanıyor...') : L('Yapay zekâ ile yeni plan', 'New plan with AI')}</button>{offer?.available && <button type="button" disabled={working} onClick={useReadyPlan} className={outline}>{L('Hazır plana geç', 'Switch to the ready plan')}</button>}</div></div>
      </details>
      <p className="mt-4 text-sm leading-6 text-muted">{L('İlerleme, bitti olarak işaretlediğin görevleri sayar; beceri kazandığını veya işe alınacağını göstermez.', 'Progress counts the tasks you marked as done; it does not certify a skill or predict hiring.')}</p>
    </>}
    {confirmDialog}
    {weeklyQuiz && <SkillQuizModal bankId={weeklyQuiz.bank.id} type="weekly" roleId={roleId} week={weeklyQuiz.week} runAuthenticated={runAuthenticated} onClose={() => setWeeklyQuiz(null)} onPassed={async () => { const attempts = await runAuthenticated((token) => skillsApi.quizAttempts(token)); setWeeklyPasses(attempts.filter((item) => item.sinav_turu === 'weekly' && item.gecti_mi && item.meslek_id === roleId)); }} />}
  </section>;
}
