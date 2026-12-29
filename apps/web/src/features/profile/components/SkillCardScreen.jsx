import { PathoraLoader } from '../../../shared/ui/loader/PathoraLoader.jsx';
import { roleTitle } from '../../../shared/i18n/catalogName.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Scene } from '../../../design/Scene.jsx';
import { Go, Ic } from '../../../design/icons.jsx';
import { More } from '../../../design/ui.jsx';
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

  if (error) return <main><p role="alert" className="msg bad">{error}</p></main>;
  if (!data) return <main><PathoraLoader message={i18n.t('Kartın hazırlanıyor…')} /></main>;

  const tests = testable.length > 0 && <section aria-labelledby="card-tests" className={hasCard ? 'card' : 'card sec0'}>
    <h2 id="card-tests">{hasCard ? L('Karta beceri ekle', 'Add a skill to your card') : L('Bir testle başla', 'Start with a test')}</h2>
    <p className="sub sm">{L('8 soruda 6 doğru yaparsan beceri kartında görünür.', 'Get 6 of 8 questions right and the skill appears on your card.')}</p>
    <ul className="list sec1">{testable.map(({ skill, bank }) => <li key={skill.id} className="srow"><button type="button" onClick={() => setQuiz({ skill, bankId: bank.id })}><b className="brk">{i18n.t(skill.name)}</b><span className="sm dim">{L('Testi çöz', 'Take the test')}</span></button><Ic n="next" s={18} /></li>)}</ul>
  </section>;
  const radarText = L('Hangi beceriyi öğrenmeliyim?', 'Which skill should I learn?');

  return <main className="in">
    {!hasCard ? <>
      <section className="card kart0"><Scene name="skills" eager n={10} state={{ lv: Array(10).fill(0) }} />
        <div className="stack"><h1>{L('Bildiklerini kanıtla, kartın hazır olsun.', 'Prove what you know and get your card.')}</h1>
          <p className="sub">{L('Kartta yalnızca testini geçtiğin beceriler görünür. Henüz geçtiğin bir beceri testi yok.', 'The card only shows skills you passed a test for. You have not passed one yet.')}</p>
          {!tests && <p className="sub">{L('Kayıtlı becerilerin için henüz testimiz yok. Sana uygun dersi bulmak için eksiklerine bak.', 'We do not have tests for your saved skills yet. Look at your gaps to find a lesson.')}</p>}
          <button type="button" onClick={onOpenRadar} className="btn a self">{radarText} <Go /></button></div></section>
      {tests}
    </> : <div className="split skcard">
      <canvas ref={canvas} width={CARD.width} height={CARD.height} role="img" aria-label={L(`Beceri kartı. ${showName ? `${data.name}. ` : ''}Hedef: ${data.role || 'belirtilmedi'}. Doğrulanan beceriler: ${verified.map((item) => i18n.t(item.name)).join(', ')}.`, `Skill card. ${showName ? `${data.name}. ` : ''}Goal: ${data.role || 'not set'}. Verified skills: ${verified.map((item) => i18n.t(item.name)).join(', ')}.`)} />
      <div className="stack g18">
        <div className="stack"><h1>{L('Becerilerini göster.', 'Show your skills.')}</h1><p className="sub">{L('Kartını LinkedIn’de ya da mesajla paylaş.', 'Share your card on LinkedIn or in a message.')}</p></div>
        <label className="ck"><input type="checkbox" checked={showName} onChange={(event) => setShowName(event.target.checked)} /><span>{L('Kartta adım görünsün', 'Show my name on the card')}</span></label>
        <div className="row wrap">{canShare && <button type="button" onClick={share} className="btn a">{L('Kartı paylaş', 'Share the card')} <Go /></button>}<button type="button" disabled={!image} onClick={download} className={`btn ${canShare ? 'g' : 'a'}`}><Ic n="load" s={20} />{L('Görseli indir', 'Download image')}</button></div>
        {message && <p role="status" className="msg ok">{message}</p>}
        <p className="sm dim">{L('Yalnızca testini geçtiğin beceriler görünür. Eksiklerin, e-postan ve telefonun karta eklenmez. Kart sen paylaşmadıkça kimseye gösterilmez.', 'Only skills you passed a test for appear. Your gaps, email and phone are never added. Nobody sees the card unless you share it.')}</p>
        <p><More onClick={onOpenRadar}>{radarText}</More></p>
        {tests}
      </div>
    </div>}
    {quiz && <SkillQuizModal skill={quiz.skill} bankId={quiz.bankId} runAuthenticated={runAuthenticated} onClose={() => setQuiz(null)} onPassed={async () => setData(await load())} />}
  </main>;
}
