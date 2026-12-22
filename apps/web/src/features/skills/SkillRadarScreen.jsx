import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check } from 'lucide-react';
import i18n from '../../i18n.js';
import { skillsApi } from './skillsApi.js';
import { SkillQuizModal } from './SkillQuizModal.jsx';
import { courseFor, findSkill, jobSkillGap } from './skillGap.js';
import { jobApi } from '../marketplace/jobApi.js';
import { skillsInJob } from '../marketplace/jobRecommendation.js';
import { roadmapApi } from '../roadmap/roadmapApi.js';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);
const primary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:opacity-50';
const outline = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface px-5 text-base font-semibold text-ink hover:bg-wash';

/* Az ilanda her kare bir ilandır; çok ilanda orantılı çubuk kullanılır. */
function CountBar({ count, total, active }) {
  const fill = active ? 'bg-accent' : 'bg-ink';
  if (total > 24) return <span className="block h-3 overflow-hidden rounded-sm bg-line" aria-hidden="true"><span className={`block h-full ${fill}`} style={{ width: `${Math.max(2, (count / total) * 100)}%` }} /></span>;
  return <span className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }} aria-hidden="true">{Array.from({ length: total }, (_, index) => <span key={index} className={`h-3 rounded-[2px] ${index < count ? fill : 'bg-line'}`} />)}</span>;
}

