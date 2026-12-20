import i18n from '../../i18n.js';
import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { roadmapTaskApi } from './roadmapApi.js';
import { skillsApi } from '../skills/skillsApi.js';
import { SkillQuizModal } from '../skills/SkillQuizModal.jsx';
import { useConfirm } from '../../shared/ui/ConfirmDialog.jsx';

const types = { arastirma: 'Araştırma', pratik: 'Pratik', proje: 'Proje' };
const priorities = { yuksek: 'Yüksek öncelik', orta: 'Orta öncelik', dusuk: 'Düşük öncelik' };
const priorityTone = { yuksek: 'text-danger', orta: 'text-accent-ink', dusuk: 'text-muted' };
const selectClass = 'mt-1 block min-h-11 rounded-md border border-line-strong bg-surface px-3 text-base font-normal text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink';

export function RoadmapTaskBoard({ roleId, runAuthenticated, missingCount, onTasksChange }) {
  const [confirm, confirmDialog] = useConfirm();
  const { t, i18n: liveI18n } = useTranslation();
  const uiLanguage = liveI18n.language === 'en' ? 'en' : 'tr';
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [week, setWeek] = useState(0);
  const [status, setStatus] = useState('all');
  const [weeks, setWeeks] = useState(4);
  const [weeklyHours, setWeeklyHours] = useState(4);
  const [offer, setOffer] = useState(null);
  const [quizBanks, setQuizBanks] = useState([]);
  const [weeklyPasses, setWeeklyPasses] = useState([]);
  const [weeklyQuiz, setWeeklyQuiz] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    runAuthenticated((token) => roadmapTaskApi.list(token, roleId)).then((result) => {
      if (active) { setTasks(result); }
    }).catch((failure) => {
      if (active) { setError(failure.message); }
    }).finally(() => {
      if (active) { setLoading(false); }
    });
    return () => { active = false; };
  }, [roleId, runAuthenticated, uiLanguage]);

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

  const availableWeeks = useMemo(() => [...new Set(tasks.map((task) => task.week))].sort((a, b) => a - b), [tasks]);
  const filtered = tasks.filter((task) => (week === 0 || task.week === week) && (status === 'all' || (status === 'done') === task.completed));
  const done = tasks.filter((task) => task.completed).length;
  const todayKey = new Date().toLocaleDateString('sv-SE');
  const isOverdue = (task) => !task.completed && task.dueDate && task.dueDate < todayKey;
  const overdueCount = tasks.filter(isOverdue).length;
  const quizForWeek = (number) => quizBanks.find((bank) => tasks.some((task) => task.week === number && task.skillName?.toLocaleLowerCase('tr-TR') === bank.skillName?.toLocaleLowerCase('tr-TR')));
  const passedWeek = (number) => weeklyPasses.some((item) => item.hafta === number);

  useEffect(() => {
    if (!loading) {
      onTasksChange(roleId, { completed: done, total: tasks.length });
    }
  }, [roleId, loading, done, tasks.length, onTasksChange]);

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
    update((token) => roadmapTaskApi.createPlan(token, roleId, { weeks, weeklyHours }), setTasks);
  }

  async function useReadyPlan() {
    if (tasks.length > 0 && !(await confirm(i18n.t('Mevcut planın arşivlenip hazır planla değiştirilsin mi?'), { confirmLabel: i18n.t('Evet, hazır planı kullan'), danger: false }))) {
      return;
    }
    update((token) => roadmapTaskApi.createReadyPlan(token, roleId), setTasks);
  }

  function toggle(task) {
    update((token) => roadmapTaskApi.setCompleted(token, roleId, task.id, !task.completed), () => {
      setTasks((current) => current.map((item) => item.id === task.id ? { ...item, completed: !task.completed } : item));
    });
  }

  async function remove(task) {
    if (!(await confirm(i18n.t('“{{title}}” görevini planından kaldırmak istiyor musun?', { title: task.title })))) { return; }
    update((token) => roadmapTaskApi.delete(token, roleId, task.id), () => {
      setTasks((current) => current.filter((item) => item.id !== task.id));
    });
  }

  const seg = (on) => `min-h-11 px-4 text-sm font-semibold transition-colors ${on ? 'bg-ink text-white' : 'bg-surface text-ink hover:bg-wash'}`;
  return <section className="mt-16 border-t-2 border-ink pt-4">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="font-display text-2xl font-semibold text-ink">{t("Haftalık çalışma planın")}</h2><p className="mt-1 max-w-[62ch] text-base leading-7 text-muted">{t("Gemini, hedef rolün ve eksik becerilerin için somut görevler önerir. Görev bitince beceri otomatik kazanılmış sayılmaz.")}</p></div>{tasks.length > 0 && <p className="text-sm text-muted"><strong className="font-display text-2xl font-semibold text-ink">{done} / {tasks.length}</strong> {i18n.language === 'en' ? 'completed' : 'tamamlandı'}</p>}</div>
    {error && <p role="alert" className="mt-4 rounded-md bg-danger-bg p-3 text-sm text-danger">{error}</p>}
    {overdueCount > 0 && <p role="status" className="mt-4 rounded-md border border-accent/60 bg-wash p-3 text-sm text-ink">{i18n.language === 'en' ? `${overdueCount} task${overdueCount > 1 ? 's are' : ' is'} past the due date. You can keep going, or create a new plan with fresh dates using the plan options below.` : `${overdueCount} görevin tarihi geçti. Devam edebilir ya da aşağıdaki plan seçenekleriyle tarihleri yenilenmiş yeni bir plan oluşturabilirsin.`}</p>}
    <div className="mt-6 flex flex-wrap items-end gap-4 border-y border-line py-4"><label className="text-sm font-semibold text-ink">{t("Plan süresi")}<select value={weeks} onChange={(event) => setWeeks(Number(event.target.value))} className={selectClass}>{[2, 3, 4, 5, 6, 7, 8].map((value) => <option key={value} value={value}>{value} {t('hafta')}</option>)}</select></label><label className="text-sm font-semibold text-ink">{t("Haftalık zaman")}<select value={weeklyHours} onChange={(event) => setWeeklyHours(Number(event.target.value))} className={selectClass}>{[2, 4, 6, 8, 10, 12, 16, 20].map((value) => <option key={value} value={value}>{value} {t('saat')}</option>)}</select></label>{tasks.length > 0 && offer?.available && !tasks.every((task) => task.detail?.source === 'ready') && <button type="button" disabled={working} onClick={useReadyPlan} className="min-h-11 rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-wash disabled:opacity-50">{t("Hazır plana geç")}</button>}{tasks.length > 0 && <button type="button" disabled={working || missingCount === 0} onClick={createPlan} className="ml-auto min-h-11 rounded-md bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-hover disabled:opacity-50">{working ? i18n.t("Plan hazırlanıyor...") : i18n.t("Gemini ile yeniden oluştur")}</button>}</div>
    {loading ? <p className="py-8 text-base text-muted">{t("Görevler yükleniyor...")}</p> : tasks.length === 0 ? <div className="py-10">{offer?.available ? <div className="max-w-[68ch] border border-line-strong p-5"><p className="font-display text-xl font-semibold text-ink">{t("Bu rol için hazır plan var")}</p><p className="mt-1 text-base text-ink">{offer.taskCount} {t('görev')} · {offer.weeks} {t('hafta')} · {offer.totalHours} {t('saat')}</p><p className="mt-2 text-sm leading-6 text-muted">{t("Hazır plan bu role göre önceden hazırlanmış genel bir yol haritasıdır; sana özel değildir. Yalnızca henüz sahip olmadığın becerilerin görevlerini içerir.")}</p><div className="mt-4 flex flex-wrap gap-3"><button type="button" disabled={working} onClick={useReadyPlan} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:opacity-50">{working ? i18n.t("Plan hazırlanıyor...") : i18n.t("Hazır planı kullan")}</button><button type="button" disabled={working} onClick={createPlan} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong bg-surface px-5 text-base font-semibold text-ink hover:bg-wash disabled:opacity-50"><Plus size={17} aria-hidden="true" /> {i18n.t("Bana özel plan oluştur (yapay zekâ)")}</button></div></div> : <><p className="text-base font-semibold text-ink">{missingCount ? i18n.t("Henüz yapay zekâ planı oluşturmadın.") : i18n.t("Bu rolün tanımlı becerilerini kaydetmişsin.")}</p>{missingCount > 0 && <button type="button" disabled={working} onClick={createPlan} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:opacity-50"><Plus size={17} aria-hidden="true" /> {i18n.t("Gemini ile plan oluştur")}</button>}</>}</div> : <>
      <div className="flex flex-wrap items-center justify-between gap-4 py-5">
        <div className="flex flex-wrap gap-px overflow-hidden rounded-md border border-line-strong bg-line-strong"><button type="button" aria-pressed={week === 0} onClick={() => setWeek(0)} className={seg(week === 0)}>{t("Tüm haftalar")}</button>{availableWeeks.map((number) => <button key={number} type="button" aria-pressed={week === number} onClick={() => setWeek(number)} className={seg(week === number)}>{t('Hafta')} {number}</button>)}</div>
        <div className="flex gap-px overflow-hidden rounded-md border border-line-strong bg-line-strong">{[['all', i18n.t("Tümü")], ['open', i18n.t("Yapılacaklar")], ['done', t('Tamamlanan')]].map(([value, label]) => <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)} className={seg(status === value)}>{label}</button>)}</div>
      </div>
      <ul className="divide-y divide-line border-y border-line">{filtered.length ? filtered.map((task) => <li key={task.id} className="flex gap-4 py-5"><button type="button" disabled={working} onClick={() => toggle(task)} aria-label={task.completed ? `${task.title} görevini yapılacak olarak işaretle` : `${task.title} görevini tamamla`} aria-pressed={task.completed} className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border-2 ${task.completed ? 'border-ok bg-ok text-white' : 'border-line-strong bg-surface hover:border-ink'}`}>{task.completed && <Check size={16} aria-hidden="true" />}</button><div className="min-w-0 flex-1"><p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-muted"><span className="font-semibold text-ink">{t('Hafta')} {task.week}</span><span>{t(types[task.type] ?? task.type)}</span><span className={`font-semibold ${priorityTone[task.priority] ?? 'text-muted'}`}>{t(priorities[task.priority] ?? task.priority)}</span><span>{task.estimatedHours} {t('saat')}</span><span className={isOverdue(task) ? 'font-semibold text-danger' : undefined}>{new Date(`${task.dueDate}T12:00:00`).toLocaleDateString(i18n.language === 'en' ? 'en-US' : 'tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}{isOverdue(task) && ` · ${i18n.language === 'en' ? 'Overdue' : 'Gecikti'}`}</span></p>{task.detail?.source === 'ready' && <span className="mt-2 inline-block rounded-sm border border-line-strong px-2 py-0.5 text-sm font-semibold text-muted">{t("Hazır plan")}</span>}<h3 className={`mt-2 text-lg font-semibold ${task.completed ? 'text-soft line-through' : 'text-ink'}`}>{task.title}</h3><p className="mt-1 max-w-[70ch] text-base leading-7 text-muted">{task.description}</p>{(task.detail?.why || task.detail?.expectedOutput || task.detail?.steps?.length || task.detail?.resources?.length) && <details className="mt-3 max-w-[70ch] border-l-2 border-line-strong pl-4 text-base text-muted"><summary className="cursor-pointer text-sm font-semibold text-link">{i18n.language === 'en' ? 'How to complete this task' : 'Bu görev nasıl tamamlanır?'}</summary>{task.detail.why && <p className="mt-2"><strong className="text-ink">{i18n.language === 'en' ? 'Why:' : 'Neden:'}</strong> {task.detail.why}</p>}{task.detail.steps?.length > 0 && <ol className="mt-2 list-decimal space-y-1 pl-5">{task.detail.steps.map((step, index) => <li key={index}>{step}</li>)}</ol>}{task.detail.expectedOutput && <p className="mt-2"><strong className="text-ink">{i18n.language === 'en' ? 'Expected output:' : 'Beklenen çıktı:'}</strong> {task.detail.expectedOutput}</p>}{task.detail.resources?.length > 0 && <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{task.detail.resources.map((resource) => <a key={resource.url} href={resource.url} target="_blank" rel="noopener noreferrer" className="text-link underline">{resource.title}</a>)}</div>}</details>}<p className="mt-3 text-sm text-muted">{t('İlgili beceri:')} <span className="font-semibold text-ink">{task.skillName}</span></p></div><button type="button" disabled={working} onClick={() => remove(task)} aria-label={`${task.title} görevini sil`} className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-soft hover:bg-danger-bg hover:text-danger"><Trash2 size={18} aria-hidden="true" /></button></li>) : <li className="py-8 text-center text-base text-muted">{t("Bu filtrede görev yok.")}</li>}</ul>
      <div className="mt-5 flex flex-wrap gap-3">{availableWeeks.filter((number) => number < Math.max(...availableWeeks) && quizForWeek(number)).map((number) => <button key={number} type="button" disabled={tasks.some((task) => task.week === number && !task.completed) || passedWeek(number)} onClick={() => setWeeklyQuiz({ bank: quizForWeek(number), week: number })} className="min-h-11 rounded-md border border-ok/50 bg-ok-bg px-4 text-sm font-semibold text-ok disabled:opacity-50">{i18n.language === 'en' ? `Week ${number} mini test` : `${number}. hafta mini testi`}{passedWeek(number) ? ' ✓' : ''}</button>)}</div></>}
    {confirmDialog}
    {weeklyQuiz && <SkillQuizModal bankId={weeklyQuiz.bank.id} type="weekly" roleId={roleId} week={weeklyQuiz.week} runAuthenticated={runAuthenticated} onClose={() => setWeeklyQuiz(null)} onPassed={async () => { const attempts = await runAuthenticated((token) => skillsApi.quizAttempts(token)); setWeeklyPasses(attempts.filter((item) => item.sinav_turu === 'weekly' && item.gecti_mi && item.meslek_id === roleId)); }} />}
  </section>;
}
