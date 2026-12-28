import { TargetRolePicker } from './TargetRolePicker.jsx';
import { catalogName } from '../../shared/i18n/catalogName.js';
import i18n from '../../i18n.js';
import { useTranslation } from 'react-i18next';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { roadmapApi, roadmapTaskApi } from './roadmapApi.js';
import { nextTask, weekStops } from './roadmapProgress.js';
import { RoadmapTaskBoard } from './RoadmapTaskBoard.jsx';
import { MapPanel, RouteMap } from '../../shared/ui/RouteMap.jsx';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);

function roleFromUrl() {
  const query = window.location.search;
  const roleId = new URLSearchParams(query).get('roleId');
  return /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(roleId ?? '') ? roleId : null;
}

function MissingSkill({ skill, onOpenSkill }) {
  return <li className="border-b border-line-strong"><button type="button" onClick={() => onOpenSkill({ skillId: skill.catalogSkillId, name: skill.name })} className="group flex min-h-16 w-full items-center gap-4 py-3 text-left">
    <span className="min-w-0 flex-1"><span className="block text-lg font-semibold text-ink underline-offset-4 group-hover:underline">{catalogName(skill)}</span><span className="block text-base text-muted">{skill.required ? L('Bu iş için temel', 'Essential for this job') : L('Olursa öne çıkarsın', 'Helps you stand out')}{skill.suggestedFromCv && <span className="font-semibold text-accent-ink"> · {L('CV’nde gördük, ekleyebilirsin', 'Seen in your CV, you can add it')}</span>}</span></span>
    <ArrowRight size={19} className="shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-ink motion-reduce:transition-none" aria-hidden="true" />
  </button></li>;
}

