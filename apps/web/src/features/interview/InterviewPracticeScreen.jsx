import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, ArrowRight, Check, RotateCcw } from 'lucide-react';
import i18n from '../../i18n.js';
import { interviewApi } from './interviewApi.js';
import { jobApi } from '../marketplace/jobApi.js';
import { isInternational, savePrep } from '../marketplace/jobPrepStorage.js';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);
const primary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-ink px-6 text-base font-semibold text-white hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-50';
const outline = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface px-5 text-base font-semibold text-ink hover:bg-wash disabled:opacity-50';
const models = { uzaktan: 'Uzaktan', hibrit: 'Hibrit', ofis: 'Ofis' };

function textOfJob(job) {
  return [job.title, job.companyName, job.location, i18n.t(models[job.workModel] ?? job.workModel ?? ''), '', job.description].filter((part) => part != null).join('\n').trim().slice(0, 10000);
}

// Sunucudaki kuralın aynısı: en az 20 harf, en az üç farklı harf ve üç farklı kelime.
function letterCount(value) {
  return [...(value ?? '')].filter((char) => /\p{L}/u.test(char)).length;
}
function answerReady(value) {
  const letters = [...(value ?? '').toLocaleLowerCase('tr-TR')].filter((char) => /\p{L}/u.test(char));
  const words = (value ?? '').toLocaleLowerCase('tr-TR').split(/[^\p{L}]+/u).filter((word) => word.length > 1);
  return letters.length >= 20 && new Set(letters).size >= 3 && new Set(words).size >= 3;
}

function Feedback({ title, tone, children }) {
  return <div className={`border-l-4 pl-4 ${tone}`}><h4 className="text-base font-semibold text-ink">{title}</h4><p className="mt-1 text-base leading-7 text-ink">{children}</p></div>;
}

