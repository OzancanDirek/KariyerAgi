import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Scene } from '../../design/Scene.jsx';
import { Go, Ic } from '../../design/icons.jsx';
import { Segments } from '../../design/ui.jsx';
import i18n from '../../i18n.js';
import { interviewApi } from './interviewApi.js';
import { jobApi } from '../marketplace/jobApi.js';
import { isInternational, savePrep } from '../marketplace/jobPrepStorage.js';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);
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

const Feedback = ({ title, good, children }) => <li className={`find ${good ? 'g' : ''}`}><span><b>{title}</b><br />{children}</span></li>;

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

  const alert = error && <p role="alert" className="msg bad">{error}</p>;
  const missingLetters = Math.max(0, 20 - letterCount(answers[index]));

  if (feedback) return <main className="in">
    <div className="ph"><h1>{L('Provan bitti. İşte sonuçların.', 'You finished. Here are your results.')}</h1><p className="sub">{feedback.summary}</p></div>
    <ol className="stack narrow">{questions.map((question, position) => <li key={position} className="card stack">
      <h2 className="h3">{position + 1}. {question}</h2>
      <details><summary><Ic n="next" s={18} />{L('Verdiğim yanıtı göster', 'Show my answer')}</summary><p className="sub sm brk whitespace-pre-wrap">{answers[position]}</p></details>
      <ul className="finds">
        <Feedback good title={L('Bunu iyi yaptın', 'You did this well')}>{feedback.feedback[position]?.strength}</Feedback>
        <Feedback title={L('Bunu geliştirebilirsin', 'You can improve this')}>{feedback.feedback[position]?.improvement}</Feedback>
        <Feedback title={L('Bir dahaki sefere şunu dene', 'Try this next time')}>{feedback.feedback[position]?.suggestion}</Feedback>
      </ul></li>)}</ol>
    <div className="row wrap sec0">{practisedJobId && <button type="button" onClick={() => onOpenPrep(practisedJobId)} className="btn a">{L('Bu ilana hazırlanmaya devam et', 'Continue preparing for this job')} <Go /></button>}<button type="button" onClick={reset} className={`btn ${practisedJobId ? 'g' : 'a'}`}><Ic n="redo" s={20} />{L('Yeni bir prova yap', 'Practise again')}</button><button type="button" onClick={onOpenJobs} className="btn t">{L('İlanlara dön', 'Back to jobs')}</button></div>
  </main>;

  const compass = <Scene name="compass" className="cscene" eager state={{ think: busy }} label={L('Prova simgesi: dönen 3D pusula', 'Practice symbol: a turning 3D compass')} />;

  if (questions.length > 0) return <main className="in" data-dirty={answers.some((answer) => answer.trim())}>
    <div className="split">
      <div className="stack g18">
        <p className="dim"><b>{L(`Soru ${index + 1} / ${questions.length}`, `Question ${index + 1} of ${questions.length}`)}</b></p>
        <Segments done={index + 1} total={questions.length} tone="am" />
        <h1 className="h2x">{questions[index]}</h1>
        <p className="sub">{L('Karşındaki kişiye anlatır gibi yaz: durum neydi, sen ne yaptın, sonuç ne oldu?', 'Write as if you are talking to someone: what was the situation, what did you do, what happened?')}</p>
        <div className="f"><label htmlFor="interview-answer">{t('Yanıtın')}</label>
          <textarea key={index} id="interview-answer" autoFocus value={answers[index] || ''} aria-describedby="answer-hint" onChange={(event) => setAnswers((current) => current.map((answer, position) => position === index ? event.target.value : answer))} maxLength={3000} rows={8} placeholder={t('Yanıtını buraya yaz...')} />
          <p id="answer-hint" className="hint" aria-live="polite">{answerReady(answers[index]) ? <span className="tag ok"><Ic n="ok" s={16} />{L('Devam edebilirsin', 'You can continue')}</span> : missingLetters > 0 ? L(`Devam etmek için en az ${missingLetters} harf daha yaz`, `Write at least ${missingLetters} more letters to continue`) : L('Birkaç kelimeyle anlamlı bir yanıt yaz', 'Write a meaningful answer in a few words')}</p></div>
        {alert}
        <div className="row wrap">
          {index > 0 && <button type="button" disabled={busy} onClick={() => { setIndex(index - 1); top(); }} className="btn g"><Ic n="back" s={20} />{t('Önceki soru')}</button>}
          <button type="button" onClick={next} disabled={busy || !answerReady(answers[index])} className="btn a">{busy ? t('Değerlendiriliyor...') : index === questions.length - 1 ? L('Yanıtlarımı değerlendir', 'Review my answers') : t('Sonraki soru')} <Go /></button>
        </div>
      </div>
      <div>{compass}</div>
    </div>
  </main>;

  const option = (job) => <option key={job.id} value={job.id}>{job.title} · {job.companyName}</option>;
  return <main className="in"><div className="split">
    <div>
      <div className="ph"><h1>{L('Mülakattan önce burada dene.', 'Try it here before the real one.')}</h1><p className="sub">{L('Yanlış yapmaktan çekinme, yanıtlarını işveren görmez.', 'Do not worry about mistakes. Employers never see your answers.')}</p></div>
      <section aria-label={L('Provaya başla', 'Start practising')} className="card stack g18">
        {listing === 'loading' && <PathoraLoader variant="inline" message={i18n.t('İş ilanları getiriliyor…')} />}
        {listing === 'failed' && <p role="alert" className="msg bad">{L('Pathora ilanları yüklenemedi. Bir ilan metni yapıştırarak devam edebilirsin.', 'Pathora listings could not be loaded. You can continue by pasting a listing.')}</p>}
        {jobs.length > 0 && <div role="group" aria-label={L('İlan kaynağı', 'Listing source')} className="seg self"><button type="button" aria-pressed={source === 'listing'} onClick={() => setSource('listing')}>{L('Pathora’dan seç', 'Pick from Pathora')}</button><button type="button" aria-pressed={source === 'paste'} onClick={() => setSource('paste')}>{L('Başka bir ilan yapıştır', 'Paste another listing')}</button></div>}
        {source === 'listing' && jobs.length > 0 ? <>
          <label className="f">{L('Hangi ilan için hazırlanıyorsun?', 'Which listing are you preparing for?')}<select value={jobId} onChange={(event) => setJobId(event.target.value)}><option value="" disabled>{L('İlan seç', 'Choose a listing')}</option>{appliedJobs.length > 0 && <optgroup label={L('Başvurduğun ilanlar', 'Jobs you applied to')}>{appliedJobs.map(option)}</optgroup>}<optgroup label={L('Diğer açık ilanlar', 'Other open jobs')}>{otherJobs.map(option)}</optgroup></select></label>
          {chosen && <p className="sub sm quote line-clamp-3">{chosen.description}</p>}
        </> : <label className="f">{t('İlan metni')}<textarea value={pasted} onChange={(event) => setPasted(event.target.value)} maxLength={10000} rows={9} placeholder={t('Pozisyon, görevler ve aranan beceriler...')} /><span className="hint" aria-live="polite">{pasted.trim().length < 100 ? L(`İlanın yazısını kopyalayıp buraya yapıştır (en az ${100 - pasted.trim().length} karakter daha)`, `Copy the listing text and paste it here (at least ${100 - pasted.trim().length} more characters)`) : L('Metin yeterli', 'That is enough text')}</span></label>}
        <label className="ck"><input type="checkbox" checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)} /><span>{t('İlan metni ve yanıtlarımın prova için Gemini’ye gönderileceğini anladım. Bunlar Pathora veritabanına kaydedilmeyecek; bu sayfadan ayrılınca uygulama belleğinden silinecek.')}</span></label>
        {alert}
        <button type="button" onClick={begin} disabled={busy || !canBegin} className="btn a">{busy ? t('Sorular hazırlanıyor...') : t('Provayı başlat')} <Go /></button>
        {!canBegin && !busy && candidateText.length >= 100 && !acknowledged && <p className="sm dim">{L('Başlamak için yukarıdaki kutuyu işaretle.', 'Tick the box above to start.')}</p>}
      </section>
    </div>
    <div>{compass}<ol className="steps big3">{[
      [L('İlanı seç', 'Pick a listing'), L('Başvurduğun ya da ilgini çeken bir ilan.', 'One you applied to, or one you like.')],
      [L('5 soruyu yanıtla', 'Answer 5 questions'), L('Sorular o ilana göre hazırlanır, tek tek gelir.', 'They are written for that listing and come one by one.')],
      [L('Neyi geliştireceğini gör', 'See what to improve'), L('Her yanıtın için ayrı öneri alırsın.', 'You get a suggestion for every answer.')],
    ].map(([title, text]) => <li key={title}><span><b>{title}</b><br /><span className="sm dim">{text}</span></span></li>)}</ol></div>
  </div></main>;
}
