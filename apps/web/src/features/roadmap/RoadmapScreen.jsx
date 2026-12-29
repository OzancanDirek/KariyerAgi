import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import { TargetRolePicker } from './TargetRolePicker.jsx';
import { catalogName } from '../../shared/i18n/catalogName.js';
import i18n from '../../i18n.js';
import { useTranslation } from 'react-i18next';
import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { Scene } from '../../design/Scene.jsx';
import { Go, Ic } from '../../design/icons.jsx';
import { Empty, More, Segments } from '../../design/ui.jsx';
import { roadmapApi, roadmapTaskApi } from './roadmapApi.js';
import { nextTask, weekList } from './roadmapProgress.js';
import { RoadmapTaskBoard } from './RoadmapTaskBoard.jsx';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);

function roleFromUrl() {
  const query = window.location.search;
  const roleId = new URLSearchParams(query).get('roleId');
  return /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(roleId ?? '') ? roleId : null;
}

function MissingSkill({ skill, onOpenSkill }) {
  return <li className="srow"><button type="button" onClick={() => onOpenSkill({ skillId: skill.catalogSkillId, name: skill.name })}><b className="brk">{catalogName(skill)}</b><span className="sm dim">{skill.required ? L('Bu iş için temel', 'Essential for this job') : L('Olursa öne çıkarsın', 'Helps you stand out')}{skill.suggestedFromCv && ` · ${L('CV’nde gördük, ekleyebilirsin', 'Seen in your CV, you can add it')}`}</span></button><Ic n="next" s={18} /></li>;
}