export function RoadmapScreen({ runAuthenticated, selectedRoleId, onSelectRole, onOpenSkills, onOpenGoals, onOpenSkill, onOpenCustomCareer }) {
  const { t, i18n: liveI18n } = useTranslation();
  const language = liveI18n.language === 'en' ? 'en' : 'tr';
  const [data, setData] = useState(null);
  const [roleId, setRoleId] = useState(() => roleFromUrl() || selectedRoleId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [plan, setPlan] = useState({ roleId: null, tasks: [], loading: true, error: '' });
  const [chosenWeek, setChosenWeek] = useState(null);

  useEffect(() => {
    function syncRole() {
      setRoleId(roleFromUrl() || selectedRoleId);
    }

    window.addEventListener('popstate', syncRole);
    return () => window.removeEventListener('popstate', syncRole);
  }, [selectedRoleId]);

  function changeRole(nextRoleId) {
    window.history.replaceState(null, '', nextRoleId ? `/roadmap?roleId=${encodeURIComponent(nextRoleId)}` : '/roadmap');
    setRoleId(nextRoleId);
    onSelectRole(nextRoleId);
    setRetry((value) => value + 1);
  }

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const result = await runAuthenticated((token) => roadmapApi.get(token, roleId));
        if (active) {
          setData(result);
        }
      } catch (failure) {
        if (active) {
          setError(failure.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }
    load();
    return () => { active = false; };
  }, [runAuthenticated, roleId, retry]);

  const activeRoleId = data?.roleId ?? null;
  useEffect(() => {
    setChosenWeek(null);
    if (!activeRoleId) {
      setPlan({ roleId: null, tasks: [], loading: false, error: '' });
      return undefined;
    }
    let active = true;
    setPlan({ roleId: activeRoleId, tasks: [], loading: true, error: '' });
    runAuthenticated((token) => roadmapTaskApi.list(token, activeRoleId))
      .then((tasks) => { if (active) setPlan({ roleId: activeRoleId, tasks, loading: false, error: '' }); })
      .catch((failure) => { if (active) setPlan({ roleId: activeRoleId, tasks: [], loading: false, error: failure.message }); });
    return () => { active = false; };
  }, [activeRoleId, runAuthenticated, language]);

  const setTasks = useCallback((update) => {
    setPlan((current) => ({ ...current, tasks: typeof update === 'function' ? update(current.tasks) : update }));
  }, []);

  const planReady = !loading && !plan.loading;
  useEffect(() => {
    if (planReady && window.location.hash === '#gorevler') {
      document.getElementById('gorevler')?.scrollIntoView({ block: 'start' });
    }
  }, [planReady]);

  const missing = useMemo(() => [...(data?.skills ?? [])].filter((skill) => !skill.selected).sort((a, b) => Number(b.required) - Number(a.required)), [data]);
  const owned = useMemo(() => (data?.skills ?? []).filter((skill) => skill.selected), [data]);
  const { tasks } = plan;
  const done = tasks.filter((task) => task.completed).length;
  const currentWeek = nextTask(tasks)?.week ?? null;
  // Seçili haftanın son görevi silinirse boş hafta gösterilmez.
  const openedWeek = tasks.some((task) => task.week === chosenWeek) ? chosenWeek : null;
  const week = openedWeek ?? currentWeek ?? tasks[tasks.length - 1]?.week ?? null;
  const selectedRole = data?.roles.find((role) => role.id === data.roleId);
  const roleName = (language === 'en' && selectedRole?.nameEn) || selectedRole?.name || data?.targetTitle || '';

  function openWeek(next) {
    setChosenWeek(next);
    document.getElementById('gorevler')?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  const roleSelect = data && <TargetRolePicker dark roadmap={data} runAuthenticated={runAuthenticated} onChanged={changeRole} label={L('Hedefindeki iş', 'The job you want')} />;

  return <main className="mx-auto max-w-7xl px-5 py-6 sm:px-8 md:py-10">
    {error && <div role="alert" className="mb-6 rounded-md border border-danger/40 bg-danger-bg p-4 text-base text-danger">{error} <button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-2 min-h-11 font-semibold underline">{t('Tekrar dene')}</button></div>}
    {loading && !data && <p className="text-lg text-muted">{t('Yol haritası yükleniyor...')}</p>}
    {data && (data.roles.length === 0 ? <div className="border-t-2 border-ink pt-4"><h1 className="font-display text-3xl font-semibold text-ink">{t('Henüz rol gereksinimi tanımlanmadı.')}</h1><button type="button" onClick={onOpenCustomCareer} className="mt-3 min-h-11 text-lg font-semibold text-link underline">{t('Listede olmayan mesleğimi yaz')}</button></div> : <>
      <MapPanel aria-labelledby="route-title">
        <div className="page-in p-6 sm:p-10 lg:p-12">
          <div className="flex flex-wrap items-end justify-between gap-8">
            <div className="min-w-0 max-w-2xl">
              <h1 id="route-title" className="font-display text-4xl font-semibold leading-[1.05] tracking-[-0.02em] sm:text-5xl">{!data.roleId ? L('Önce hedefini seçelim.', 'First, pick your goal.') : L('Hedefine giden yol', 'The way to your goal')}</h1>
              <p className="mt-4 max-w-[52ch] text-lg leading-8 text-white/85">{!data.roleId ? L('Hangi işi yapmak istediğini seç, gerisini adım adım birlikte planlayalım.', 'Choose the job you want and we will plan the rest step by step.')
                : tasks.length > 0 ? (done === tasks.length ? L('Bu plandaki tüm görevleri bitirdin.', 'You finished every task in this plan.') : L(`${tasks.length} görevin ${done} tanesini bitirdin. Bir haftaya dokun, görevlerini gör.`, `You finished ${done} of ${tasks.length} tasks. Tap a week to see its tasks.`))
                  : L('Eksik becerilerini haftalara bölelim. Her hafta yapacağın iş belli olsun.', 'Let’s spread your missing skills over a few weeks, so you know what to do each week.')}</p>
            </div>
            {roleSelect}
          </div>
          {tasks.length > 0 && <div className="mt-10 border-t border-white/15 pt-6"><RouteMap key={activeRoleId} stops={weekStops(tasks, language, openWeek)} goal={roleName} selectedId={week} label={L('Hedefine giden rotan', 'Your route to your goal')} /></div>}
        </div>
      </MapPanel>

      {data.roleId && <RoadmapTaskBoard key={data.roleId} roleId={data.roleId} runAuthenticated={runAuthenticated} tasks={tasks} setTasks={setTasks} loading={plan.loading} loadError={plan.error} week={week} currentWeek={currentWeek} onWeekChange={setChosenWeek} missingCount={missing.length} onOpenSkill={(task) => onOpenSkill({ skillId: data.skills.find((skill) => skill.id === task.skillId)?.catalogSkillId, name: task.skillName })} />}

      {data.skills.length === 0 ? <section className="mt-12 border-y border-line-strong py-10 text-lg text-muted">{data.roleId ? i18n.t('Bu rol için henüz katalog becerisi tanımlanmadı.') : data.targetTitle ? <><p className="max-w-[60ch]">{data.targetTitle} {i18n.t('için becerilerini onaylayıp kişisel haftalık planını oluşturabilirsin.')}</p><button type="button" onClick={onOpenCustomCareer} className="mt-4 min-h-12 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover">{t('Mesleğimin becerilerini belirle')}</button></> : <><p className="max-w-[60ch]">{i18n.t('Yol haritasını görmek için önce bir hedef meslek seç.')}</p><button type="button" onClick={onOpenGoals} className="mt-4 min-h-12 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover">{L('Kariyer hedefimi belirle', 'Set my career goal')}</button></>}</section>
        : <section aria-labelledby="skills-title" className="mt-16">
          <h2 id="skills-title" className="font-display text-3xl font-semibold text-ink">{L('Bu iş için neler gerekiyor?', 'What does this job need?')}</h2>
          <p className="mt-2 text-lg leading-8 text-muted">{L(`${data.skills.length} becerinin ${owned.length} tanesi sende var.`, `You have ${owned.length} of the ${data.skills.length} skills.`)}</p>
          <div className="mt-4 flex h-3 gap-1" aria-hidden="true">{[...owned, ...missing].map((skill) => <span key={skill.id} className={`flex-1 rounded-sm ${skill.selected ? 'bg-ok' : 'bg-line'}`} />)}</div>
          <div className="mt-10 grid gap-12 lg:grid-cols-2">
            <div><h3 className="text-xl font-semibold text-ink">{L('Öğrenmen gerekenler', 'Still to learn')}</h3>
              {missing.length > 0 && <p className="mt-1 text-base text-muted">{L('Birine dokun; konuları, kaynakları ve testi açılsın.', 'Tap one to open its topics, resources and test.')}</p>}
              {missing.length ? <ul className="mt-3 border-t border-line-strong">{missing.map((skill) => <MissingSkill key={skill.id} skill={skill} onOpenSkill={onOpenSkill} />)}</ul> : <p className="mt-3 text-lg text-muted">{L('Hepsi tamam. Bu iş için listelenen her beceri sende var.', 'All done. You have every skill listed for this job.')}</p>}
              <button type="button" onClick={onOpenSkills} className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-md border border-line-strong bg-surface px-5 text-base font-semibold text-ink hover:bg-wash">{L('İlanlarda en çok istenenleri gör', 'See which ones employers want most')}<ArrowRight size={18} aria-hidden="true" /></button></div>
            <div><h3 className="text-xl font-semibold text-ink">{L('Sende olanlar', 'You already have')}</h3>
              {owned.length ? <ul className="mt-4 flex flex-wrap gap-2">{owned.map((skill) => <li key={skill.id}><button type="button" onClick={() => onOpenSkill({ skillId: skill.catalogSkillId, name: skill.name })} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ok-bg px-3 text-base font-semibold text-ok underline-offset-4 hover:underline"><Check size={17} aria-hidden="true" />{catalogName(skill)}</button></li>)}</ul> : <p className="mt-3 text-lg text-muted">{L('Henüz beceri işaretlemedin.', 'You have not marked any skills yet.')}</p>}
              <p className="mt-6 max-w-[48ch] text-base leading-7 text-muted">{L('Bildiğin bir beceri burada yoksa ekle, planın ona göre kısalsın.', 'If you know something that is not here, add it and your plan gets shorter.')}</p>
              <button type="button" onClick={onOpenSkills} className="mt-3 inline-flex min-h-12 items-center gap-2 rounded-md border border-line-strong bg-surface px-5 text-base font-semibold text-ink hover:bg-wash">{L('Beceri ekle', 'Add a skill')}<ArrowRight size={18} aria-hidden="true" /></button></div>
          </div>
        </section>}
    </>)}
  </main>;
}
