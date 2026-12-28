import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Check, ExternalLink } from 'lucide-react';
import i18n from '../../i18n.js';
import { jobApi } from './jobApi.js';
import { isInternational, loadPrep, savePrep } from './jobPrepStorage.js';
import { skillsApi } from '../skills/skillsApi.js';
import { SkillQuizModal } from '../skills/SkillQuizModal.jsx';
import { courseFor, findSkill, jobSkillGap } from '../skills/skillGap.js';
import { cvApi } from '../profile/api/cvApi.js';
import { cvAnalysisApi } from '../cv/api/cvAnalysisApi.js';
import { MapPanel } from '../../shared/ui/RouteMap.jsx';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);
const primary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:opacity-50';
const outline = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface px-5 text-base font-semibold text-ink hover:bg-wash disabled:opacity-50';
const settled = (result, fallback) => (result.status === 'fulfilled' && result.value != null ? result.value : fallback);
const names = (list) => list.map((name) => i18n.t(name)).join(', ');

function SkillList({ title, items, tone }) {
  if (items.length === 0) return null;
  return <div><p className="text-base font-semibold text-ink">{title}</p><ul className="mt-2 flex flex-wrap gap-2">{items.map((name) => <li key={name} className={`rounded-md px-3 py-1.5 text-base font-semibold ${tone}`}>{i18n.t(name)}</li>)}</ul></div>;
}

function Step({ number, step, open, last, onOpen }) {
  const { done, title, summary, body } = step;
  return <li className="relative flex gap-4 pb-5 sm:gap-6">
    {!last && <span className={`absolute left-[21px] top-11 bottom-0 ${done ? 'w-[3px] bg-ink' : 'border-l-[3px] border-dotted border-line-strong'}`} aria-hidden="true" />}
    <span className={`relative z-10 flex size-11 shrink-0 items-center justify-center text-lg font-semibold ${done ? 'rounded-full bg-ink text-white' : open ? 'bg-accent text-ink' : 'rounded-full border-2 border-line-strong bg-paper text-ink'}`} aria-hidden="true">{done ? <Check size={22} strokeWidth={3} /> : number}</span>
    <div className={`min-w-0 flex-1 rounded-lg border bg-surface ${open ? 'border-2 border-ink' : 'border-line-strong'}`}>
      <h2><button type="button" aria-expanded={open} onClick={onOpen} className="flex min-h-16 w-full items-center gap-4 px-5 py-3 text-left"><span className="min-w-0 flex-1"><span className="block text-xl font-semibold leading-snug text-ink">{title}</span><span className="block text-base font-normal leading-6 text-muted">{summary}</span></span><span className={`shrink-0 text-base font-semibold ${done ? 'text-ok' : 'text-link'}`}>{done ? L('Tamam', 'Done') : open ? '' : L('Aç', 'Open')}</span></button></h2>
      {open && <div className="space-y-5 border-t border-line px-5 pb-6 pt-5">{body}</div>}
    </div>
  </li>;
}