export function SkillRadarScreen({ runAuthenticated, selectedRoleId, onOpenGoals, onOpenResources, onOpenJobs, onPrepare }) {
  useTranslation();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [scope, setScope] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [learned, setLearned] = useState('');

  const load = useCallback(async () => {
    const [published, map, roadmap] = await runAuthenticated((token) => Promise.all([jobApi.published(token), skillsApi.getMap(token), roadmapApi.get(token, selectedRoleId)]));
    // Bunlar gelmese de ekran çalışır.
    const [matches, banks, international] = await Promise.allSettled([runAuthenticated(jobApi.matches), runAuthenticated(skillsApi.quizBanks), jobApi.international()]);
    const value = (result) => (result.status === 'fulfilled' ? result.value : []);
    return { jobs: published, skills: map.skills, roadmap, matches: value(matches), banks: value(banks), international: value(international) };
  }, [runAuthenticated, selectedRoleId]);

  useEffect(() => {
    let active = true;
    load().then((result) => { if (active) setData(result); }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [load]);

  const demand = useMemo(() => {
    if (!data) return null;
    const owned = new Set(data.skills.filter((skill) => skill.selected).map((skill) => skill.name));
    const wanted = data.roadmap.skills.filter((skill) => !skill.selected && !owned.has(skill.name));
    const count = (jobs) => wanted
      .map((skill) => ({ name: skill.name, required: skill.required, course: courseFor(skill.name, data.banks), jobs: jobs.filter((job) => skillsInJob(job, [skill.name]).length > 0) }))
      .filter((item) => item.jobs.length > 0)
      .sort((a, b) => b.jobs.length - a.jobs.length || Number(Boolean(b.course)) - Number(Boolean(a.course)) || Number(b.required) - Number(a.required));
    return { wanted, local: count(data.jobs), international: count(data.international) };
  }, [data]);

  if (error) return <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8"><p role="alert" className="rounded-md bg-danger-bg p-4 text-base text-danger">{error}</p></main>;
  if (!data) return <main className="mx-auto max-w-5xl px-5 py-10 text-lg text-muted sm:px-8">{L('İlanlar inceleniyor...', 'Reading the listings...')}</main>;

  const activeScope = scope ?? (demand.local.length > 0 || demand.international.length === 0 ? 'local' : 'international');
  const list = demand[activeScope];
  const total = activeScope === 'local' ? data.jobs.length : data.international.length;
  const top = list[0];
  const focus = list.find((item) => item.name === chosen) ?? top;
  const role = data.roadmap.roles.find((item) => item.id === data.roadmap.roleId);
  const roleName = (i18n.language === 'en' && role?.nameEn) || role?.name || data.roadmap.targetTitle;
  const matchByJob = new Map(data.matches.map((item) => [item.jobId, item]));
  const nothing = !data.roadmap.roleId
    ? [L('Önce hedefini seç.', 'Pick your goal first.'), L('Hangi işi istediğini bilirsek, ilanlarda sende eksik olan becerileri sayabiliriz.', 'Once we know the job you want, we can count the skills you are missing.'), L('Hedefimi seç', 'Set my goal'), onOpenGoals]
    : demand.wanted.length === 0
      ? [L('Eksik becerin görünmüyor.', 'You have no missing skills.'), L('Hedefin için listelenen her beceri sende var. Şimdi başvurma zamanı.', 'You have every skill listed for your goal. Time to apply.'), L('İlanlara bak', 'See the jobs'), onOpenJobs]
      : [L('İlanlarda eksiğin geçmiyor.', 'No listing asks for your missing skills.'), L('Şu anki ilanların hiçbiri sende eksik olan becerileri istemiyor. Başvurmak için beklemene gerek yok.', 'None of the current listings mention the skills you are missing. No need to wait.'), L('İlanlara bak', 'See the jobs'), onOpenJobs];

  async function skillPassed(skill) {
    if (!skill.selected) await runAuthenticated((token) => skillsApi.add(token, skill.id));
    setLearned(skill.name); setChosen(null);
    setData(await load());
  }
  function startCourse(item) {
    const skill = findSkill(item.name, data.skills);
    if (skill) { setLearned(''); setQuiz({ skill, bankId: item.course.id }); }
  }

  const tab = (on) => `min-h-11 rounded-[5px] px-4 text-base font-semibold ${on ? 'bg-ink text-white' : 'text-ink hover:bg-wash'}`;
  return <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 md:py-12">
    {learned && <p role="status" className="mb-6 flex items-center gap-2 rounded-md bg-ok-bg px-4 py-3 text-base font-semibold text-ok"><Check size={19} className="shrink-0" aria-hidden="true" />{L(`${i18n.t(learned)} becerilerine eklendi ve testle doğrulandı.`, `${i18n.t(learned)} was added to your skills and verified by a test.`)}</p>}
    {!top ? <>
      <h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{nothing[0]}</h1>
      <p className="mt-4 max-w-[52ch] text-lg leading-8 text-muted">{nothing[1]}</p>
      <button type="button" onClick={nothing[3]} className={`${primary} mt-7`}>{nothing[2]}<ArrowRight size={18} aria-hidden="true" /></button>
    </> : <>
      <div className="page-in">
        <h1 className="max-w-[18ch] font-display text-4xl font-semibold leading-[1.05] text-ink sm:text-6xl">{L(`Önce ${i18n.t(top.name)} öğren.`, `Learn ${i18n.t(top.name)} first.`)}</h1>
        <p className="mt-4 max-w-[56ch] text-lg leading-8 text-muted">{L(`${total} açık ilanın ${top.jobs.length} tanesinde isteniyor ve sende yok.`, `${top.jobs.length} of ${total} open listings ask for it and you do not have it yet.`)}</p>
      </div>
      <div className="mt-10 grid items-start gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14">
        <section aria-labelledby="radar-list">
          <h2 id="radar-list" className="font-display text-2xl font-semibold text-ink">{L('Eksik becerilerin kaç ilanda geçiyor?', 'How many listings ask for your missing skills?')}</h2>
          <p className="mt-1 text-base text-muted">{L(`${roleName} hedefine göre.`, `Based on your goal: ${roleName}.`)}</p>
          {demand.local.length > 0 && demand.international.length > 0 && <div role="group" aria-label={L('İlan kaynağı', 'Listing source')} className="mt-4 inline-flex flex-wrap gap-1 rounded-md border border-line-strong p-1"><button type="button" aria-pressed={activeScope === 'local'} onClick={() => { setScope('local'); setChosen(null); }} className={tab(activeScope === 'local')}>Pathora ({data.jobs.length})</button><button type="button" aria-pressed={activeScope === 'international'} onClick={() => { setScope('international'); setChosen(null); }} className={tab(activeScope === 'international')}>{L('Uluslararası', 'International')} ({data.international.length})</button></div>}
          <ul className="mt-5 border-t border-line-strong">{list.slice(0, 8).map((item) => {
            const active = item.name === focus.name;
            return <li key={item.name} className="border-b border-line-strong"><button type="button" aria-pressed={active} onClick={() => setChosen(item.name)} className={`grid min-h-16 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 px-3 py-3 text-left sm:grid-cols-[9rem_minmax(0,1fr)_4.5rem] ${active ? 'bg-wash' : 'hover:bg-wash/60'}`}>
              <span className="text-lg font-semibold text-ink [overflow-wrap:anywhere]">{i18n.t(item.name)}</span>
              <span className="text-right text-base font-semibold text-ink sm:order-3">{item.jobs.length} {L('ilan', item.jobs.length === 1 ? 'job' : 'jobs')}</span>
              <span className="col-span-2 sm:order-2 sm:col-span-1"><CountBar count={item.jobs.length} total={total} active={active} /></span>
            </button></li>;
          })}</ul>
          <p className="mt-3 text-sm leading-6 text-muted">{L('Sayılar, becerinin adının ilan metninde geçip geçmediğine bakar.', 'Counts check whether the skill name appears in the listing text.')}</p>
        </section>

        <section aria-labelledby="radar-focus" className="rounded-lg bg-ink p-6 text-white sm:p-8 lg:sticky lg:top-8">
          <h2 id="radar-focus" className="font-display text-2xl font-semibold">{L(`${i18n.t(focus.name)} isteyen ilanlar`, `Listings asking for ${i18n.t(focus.name)}`)}</h2>
          <ul className="mt-4 divide-y divide-white/20 border-y border-white/20">{focus.jobs.slice(0, 3).map((job) => {
            const { have, missing } = jobSkillGap(job, data.skills, matchByJob.get(job.id));
            const body = <><span className="min-w-0 flex-1"><span className="block text-lg font-semibold leading-snug [overflow-wrap:anywhere]">{job.title}</span><span className="block text-base text-white/80">{job.companyName}</span><span className="block text-base text-white/80">{L(`${have.length + missing.length} beceriden ${have.length} tanesi sende`, `You have ${have.length} of ${have.length + missing.length} skills`)}</span></span></>;
            return <li key={job.id}>{activeScope === 'local'
              ? <button type="button" onClick={() => onPrepare(job.id)} className="group flex min-h-16 w-full items-center gap-4 py-3 text-left focus-visible:outline-white">{body}<span className="flex shrink-0 items-center gap-1.5 text-base font-semibold underline-offset-4 group-hover:underline">{L('Hazırlan', 'Prepare')}<ArrowRight size={18} aria-hidden="true" /></span></button>
              : <div className="flex min-h-16 items-center gap-4 py-3">{body}</div>}</li>;
          })}</ul>
          {focus.jobs.length > 3 && <p className="mt-3 text-base text-white/80">{L(`ve ${focus.jobs.length - 3} ilan daha`, `and ${focus.jobs.length - 3} more`)}</p>}
          {focus.course && findSkill(focus.name, data.skills)
            ? <><p className="mt-6 text-base leading-7 text-white/85">{L('Kısa dersi oku, 8 soruyu yanıtla. Geçersen beceri profiline eklenir.', 'Read a short lesson and answer 8 questions. If you pass, the skill is added to your profile.')}</p><button type="button" onClick={() => startCourse(focus)} className="mt-4 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-md bg-white px-5 text-lg font-semibold text-ink hover:bg-wash focus-visible:outline-white">{L(`${i18n.t(focus.name)} dersine başla`, `Start the ${i18n.t(focus.name)} lesson`)}<ArrowRight size={20} aria-hidden="true" /></button></>
            : <><p className="mt-6 text-base leading-7 text-white/85">{L('Bu becerinin Pathora’da henüz dersi yok, ama önerdiğimiz kaynaklardan çalışabilirsin.', 'There is no Pathora lesson for this skill yet, but you can study from the resources we suggest.')}</p><button type="button" onClick={onOpenResources} className="mt-4 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-md bg-white px-5 text-lg font-semibold text-ink hover:bg-wash focus-visible:outline-white">{L('Kaynakları gör', 'See resources')}<ArrowRight size={20} aria-hidden="true" /></button></>}
        </section>
      </div>
      <button type="button" onClick={onOpenJobs} className={`${outline} mt-10`}>{L('Tüm ilanlara bak', 'See all jobs')}<ArrowRight size={18} aria-hidden="true" /></button>
    </>}
    {quiz && <SkillQuizModal skill={quiz.skill} bankId={quiz.bankId} runAuthenticated={runAuthenticated} onClose={() => setQuiz(null)} onPassed={() => skillPassed(quiz.skill)} />}
  </main>;
}