/* Haftalar 3D yol üzerinde birer platform; üstlerindeki düğmeler haftayı açar. */
function WeekMap({ tasks, week, currentWeek, goal, onSelect }) {
  const weeks = weekList(tasks);
  const ofWeek = (number) => tasks.filter((task) => task.week === number);
  const pick = useCallback((index) => { if (weeks[index] !== undefined) onSelect(weeks[index]); }, [weeks.join(), onSelect]);
  const here = weeks.indexOf(currentWeek);
  return <Scene name="road" eager n={weeks.length} onPick={pick} label={L('Haftalara bölünmüş 3D yol haritası', 'A 3D roadmap split into weeks')}
    state={{ at: here < 0 ? weeks.length : here, sel: weeks.indexOf(week), pegs: weeks.map((number) => ofWeek(number).map((task) => (task.completed ? 1 : 0))) }}>
    {weeks.map((number, index) => <button key={number} type="button" className="pin" data-pin={index} aria-pressed={number === week} onClick={() => onSelect(number)}><b>{L(`${number}. hafta`, `Week ${number}`)}</b><small>{number === currentWeek ? L('Buradasın', 'You are here') : L(`${ofWeek(number).filter((task) => task.completed).length} / ${ofWeek(number).length} görev`, `${ofWeek(number).filter((task) => task.completed).length} of ${ofWeek(number).length} done`)}</small></button>)}
    <span className="pin end" data-pin={weeks.length}><b>{goal}</b><small>{L('Hedefin', 'Your goal')}</small></span>
  </Scene>;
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

  const scrollTimer = useRef(0);
  const openWeek = useCallback((next) => {
    setChosenWeek(next);
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.clearTimeout(scrollTimer.current);
    // Canlı sahnede sayfa, top seçilen haftaya vardıktan sonra görevlere kayar.
    scrollTimer.current = window.setTimeout(() => document.getElementById('gorevler')?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }), !still && document.querySelector('.map .scene.live') ? 1100 : 0);
  }, []);
  useEffect(() => () => window.clearTimeout(scrollTimer.current), []);

  const roleSelect = data && <TargetRolePicker roadmap={data} runAuthenticated={runAuthenticated} onChanged={changeRole} label={L('Hedefindeki iş', 'The job you want')} />;

  return <main className="in">
    {error && <div role="alert" className="msg bad mb-4">{error} <button type="button" onClick={() => setRetry((value) => value + 1)} className="btn t">{t('Tekrar dene')}</button></div>}
    {loading && !data && <PathoraLoader message={t('Kariyer yol haritan hazırlanıyor…')} />}
    {data && (data.roles.length === 0 ? <Empty as="h1" title={t('Henüz rol gereksinimi tanımlanmadı.')}><button type="button" onClick={onOpenCustomCareer} className="btn p">{t('Listede olmayan mesleğimi yaz')} <Go /></button></Empty> : <>
      <section className={`card map ${tasks.length ? '' : 'plain'}`} aria-labelledby="route-title">
        <div className="hd">
          <div className="stack"><h1 id="route-title">{!data.roleId ? L('Önce hedefini seçelim.', 'First, pick your goal.') : L('Hedefine giden yol', 'The way to your goal')}</h1>
            <p className="sub">{!data.roleId ? L('Hangi işi yapmak istediğini seç, gerisini adım adım birlikte planlayalım.', 'Choose the job you want and we will plan the rest step by step.')
              : tasks.length > 0 ? (done === tasks.length ? L('Bu plandaki tüm görevleri bitirdin.', 'You finished every task in this plan.') : L(`${tasks.length} görevin ${done} tanesini bitirdin. Bir haftaya dokun, görevlerini gör.`, `You finished ${done} of ${tasks.length} tasks. Tap a week to see its tasks.`))
                : L('Eksik becerilerini haftalara bölelim. Her hafta yapacağın iş belli olsun.', 'Let’s spread your missing skills over a few weeks, so you know what to do each week.')}</p></div>
          <div className="rolebox">{roleSelect}</div>
        </div>
        {tasks.length > 0 && <WeekMap key={`${activeRoleId}-${weekList(tasks).length}`} tasks={tasks} week={week} currentWeek={currentWeek} goal={roleName} onSelect={openWeek} />}
      </section>

      <div className="duo sec">
        {data.roleId && <RoadmapTaskBoard key={data.roleId} roleId={data.roleId} runAuthenticated={runAuthenticated} tasks={tasks} setTasks={setTasks} loading={plan.loading} loadError={plan.error} week={week} currentWeek={currentWeek} onWeekChange={setChosenWeek} missingCount={missing.length} onOpenSkill={(task) => onOpenSkill({ skillId: data.skills.find((skill) => skill.id === task.skillId)?.catalogSkillId, name: task.skillName })} />}

        {data.skills.length === 0 ? <section className="card stack empty">{data.roleId ? <p className="sub">{i18n.t('Bu rol için henüz katalog becerisi tanımlanmadı.')}</p> : data.targetTitle ? <><p className="sub">{data.targetTitle} {i18n.t('için becerilerini onaylayıp kişisel haftalık planını oluşturabilirsin.')}</p><button type="button" onClick={onOpenCustomCareer} className="btn p">{t('Mesleğimin becerilerini belirle')} <Go /></button></> : <><p className="sub">{i18n.t('Yol haritasını görmek için önce bir hedef meslek seç.')}</p><button type="button" onClick={onOpenGoals} className="btn p">{L('Kariyer hedefimi belirle', 'Set my career goal')} <Go /></button></>}</section>
          : <section aria-labelledby="skills-title">
            <h2 id="skills-title">{L('Bu iş için neler gerekiyor?', 'What does this job need?')}</h2>
            <p className="sub">{L(`${data.skills.length} becerinin ${owned.length} tanesi sende var.`, `You have ${owned.length} of the ${data.skills.length} skills.`)}</p>
            <div className="sec1"><Segments done={owned.length} total={data.skills.length} tone="te" /></div>
            <div className="row sp sec1 wrap"><h3>{L('Öğrenmen gerekenler', 'Still to learn')}</h3><More onClick={onOpenSkills}>{L('İlanlarda en çok istenenleri gör', 'See which ones employers want most')}</More></div>
            {missing.length ? <ul className="list">{missing.map((skill) => <MissingSkill key={skill.id} skill={skill} onOpenSkill={onOpenSkill} />)}</ul> : <p className="sub">{L('Hepsi tamam. Bu iş için listelenen her beceri sende var.', 'All done. You have every skill listed for this job.')}</p>}
            <div className="row sp sec1 wrap"><h3>{L('Sende olanlar', 'You already have')}</h3><More onClick={onOpenSkills}>{L('Beceri ekle', 'Add a skill')}</More></div>
            {owned.length ? <ul className="row wrap chips">{owned.map((skill) => <li key={skill.id}><button type="button" onClick={() => onOpenSkill({ skillId: skill.catalogSkillId, name: skill.name })} className="tag ok tagbtn"><Ic n="ok" s={14} />{catalogName(skill)}</button></li>)}</ul> : <p className="sub">{L('Henüz beceri işaretlemedin.', 'You have not marked any skills yet.')}</p>}
          </section>}
      </div>
    </>)}
  </main>;
}