export function JobPrepScreen({ runAuthenticated, onOpenJobs, onOpenJob, onPractice, onOpenCvBuilder, onOpenCvAnalysis, onOpenSkill }) {
  useTranslation();
  const [jobId] = useState(() => new URLSearchParams(window.location.search).get('job') ?? '');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [prep, setPrep] = useState({});
  const [saving, setSaving] = useState(false);
  const abroad = isInternational(jobId);
  const [opened, setOpened] = useState(null);
  const [quiz, setQuiz] = useState(null);

  const load = useCallback(async () => {
    // Hepsi aynı anda istenir; yalnız CV değerlendirmesi CV listesini bekler.
    const required = runAuthenticated((token) => Promise.all([abroad ? jobApi.internationalJob(jobId) : jobApi.get(token, jobId), skillsApi.getMap(token), abroad ? jobApi.internationalMatches(token) : jobApi.matches(token)]));
    const cvInfo = async () => {
      const files = await runAuthenticated(cvApi.list);
      const cv = files.find((file) => file.isPrimary) ?? files[0] ?? null;
      const analysis = cv ? await runAuthenticated((token) => cvAnalysisApi.getLatest(token, cv.id)).catch(() => null) : null;
      return { cv, analysis };
    };
    const optional = Promise.allSettled([runAuthenticated(skillsApi.quizBanks), abroad ? Promise.resolve([]) : runAuthenticated(jobApi.myApplications), cvInfo()]);
    const [job, map, matches] = await required;
    const [banks, applications, cvs] = await optional;
    const { cv, analysis } = settled(cvs, { cv: null, analysis: null });
    return { job, skills: map.skills, match: matches.find((item) => item.jobId === jobId), banks: settled(banks, []), applied: settled(applications, []).some((item) => item.jobId === jobId && item.status !== 'geri_cekildi'), cv, cvSkills: analysis?.skills ?? null };
  }, [runAuthenticated, jobId, abroad]);

  useEffect(() => {
    if (!jobId) return undefined;
    let active = true;
    Promise.all([load(), loadPrep(runAuthenticated, jobId)]).then(([result, saved]) => { if (active) { setPrep(saved); setData(result); } }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [load, jobId, runAuthenticated]);

  if (!jobId || error) return <main className="mx-auto max-w-3xl px-5 py-10 sm:px-8"><h1 className="font-display text-4xl font-semibold text-ink">{L('Hangi ilana hazırlanıyorsun?', 'Which job are you preparing for?')}</h1>{error && <p role="alert" className="mt-5 rounded-md bg-danger-bg p-4 text-base text-danger">{error}</p>}<p className="mt-4 text-lg leading-8 text-muted">{L('Bir ilanı aç ve “Bu ilana hazırlan” düğmesine bas.', 'Open a listing and press “Prepare for this job”.')}</p><button type="button" onClick={onOpenJobs} className={`${primary} mt-6`}>{L('İlanlara git', 'Go to jobs')}<ArrowRight size={18} aria-hidden="true" /></button></main>;
  if (!data) return <main className="mx-auto max-w-3xl px-5 py-10 text-lg text-muted sm:px-8">{L('Adımların hazırlanıyor...', 'Preparing your steps...')}</main>;

  const { job } = data;
  const applied = abroad ? Boolean(prep.applied) : data.applied;
  const { have, missing } = jobSkillGap(data.match);
  const target = missing.find((name) => courseFor(name, data.banks) && findSkill(name, data.skills)) ?? missing[0] ?? null;
  const course = target ? courseFor(target, data.banks) : null;
  const targetSkill = target ? findSkill(target, data.skills) : null;
  const cvNames = data.cvSkills?.map((name) => name.trim().toLocaleLowerCase('tr-TR')) ?? null;
  const absentFromCv = cvNames ? have.filter((name) => !cvNames.some((item) => item === name.toLocaleLowerCase('tr-TR'))) : [];
  const closed = !abroad && (job.status !== 'yayinda' || (job.applicationDeadline && new Date(job.applicationDeadline) <= new Date()));

  async function mark(changes) {
    if (saving) return;
    setSaving(true);
    setPrep(await savePrep(runAuthenticated, jobId, changes));
    setOpened(null);
    setSaving(false);
  }
  async function skillPassed(skill) {
    if (!skill.selected) await runAuthenticated((token) => skillsApi.add(token, skill.id));
    setPrep(await savePrep(runAuthenticated, jobId, { skill: true, learned: skill.name }));
    setData(await load());
  }

  const steps = [
    { id: 'review', done: true, title: L('İlanı incele', 'Read the listing'), summary: L(`${have.length} becerin eşleşti, ${missing.length} eksik`, `${have.length} skills match, ${missing.length} missing`),
      body: <><SkillList title={L('Sende olanlar', 'You have')} items={have} tone="bg-ok-bg text-ok" /><SkillList title={L('Eksik olanlar', 'Missing')} items={missing} tone="bg-wash text-ink" />{have.length + missing.length === 0 && <p className="text-base leading-7 text-muted">{L('İlan metninde beceri listemizden bir ad geçmiyor. İlanı okuyup kendin değerlendir.', 'The listing does not name any skill from our list. Read it and judge for yourself.')}</p>}<button type="button" onClick={() => onOpenJob(jobId)} className={outline}>{L('İlanı oku', 'Read the listing')}<ArrowRight size={18} aria-hidden="true" /></button></> },
    { id: 'skill', done: missing.length === 0 || Boolean(prep.skill), title: target && !prep.skill ? L(`${i18n.t(target)} öğren`, `Learn ${i18n.t(target)}`) : L('Eksik beceriyi tamamla', 'Close the skill gap'),
      summary: missing.length === 0 ? L('Eksik becerin yok', 'Nothing is missing') : prep.learned ? L(`${i18n.t(prep.learned)} testini geçtin`, `You passed the ${i18n.t(prep.learned)} test`) : prep.skill ? L('Çalıştığını işaretledin', 'You marked this as done') : course ? L('Kısa ders ve 8 soru', 'Short lesson and 8 questions') : L('Önerilen kaynaklarla çalış', 'Study with suggested resources'),
      body: missing.length === 0 ? <p className="text-base leading-7 text-ink">{L('İlanda geçen becerilerin hepsi sende var.', 'You have every skill the listing mentions.')}</p> : <>
        <p className="text-base leading-7 text-ink">{course && targetSkill ? L('Dersi oku ve soruları yanıtla. Geçersen beceri profiline eklenir ve kartında görünür.', 'Read the lesson and answer the questions. If you pass, the skill joins your profile and your card.') : L(`${i18n.t(target)} için Pathora’da henüz ders yok. Kaynaklardan çalış, hazır hissedince işaretle.`, `There is no Pathora lesson for ${i18n.t(target)} yet. Study from the resources and mark it when you feel ready.`)}</p>
        <div className="flex flex-wrap gap-3">{course && targetSkill ? <button type="button" onClick={() => setQuiz({ skill: targetSkill, bankId: course.id })} className={primary}>{L(`${i18n.t(target)} dersine başla`, `Start the ${i18n.t(target)} lesson`)}<ArrowRight size={18} aria-hidden="true" /></button> : <button type="button" onClick={() => onOpenSkill({ skillId: targetSkill?.id, name: target })} className={primary}>{L('Kaynakları gör', 'See resources')}<ArrowRight size={18} aria-hidden="true" /></button>}{!prep.skill && <button type="button" disabled={saving} onClick={() => mark({ skill: true })} className={outline}>{course ? L('Bu adımı geç', 'Skip this step') : L('Çalıştım', 'I studied it')}</button>}</div></> },
    { id: 'cv', done: Boolean(prep.cv), title: L('CV’ni bu ilana göre düzenle', 'Fit your CV to this job'), summary: absentFromCv.length ? L(`${absentFromCv.length} becerin CV’nde görünmüyor`, `${absentFromCv.length} of your skills are not on your CV`) : L('İlandaki kelimeler CV’nde var mı?', 'Does your CV use the listing’s words?'),
      body: <>
        {!data.cv ? <p className="text-base leading-7 text-ink">{L('Henüz CV yüklemedin. CV hazırlayıcıyla 6 adımda oluşturabilirsin.', 'You have no CV yet. You can build one in 6 steps.')}</p>
          : cvNames === null ? <p className="text-base leading-7 text-ink">{L('CV’ni değerlendirirsen, ilandaki hangi becerilerin CV’nde yazmadığını burada gösteririz.', 'Review your CV and we will show which listing skills it does not mention.')}</p>
            : absentFromCv.length ? <SkillList title={L('Sende var ama CV’nde görünmüyor, ekle:', 'You have these but your CV does not show them. Add them:')} items={absentFromCv} tone="bg-accent/20 text-accent-ink" />
              : <p className="text-base leading-7 text-ink">{have.length ? L('İlandaki becerilerinin hepsi CV’nde geçiyor.', 'Your CV mentions all of your matching skills.') : L('İlanda kayıtlı becerilerinden biri geçmiyor. Özetini ve deneyimlerini ilandaki göreve göre öne çıkar.', 'The listing names none of your saved skills. Highlight the experience that fits this role.')}</p>}
        {missing.length > 0 && <p className="text-base leading-7 text-muted">{L(`Bilmediğin bir beceriyi CV’ne yazma: ${names(missing)}.`, `Do not list skills you do not have: ${names(missing)}.`)}</p>}
        <div className="flex flex-wrap gap-3">{data.cv && cvNames === null ? <button type="button" onClick={onOpenCvAnalysis} className={primary}>{L('CV’mi değerlendir', 'Review my CV')}<ArrowRight size={18} aria-hidden="true" /></button> : <button type="button" onClick={onOpenCvBuilder} className={primary}>{L('CV’mi düzenle', 'Edit my CV')}<ArrowRight size={18} aria-hidden="true" /></button>}{!prep.cv && <button type="button" disabled={saving} onClick={() => mark({ cv: true })} className={outline}>{L('CV’m hazır', 'My CV is ready')}</button>}</div></> },
    { id: 'practice', done: Boolean(prep.practice), title: L('Mülakat provası yap', 'Practise the interview'), summary: L('Bu ilana göre 5 soru', '5 questions for this listing'),
      body: <><p className="text-base leading-7 text-ink">{L('Soruları yanıtla, neyi geliştireceğini gör. Prova bitince bu adım kendiliğinden tamamlanır.', 'Answer the questions and see what to improve. This step completes itself when you finish.')}</p><div className="flex flex-wrap gap-3"><button type="button" onClick={() => onPractice(jobId)} className={primary}>{L('Provaya başla', 'Start practising')}<ArrowRight size={18} aria-hidden="true" /></button>{!prep.practice && <button type="button" disabled={saving} onClick={() => mark({ practice: true })} className={outline}>{L('Bu adımı geç', 'Skip this step')}</button>}</div></> },
    abroad ? { id: 'apply', done: applied, title: L('İlanın sitesinde başvur', 'Apply on the employer’s site'), summary: applied ? L('Başvurdum diye işaretledin', 'You marked this as applied') : L('Başvuru Pathora dışında yapılır', 'You apply outside Pathora'),
      body: applied ? <><p className="text-base leading-7 text-ink">{L('Bu ilanın durumunu işverenin sitesinden veya e-postandan izle. Pathora göremez.', 'Follow this one on the employer’s site or by e-mail. Pathora cannot see it.')}</p><button type="button" disabled={saving} onClick={() => mark({ applied: false })} className={outline}>{L('Henüz başvurmadım', 'I have not applied yet')}</button></> : <><p className="text-base leading-7 text-ink">{L('İlan yeni sekmede açılır. Başvurunu gönderdikten sonra buraya dönüp “Başvurdum” düğmesine bas.', 'The listing opens in a new tab. After you send your application, come back and press “I applied”.')}</p><div className="flex flex-wrap gap-3"><a href={job.applyUrl} target="_blank" rel="noopener noreferrer" className={primary}>{L('İlanın sitesine git', 'Go to the listing site')}<ExternalLink size={18} aria-hidden="true" /></a><button type="button" disabled={saving} onClick={() => mark({ applied: true })} className={outline}>{L('Başvurdum', 'I applied')}</button></div></> }
    : { id: 'apply', done: applied, title: L('Ön yazını yaz ve başvur', 'Write your cover letter and apply'), summary: applied ? L('Başvurun gönderildi', 'Your application was sent') : L('Taslağı sen onaylarsın', 'You approve the draft'),
      body: applied ? <p className="text-base leading-7 text-ink">{L('Başvurunun durumunu “İlanlar ve başvurularım” sayfasından izleyebilirsin.', 'Follow its status under “Jobs and applications”.')}</p> : closed ? <p className="text-base leading-7 text-ink">{L('Bu ilan artık başvuru kabul etmiyor.', 'This listing no longer accepts applications.')}</p> : <><p className="text-base leading-7 text-ink">{L('Ön yazıyı kendin yazabilir ya da yapay zekâdan taslak isteyebilirsin. Sen göndermeden hiçbir şey gitmez.', 'Write it yourself or ask AI for a draft. Nothing is sent until you send it.')}</p><button type="button" onClick={() => onOpenJob(jobId)} className={primary}>{L('Başvuru formuna git', 'Go to the application form')}<ArrowRight size={18} aria-hidden="true" /></button></> },
  ];
  const left = steps.filter((step) => !step.done).length;
  const current = steps.find((step) => !step.done)?.id ?? null;
  const openId = opened ?? current;
  const heading = applied ? abroad ? L('Bu ilana başvurdun.', 'You applied for this job.') : L('Başvurun gönderildi.', 'Your application is in.') : left === 1 ? L('Son adım: başvur.', 'Last step: apply.') : L(`Başvuruya ${left} adım kaldı.`, `${left} steps to your application.`);

  return <main className="mx-auto max-w-4xl px-5 py-6 sm:px-8 md:py-10">
    <button type="button" onClick={onOpenJobs} className="mb-4 inline-flex min-h-11 items-center gap-2 pr-3 text-base font-semibold text-link hover:text-ink"><ArrowLeft size={18} aria-hidden="true" />{L('İlanlara dön', 'Back to jobs')}</button>
    <MapPanel aria-labelledby="prep-title"><div className="page-in p-6 sm:p-10">
      <h1 id="prep-title" className="font-display text-4xl font-semibold leading-[1.05] sm:text-5xl">{heading}</h1>
      <p className="mt-4 text-xl font-semibold [overflow-wrap:anywhere]">{job.title}</p><p className="text-lg text-white/85">{job.companyName}</p>
      <div className="mt-6 flex gap-1.5" role="img" aria-label={L(`${steps.length} adımdan ${steps.length - left} tanesi tamam`, `${steps.length - left} of ${steps.length} steps done`)}>{steps.map((step) => <span key={step.id} className={`h-2.5 flex-1 rounded-sm ${step.done ? 'bg-white' : step.id === current ? 'bg-accent' : 'bg-white/25'}`} />)}</div>
    </div></MapPanel>
    <ol className="mt-8">{steps.map((step, index) => <Step key={step.id} number={index + 1} step={step} open={openId === step.id} last={index === steps.length - 1} onOpen={() => setOpened(openId === step.id ? 'none' : step.id)} />)}</ol>
    <p className="mt-2 text-sm leading-6 text-muted">{prep.unsaved ? L('Adımların hesabına kaydedilemedi, şimdilik bu tarayıcıda duruyor. Bağlantı gelince kendiliğinden kaydedilir.', 'Your steps could not be saved to your account and are kept in this browser for now. They will be saved when the connection is back.') : L('Adımların hesabında saklanır, telefonundan da devam edebilirsin.', 'Your steps are kept in your account, so you can continue on your phone.')}</p>
    {quiz && <SkillQuizModal skill={quiz.skill} bankId={quiz.bankId} runAuthenticated={runAuthenticated} onClose={() => { setQuiz(null); setOpened(null); }} onPassed={() => skillPassed(quiz.skill)} />}
  </main>;
}
