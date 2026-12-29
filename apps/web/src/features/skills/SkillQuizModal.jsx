import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../shared/ui/Modal.jsx';
import { catalogName } from '../../shared/i18n/catalogName.js';
import { skillsApi } from './skillsApi.js';

export function SkillQuizModal({ skill, bankId, runAuthenticated, onClose, onPassed, type = 'skill_gate', roleId, week, sectionId }) {
  const { i18n } = useTranslation();
  const language = i18n.language === 'en' ? 'en' : 'tr';
  const [bank, setBank] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!bankId) return;
    let active = true;
    setBank(null); setAnswers({}); setResult(null); setError('');
    runAuthenticated((token) => skillsApi.quizBank(token, bankId))
      .then((value) => { if (active) setBank(value); })
      .catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [bankId, runAuthenticated]);

  const questions = useMemo(() => {
    if (!bank?.sections) return [];
    const pools = bank.sections.filter((section) => type !== 'tutorial' || section.id === sectionId).map((section) => [...section.questions].sort(() => Math.random() - 0.5));
    const chosen = [];
    const count = type === 'skill_gate' ? 8 : 5;
    while (chosen.length < count && pools.some((pool) => pool.length)) {
      for (const pool of pools) if (pool.length && chosen.length < count) chosen.push(pool.shift());
    }
    return chosen;
  }, [bank, type, sectionId]);
  async function submit() {
    if (questions.length !== (type === 'skill_gate' ? 8 : 5) || questions.some((question) => answers[question.id] === undefined)) return;
    setBusy(true); setError('');
    try {
      const outcome = await runAuthenticated((token) => skillsApi.submitQuiz(token, {
        skillId: skill?.id, bankId, type, roleId, week, sectionId, answers: questions.map((question) => ({ questionId: question.id, option: answers[question.id] })),
      }));
      setResult(outcome);
      if (outcome.passed) await onPassed();
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return <Modal isOpen={Boolean(skill || bankId)} onClose={onClose} title={type === 'weekly' ? (language === 'en' ? `Week ${week} mini test` : `${week}. hafta mini testi`) : language === 'en' ? `${(skill && catalogName(skill)) || bank?.title?.en || 'Skill'} test` : `${(skill && catalogName(skill)) || bank?.title?.tr || 'Beceri'} testi`} subtitle={type === 'weekly' ? (language === 'en' ? 'Answer 5 questions. You need 4 correct answers to open the next week.' : '5 soruyu yanıtla. Sonraki haftayı açmak için 4 doğru gerekiyor.') : type === 'tutorial' ? (language === 'en' ? 'Read the short lesson and answer 5 questions.' : 'Kısa anlatımı oku ve 5 soruyu yanıtla.') : language === 'en' ? 'Read the short lesson, then answer 8 questions. You need 6 correct answers.' : 'Kısa anlatımı oku, sonra 8 soruyu yanıtla. Geçmek için 6 doğru gerekiyor.'} maxWidth="2xl">
    {error && <p role="alert" className="mb-4 rounded-xl bg-danger-bg p-3 text-sm text-danger">{error}</p>}
    {!bank && !error && <p>{language === 'en' ? 'Loading test…' : 'Test yükleniyor…'}</p>}
    {bank && <div data-dirty={Object.keys(answers).length > 0 && !result} className="max-h-[65vh] space-y-5 overflow-y-auto pr-2">
      <div className="rounded-xl bg-ok-bg p-4 text-sm text-ok">
        {(bank.sections?.find((section) => section.id === sectionId) ?? bank.sections?.[0])?.lesson?.map((item, index) => <p key={index} className="mb-2">{item.text?.[language]} {item.code && <code className="block rounded bg-surface p-2">{item.code}</code>}</p>)}
      </div>
      {questions.map((question, index) => <fieldset key={question.id} className="rounded-xl border border-line p-4">
        <legend className="px-1 font-semibold text-ink">{index + 1}. {question.prompt?.[language]}</legend>
        {question.code && <pre className="mt-2 overflow-x-auto rounded bg-wash p-2 text-xs">{question.code}</pre>}
        <div className="mt-3 space-y-2">{question.options.map((option, optionIndex) => <label key={optionIndex} className="flex cursor-pointer gap-2 rounded-lg border border-line px-3 py-2 text-sm"><input type="radio" name={question.id} checked={answers[question.id] === optionIndex} onChange={() => setAnswers((current) => ({ ...current, [question.id]: optionIndex }))} disabled={Boolean(result?.passed) || busy} /><span>{typeof option === 'string' ? option : option[language]}</span></label>)}</div>
      </fieldset>)}
      {result && <p role="status" className={`rounded-xl p-3 text-sm font-semibold ${result.passed ? 'bg-ok-bg text-ok' : 'bg-accent/20 text-accent-ink'}`}>{result.correct}/{result.total} — {result.passed ? (type === 'weekly' ? (language === 'en' ? 'Next week unlocked.' : 'Sonraki hafta açıldı.') : type === 'tutorial' ? (language === 'en' ? 'Lesson completed.' : 'Bölüm tamamlandı.') : language === 'en' ? 'Passed; skill added.' : 'Geçtin; beceri eklendi.') : (language === 'en' ? 'Try again.' : 'Tekrar deneyebilirsin.')}</p>}
      <button type="button" disabled={busy || result?.passed || questions.length !== (type === 'skill_gate' ? 8 : 5) || questions.some((question) => answers[question.id] === undefined)} onClick={submit} className="w-full rounded-xl bg-ink px-4 py-3 font-semibold text-white disabled:opacity-50">{busy ? (language === 'en' ? 'Checking…' : 'Kontrol ediliyor…') : (language === 'en' ? 'Submit answers' : 'Yanıtları gönder')}</button>
    </div>}
  </Modal>;
}