export function InterviewPracticeScreen({ runAuthenticated, onOpenJobs, onOpenPrep }) {
  const { t } = useTranslation();
  const [jobs, setJobs] = useState([]);
  const [source, setSource] = useState('listing');
  const [jobId, setJobId] = useState(() => new URLSearchParams(window.location.search).get('job') ?? '');
  const [pasted, setPasted] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [jobText, setJobText] = useState('');
  const [practisedJobId, setPractisedJobId] = useState('');
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [listing, setListing] = useState('loading');

  useEffect(() => {
    let active = true;
    const linked = new URLSearchParams(window.location.search).get('job') ?? '';
    Promise.allSettled([runAuthenticated(jobApi.published), runAuthenticated(jobApi.myApplications), isInternational(linked) ? jobApi.internationalJob(linked) : Promise.resolve(null)]).then(([published, mine, abroad]) => {
      if (!active) return;
      const list = [abroad.status === 'fulfilled' ? abroad.value : null, ...(published.status === 'fulfilled' ? published.value : [])].filter(Boolean).filter((job) => textOfJob(job).length >= 100);
      const applied = new Set((mine.status === 'fulfilled' ? mine.value : []).filter((item) => item.status !== 'geri_cekildi' && item.status !== 'reddedildi').map((item) => item.jobId));
      setListing(published.status === 'fulfilled' ? 'ready' : 'failed');
      setJobs(list.map((job) => ({ ...job, applied: applied.has(job.id) })));
      if (list.length === 0) setSource('paste');
      setJobId((current) => (list.some((job) => job.id === current) ? current : list.find((job) => applied.has(job.id))?.id ?? ''));
    });
    return () => { active = false; };
  }, [runAuthenticated]);

  const appliedJobs = useMemo(() => jobs.filter((job) => job.applied), [jobs]);
  const otherJobs = useMemo(() => jobs.filter((job) => !job.applied), [jobs]);
  const chosen = jobs.find((job) => job.id === jobId);
  const candidateText = source === 'listing' ? (chosen ? textOfJob(chosen) : '') : pasted.trim();
  const canBegin = acknowledged && candidateText.length >= 100 && candidateText.length <= 10000;
  const language = i18n.language === 'en' ? 'en' : 'tr';

  function top() { window.scrollTo(0, 0); }

  function reset() {
    setPasted(''); setAcknowledged(false); setQuestions([]); setAnswers([]); setJobText('');
    setIndex(0); setFeedback(null); setError(''); top();
  }

  async function begin() {
    if (busy || !canBegin) return;
    setBusy(true); setError('');
    try {
      const result = await runAuthenticated((token) => interviewApi.questions(token, candidateText, language));
      setJobText(candidateText);
      setPractisedJobId(source === 'listing' ? jobId : '');
      setQuestions(result.questions);
      setAnswers(Array(result.questions.length).fill(''));
      setIndex(0); top();
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  }

  async function next() {
    if (busy || !answerReady(answers[index])) return;
    if (index < questions.length - 1) { setIndex(index + 1); top(); return; }
    setBusy(true); setError('');
    try {
      const pairs = questions.map((question, position) => ({ question, answer: answers[position].trim() }));
      const result = await runAuthenticated((token) => interviewApi.review(token, jobText, pairs, language));
      if (practisedJobId) await savePrep(runAuthenticated, practisedJobId, { practice: true });
      setFeedback(result); top();
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  }

  const alert = error && <p role="alert" className="mt-6 rounded-md border border-danger/40 bg-danger-bg p-4 text-base text-danger">{error}</p>;
  const missingLetters = Math.max(0, 20 - letterCount(answers[index]));

  if (feedback) {
    return <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8 md:py-12">
      <h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{L('Provan bitti. İşte sonuçların.', 'You finished. Here are your results.')}</h1>
      <p className="mt-5 max-w-[64ch] text-lg leading-8 text-ink">{feedback.summary}</p>
      <ol className="mt-10 space-y-10">{questions.map((question, position) => <li key={position} className="border-t-2 border-ink pt-5">
        <h2 className="font-display text-2xl font-semibold leading-snug text-ink">{position + 1}. {question}</h2>
        <details className="mt-3"><summary className="min-h-11 cursor-pointer py-2 text-base font-semibold text-link">{L('Verdiğim yanıtı göster', 'Show my answer')}</summary><p className="mt-1 max-w-[68ch] whitespace-pre-wrap text-base leading-7 text-muted [overflow-wrap:anywhere]">{answers[position]}</p></details>
        <div className="mt-4 space-y-5">
          <Feedback title={L('Bunu iyi yaptın', 'You did this well')} tone="border-ok">{feedback.feedback[position]?.strength}</Feedback>
          <Feedback title={L('Bunu geliştirebilirsin', 'You can improve this')} tone="border-accent">{feedback.feedback[position]?.improvement}</Feedback>
          <Feedback title={L('Bir dahaki sefere şunu dene', 'Try this next time')} tone="border-link">{feedback.feedback[position]?.suggestion}</Feedback>
        </div></li>)}</ol>
      <div className="mt-12 flex flex-wrap gap-3 border-t border-line-strong pt-6">{practisedJobId && <button type="button" onClick={() => onOpenPrep(practisedJobId)} className={primary}>{L('Bu ilana hazırlanmaya devam et', 'Continue preparing for this job')}<ArrowRight size={18} aria-hidden="true" /></button>}<button type="button" onClick={reset} className={practisedJobId ? outline : primary}><RotateCcw size={18} aria-hidden="true" />{L('Yeni bir prova yap', 'Practise again')}</button><button type="button" onClick={onOpenJobs} className={outline}>{L('İlanlara dön', 'Back to jobs')}</button></div>
    </main>;
  }

  if (questions.length > 0) {
    return <main data-dirty={answers.some((answer) => answer.trim())} className="mx-auto max-w-3xl px-5 py-8 sm:px-8 md:py-12">
      <p className="text-lg font-semibold text-muted">{L(`Soru ${index + 1} / ${questions.length}`, `Question ${index + 1} of ${questions.length}`)}</p>
      <div className="mt-3 flex gap-1.5" aria-hidden="true">{questions.map((_, position) => <span key={position} className={`h-2 flex-1 rounded-sm ${position < index ? 'bg-ink' : position === index ? 'bg-accent' : 'bg-line'}`} />)}</div>
      <h1 className="mt-8 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">{questions[index]}</h1>
      <p className="mt-4 text-lg leading-8 text-muted">{L('Karşındaki kişiye anlatır gibi yaz: durum neydi, sen ne yaptın, sonuç ne oldu?', 'Write as if you are talking to someone: what was the situation, what did you do, what happened?')}</p>
      <label htmlFor="interview-answer" className="mt-7 block text-lg font-semibold text-ink">{t('Yanıtın')}</label>
      <textarea key={index} id="interview-answer" autoFocus value={answers[index] || ''} aria-describedby="answer-hint" onChange={(event) => setAnswers((current) => current.map((answer, position) => position === index ? event.target.value : answer))} maxLength={3000} rows={8} className="mt-2 w-full resize-y rounded-md border border-line-strong bg-surface p-4 text-lg leading-8 text-ink outline-none focus:border-ink focus:ring-1 focus:ring-ink" placeholder={t('Yanıtını buraya yaz...')} />
      <p id="answer-hint" className="mt-2 min-h-7 text-base text-muted" aria-live="polite">{answerReady(answers[index]) ? <span className="inline-flex items-center gap-2 font-semibold text-ok"><Check size={18} aria-hidden="true" />{L('Devam edebilirsin', 'You can continue')}</span> : missingLetters > 0 ? L(`Devam etmek için en az ${missingLetters} harf daha yaz`, `Write at least ${missingLetters} more letters to continue`) : L('Birkaç kelimeyle anlamlı bir yanıt yaz', 'Write a meaningful answer in a few words')}</p>
      {alert}
      <div className="mt-6 flex flex-wrap justify-between gap-3 border-t border-line-strong pt-6">
        {index > 0 ? <button type="button" disabled={busy} onClick={() => { setIndex(index - 1); top(); }} className={outline}><ArrowLeft size={18} aria-hidden="true" />{t('Önceki soru')}</button> : <span />}
        <button type="button" onClick={next} disabled={busy || !answerReady(answers[index])} className={primary}>{busy ? t('Değerlendiriliyor...') : index === questions.length - 1 ? L('Yanıtlarımı değerlendir', 'Review my answers') : t('Sonraki soru')}{!busy && <ArrowRight size={18} aria-hidden="true" />}</button>
      </div>
    </main>;
  }

  const tab = (on) => `min-h-12 flex-1 rounded-[5px] px-4 text-base font-semibold ${on ? 'bg-ink text-white' : 'text-ink hover:bg-wash'}`;
  const option = (job) => <option key={job.id} value={job.id}>{job.title} · {job.companyName}</option>;
  return <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 md:py-12">
    <div className="grid gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      <div className="page-in">
        <h1 className="max-w-[14ch] font-display text-4xl font-semibold leading-[1.05] text-ink sm:text-5xl">{L('Mülakattan önce burada dene.', 'Try it here before the real one.')}</h1>
        <p className="mt-5 max-w-[46ch] text-lg leading-8 text-muted">{L('Yanlış yapmaktan çekinme, yanıtlarını işveren görmez.', 'Do not worry about mistakes. Employers never see your answers.')}</p>
        <ol className="mt-6 space-y-3 sm:mt-8 sm:space-y-5">{[
          [L('İlanı seç', 'Pick a listing'), L('Başvurduğun ya da ilgini çeken bir ilan.', 'One you applied to, or one you like.')],
          [L('5 soruyu yanıtla', 'Answer 5 questions'), L('Sorular o ilana göre hazırlanır, tek tek gelir.', 'They are written for that listing and come one by one.')],
          [L('Neyi geliştireceğini gör', 'See what to improve'), L('Her yanıtın için ayrı öneri alırsın.', 'You get a suggestion for every answer.')],
        ].map(([title, text], position) => <li key={title} className="flex items-center gap-4 sm:items-start"><span className="flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-ink font-display text-lg font-semibold text-ink" aria-hidden="true">{position + 1}</span><span><span className="block text-lg font-semibold text-ink">{title}</span><span className="hidden text-base leading-7 text-muted sm:block">{text}</span></span></li>)}</ol>
      </div>
      <section aria-label={L('Provaya başla', 'Start practising')} className="self-start rounded-lg border border-line-strong bg-surface p-5 sm:p-8">
        {listing === 'loading' && <p role="status" className="mb-5 text-base text-muted">{L('İlanlar yükleniyor...', 'Loading listings...')}</p>}
        {listing === 'failed' && <p role="alert" className="mb-5 rounded-md border border-danger/40 bg-danger-bg p-3 text-base text-danger">{L('Pathora ilanları yüklenemedi. Bir ilan metni yapıştırarak devam edebilirsin.', 'Pathora listings could not be loaded. You can continue by pasting a listing.')}</p>}
        {jobs.length > 0 && <div role="group" aria-label={L('İlan kaynağı', 'Listing source')} className="flex flex-wrap gap-1 rounded-md border border-line-strong p-1"><button type="button" aria-pressed={source === 'listing'} onClick={() => setSource('listing')} className={tab(source === 'listing')}>{L('Pathora’dan seç', 'Pick from Pathora')}</button><button type="button" aria-pressed={source === 'paste'} onClick={() => setSource('paste')} className={tab(source === 'paste')}>{L('Başka bir ilan yapıştır', 'Paste another listing')}</button></div>}
        {source === 'listing' && jobs.length > 0 ? <div className="mt-6">
          <label className="block text-lg font-semibold text-ink">{L('Hangi ilan için hazırlanıyorsun?', 'Which listing are you preparing for?')}<select value={jobId} onChange={(event) => setJobId(event.target.value)} className="mt-2 min-h-14 w-full rounded-md border border-line-strong bg-surface px-3 text-base font-normal text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink"><option value="" disabled>{L('İlan seç', 'Choose a listing')}</option>{appliedJobs.length > 0 && <optgroup label={L('Başvurduğun ilanlar', 'Jobs you applied to')}>{appliedJobs.map(option)}</optgroup>}<optgroup label={L('Diğer açık ilanlar', 'Other open jobs')}>{otherJobs.map(option)}</optgroup></select></label>
          {chosen && <p className="mt-3 line-clamp-3 text-base leading-7 text-muted">{chosen.description}</p>}
        </div> : <div className={jobs.length > 0 ? 'mt-6' : ''}>
          <label className="block text-lg font-semibold text-ink">{t('İlan metni')}<textarea value={pasted} onChange={(event) => setPasted(event.target.value)} maxLength={10000} rows={9} placeholder={t('Pozisyon, görevler ve aranan beceriler...')} className="mt-2 w-full resize-y rounded-md border border-line-strong bg-surface p-4 text-base font-normal leading-7 text-ink outline-none focus:border-ink focus:ring-1 focus:ring-ink" /></label>
          <p className="mt-1.5 text-base text-muted" aria-live="polite">{pasted.trim().length < 100 ? L(`İlanın yazısını kopyalayıp buraya yapıştır (en az ${100 - pasted.trim().length} karakter daha)`, `Copy the listing text and paste it here (at least ${100 - pasted.trim().length} more characters)`) : L('Metin yeterli', 'That is enough text')}</p>
        </div>}
        <label className="mt-6 flex cursor-pointer items-start gap-3 text-base leading-7 text-ink"><input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} className="mt-0.5 size-6 shrink-0 accent-[var(--color-ink)]" /><span>{t('İlan metni ve yanıtlarımın prova için Gemini’ye gönderileceğini anladım. Bunlar Pathora veritabanına kaydedilmeyecek; bu sayfadan ayrılınca uygulama belleğinden silinecek.')}</span></label>
        {alert}
        <button type="button" onClick={begin} disabled={busy || !canBegin} className={`${primary} mt-6 min-h-14 w-full text-lg`}>{busy ? t('Sorular hazırlanıyor...') : t('Provayı başlat')}{!busy && <ArrowRight size={20} aria-hidden="true" />}</button>
        {!canBegin && !busy && candidateText.length >= 100 && !acknowledged && <p className="mt-2 text-base text-muted">{L('Başlamak için yukarıdaki kutuyu işaretle.', 'Tick the box above to start.')}</p>}
      </section>
    </div>
  </main>;
}
