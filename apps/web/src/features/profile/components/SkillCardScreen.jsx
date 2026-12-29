import { roleTitle } from '../../../shared/i18n/catalogName.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check, Download, Share2 } from 'lucide-react';
import i18n from '../../../i18n.js';
import { profileApi } from '../api/profileApi.js';
import { careerProfileApi } from '../api/careerProfileApi.js';
import { skillsApi } from '../../skills/skillsApi.js';
import { SkillQuizModal } from '../../skills/SkillQuizModal.jsx';
import { courseFor, verifiedSkills } from '../../skills/skillGap.js';
import { CARD, drawSkillCard } from '../drawSkillCard.js';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);
const FILE_NAME = 'pathora-beceri-kartim.png';

export function SkillCardScreen({ runAuthenticated, onOpenRadar }) {
  const { i18n: live } = useTranslation();
  const canvas = useRef(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [showName, setShowName] = useState(true);
  const [image, setImage] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const [person, map, attempts, banks] = await runAuthenticated((token) => Promise.all([profileApi.getProfile(token), skillsApi.getMap(token), skillsApi.quizAttempts(token), skillsApi.quizBanks(token)]));
    const [career] = await Promise.allSettled([runAuthenticated(careerProfileApi.getCareerProfile)]);
    return { name: [person.firstName, person.lastName].filter(Boolean).join(' '), role: career.status === 'fulfilled' ? roleTitle(career.value?.targetTitle) : '', skills: map.skills, banks, verified: verifiedSkills(attempts, map.skills, banks) };
  }, [runAuthenticated]);

  useEffect(() => {
    let active = true;
    load().then((result) => { if (active) setData(result); }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [load]);

  const verified = data?.verified;
  const hasCard = Boolean(verified?.length);
  useEffect(() => {
    if (!hasCard || !canvas.current) return undefined;
    let active = true;
    setImage(null);
    drawSkillCard(canvas.current, { name: showName ? data.name : '', role: data.role, skills: verified })
      .then((blob) => { if (active) setImage(blob); }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [hasCard, verified, data, showName, live.language]);

  const testable = useMemo(() => {
    if (!data) return [];
    const done = new Set(data.verified.map((item) => item.name));
    return data.skills.filter((skill) => skill.selected && !done.has(skill.name)).map((skill) => ({ skill, bank: courseFor(skill.name, data.banks) })).filter((item) => item.bank);
  }, [data]);

  const file = image && new File([image], FILE_NAME, { type: 'image/png' });
  const canShare = Boolean(file && navigator.canShare?.({ files: [file] }));

  function download() {
    const url = URL.createObjectURL(image);
    const link = document.createElement('a');
    link.href = url; link.download = FILE_NAME; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage(L('Kart indirildi. LinkedIn’e veya mesajlarına ekleyebilirsin.', 'Card downloaded. You can add it to LinkedIn or a message.'));
  }
  async function share() {
    try { await navigator.share({ files: [file] }); } catch (failure) { if (failure.name !== 'AbortError') download(); }
  }

  if (error) return <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8"><p role="alert" className="rounded-md bg-danger-bg p-4 text-base text-danger">{error}</p></main>;
  if (!data) return <main className="mx-auto max-w-5xl px-5 py-10 text-lg text-muted sm:px-8">{L('Kartın hazırlanıyor...', 'Preparing your card...')}</main>;

  const tests = testable.length > 0 && <section aria-labelledby="card-tests" className={hasCard ? 'mt-10' : 'mt-8 max-w-2xl'}>
    <h2 id="card-tests" className="text-xl font-semibold text-ink">{hasCard ? L('Karta beceri ekle', 'Add a skill to your card') : L('Bir testle başla', 'Start with a test')}</h2>
    <p className="mt-1 text-base leading-7 text-muted">{L('8 soruda 6 doğru yaparsan beceri kartında görünür.', 'Get 6 of 8 questions right and the skill appears on your card.')}</p>
    <ul className="mt-3 border-t border-line-strong">{testable.map(({ skill, bank }) => <li key={skill.id} className="border-b border-line-strong"><button type="button" onClick={() => setQuiz({ skill, bankId: bank.id })} className="group flex min-h-14 w-full items-center justify-between gap-4 py-2 text-left text-lg font-semibold text-ink"><span className="underline-offset-4 group-hover:underline">{i18n.t(skill.name)}</span><span className="inline-flex items-center gap-1.5 text-base text-link">{L('Testi çöz', 'Take the test')}<ArrowRight size={18} aria-hidden="true" /></span></button></li>)}</ul>
  </section>;
  const radar = <button type="button" onClick={onOpenRadar} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-md border border-line-strong bg-surface px-5 text-base font-semibold text-ink hover:bg-wash">{L('Hangi beceriyi öğrenmeliyim?', 'Which skill should I learn?')}<ArrowRight size={18} aria-hidden="true" /></button>;

  return <main className="mx-auto max-w-6xl px-5 py-8 sm:px-8 md:py-12">
    {!hasCard ? <div className="page-in">
      <h1 className="max-w-[18ch] font-display text-4xl font-semibold leading-[1.05] text-ink sm:text-5xl">{L('Bildiklerini kanıtla, kartın hazır olsun.', 'Prove what you know and get your card.')}</h1>
      <p className="mt-4 max-w-[54ch] text-lg leading-8 text-muted">{L('Kartta yalnızca testini geçtiğin beceriler görünür. Henüz geçtiğin bir beceri testi yok.', 'The card only shows skills you passed a test for. You have not passed one yet.')}</p>
      {tests || <p className="mt-6 max-w-[54ch] text-base leading-7 text-ink">{L('Kayıtlı becerilerin için henüz testimiz yok. Sana uygun dersi bulmak için eksiklerine bak.', 'We do not have tests for your saved skills yet. Look at your gaps to find a lesson.')}</p>}{radar}
    </div> : <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:gap-16">
      <canvas ref={canvas} width={CARD.width} height={CARD.height} role="img" aria-label={L(`Beceri kartı. ${showName ? `${data.name}. ` : ''}Hedef: ${data.role || 'belirtilmedi'}. Doğrulanan beceriler: ${verified.map((item) => i18n.t(item.name)).join(', ')}.`, `Skill card. ${showName ? `${data.name}. ` : ''}Goal: ${data.role || 'not set'}. Verified skills: ${verified.map((item) => i18n.t(item.name)).join(', ')}.`)} className="page-in mx-auto h-auto w-full max-w-[420px] rounded-lg" />
      <div>
        <h1 className="max-w-[16ch] font-display text-4xl font-semibold leading-[1.05] text-ink sm:text-5xl">{L('Becerilerini göster.', 'Show your skills.')}</h1>
        <p className="mt-4 max-w-[50ch] text-lg leading-8 text-muted">{L('Kartını LinkedIn’de ya da mesajla paylaş.', 'Share your card on LinkedIn or in a message.')}</p>
        <label className="mt-6 flex min-h-12 cursor-pointer items-center gap-3 text-lg text-ink"><input type="checkbox" checked={showName} onChange={(event) => setShowName(event.target.checked)} className="size-6 accent-[var(--color-ink)]" />{L('Kartta adım görünsün', 'Show my name on the card')}</label>
        <div className="mt-4 flex flex-wrap gap-3">
          {canShare && <button type="button" onClick={share} className="inline-flex min-h-14 items-center gap-2 rounded-md bg-ink px-6 text-lg font-semibold text-white hover:bg-ink-hover"><Share2 size={20} aria-hidden="true" />{L('Kartı paylaş', 'Share the card')}</button>}
          <button type="button" disabled={!image} onClick={download} className={`inline-flex min-h-14 items-center gap-2 rounded-md px-6 text-lg font-semibold disabled:opacity-50 ${canShare ? 'border border-line-strong bg-surface text-ink hover:bg-wash' : 'bg-ink text-white hover:bg-ink-hover'}`}><Download size={20} aria-hidden="true" />{L('Görseli indir', 'Download image')}</button>
        </div>
        {message && <p role="status" className="mt-4 flex items-center gap-2 text-base font-semibold text-ok"><Check size={18} className="shrink-0" aria-hidden="true" />{message}</p>}
        <p className="mt-5 max-w-[54ch] text-base leading-7 text-muted">{L('Yalnızca testini geçtiğin beceriler görünür. Eksiklerin, e-postan ve telefonun karta eklenmez. Kart sen paylaşmadıkça kimseye gösterilmez.', 'Only skills you passed a test for appear. Your gaps, email and phone are never added. Nobody sees the card unless you share it.')}</p>
        {tests}{radar}
      </div>
    </div>}
    {quiz && <SkillQuizModal skill={quiz.skill} bankId={quiz.bankId} runAuthenticated={runAuthenticated} onClose={() => setQuiz(null)} onPassed={async () => setData(await load())} />}
  </main>;
}
