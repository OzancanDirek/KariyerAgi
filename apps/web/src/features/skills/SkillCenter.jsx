import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { skillsApi } from './skillsApi.js';
import { SkillQuizModal } from './SkillQuizModal.jsx';

export function SkillCenter({ runAuthenticated, roleName, roleSkills }) {
  const { i18n } = useTranslation();
  const en = i18n.language === 'en';
  const [banks, setBanks] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [quiz, setQuiz] = useState(null);
  const [openBank, setOpenBank] = useState(null);
  const [error, setError] = useState('');
  const [showOtherBanks, setShowOtherBanks] = useState(false);
  async function refresh() {
    const [nextBanks, nextAttempts] = await runAuthenticated((token) => Promise.all([skillsApi.quizBanks(token), skillsApi.quizAttempts(token)]));
    setBanks(nextBanks); setAttempts(nextAttempts);
  }
  useEffect(() => { refresh().catch((failure) => setError(failure.message)); }, [runAuthenticated]);
  async function open(bank) {
    setError('');
    try {
      const detail = await runAuthenticated((token) => skillsApi.quizBank(token, bank.id));
      setOpenBank((current) => current?.id === bank.id ? null : detail);
    } catch (failure) { setError(failure.message); }
  }
  const passed = attempts.filter((item) => item.sinav_turu === 'tutorial' && item.gecti_mi);
  const dates = new Set(passed.map((item) => new Date(item.olusturma_tarihi).toISOString().slice(0, 10)));
  let streak = 0;
  for (let day = 0; day < 365; day++) {
    const date = new Date(); date.setDate(date.getDate() - day);
    if (!dates.has(date.toISOString().slice(0, 10))) { if (day === 0) continue; break; }
    streak++;
  }
  const weekStart = (value) => { const day = new Date(value); day.setUTCHours(0, 0, 0, 0); day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7)); return day.toISOString().slice(0, 10); };
  const passedWeeks = new Set(passed.map((item) => weekStart(item.olusturma_tarihi)));
  let weeklyStreak = 0;
  for (let week = 0; week < 53; week++) {
    const date = new Date(); date.setUTCDate(date.getUTCDate() - 7 * week);
    if (!passedWeeks.has(weekStart(date))) { if (week === 0) continue; break; }
    weeklyStreak++;
  }
  const completedSections = new Set(passed.map((item) => `${item.banka_kodu}:${item.bolum_kodu}`));
  const completedBanks = banks.filter((bank) => [...completedSections].filter((key) => key.startsWith(`${bank.id}:`)).length >= bank.sections).length;
  const badges = [
    [passed.length > 0, en ? 'First test' : 'İlk test'],
    [completedSections.size >= 5, en ? '5 levels passed' : '5 seviye geçildi'],
    [completedBanks > 0, en ? 'Skill completed' : 'Beceri tamamlandı'],
    [weeklyStreak >= 3, en ? '3-week streak' : '3 haftalık seri'],
  ];
  const skillNames = new Set((roleSkills ?? []).map((skill) => skill.name?.trim().toLocaleLowerCase('tr-TR')));
  const relevantBanks = banks.filter((bank) => skillNames.has(bank.skillName?.trim().toLocaleLowerCase('tr-TR')));
  const otherBanks = banks.filter((bank) => !relevantBanks.includes(bank));
  const visibleBanks = roleName && !showOtherBanks ? relevantBanks : banks;
  return <section className="rounded-3xl border border-[#DCE5EE] bg-white p-6 sm:p-8">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-bold text-[#243B64]">{en ? 'Skill Center' : 'Beceri Merkezi'}</h2><p className="mt-1 text-sm text-[#65748B]">{en ? 'Learn a topic, then test yourself.' : 'Önce konuyu öğren, sonra kendini test et.'}</p></div><div className="flex gap-2"><span className="rounded-full bg-[#EDF8F5] px-3 py-1 text-xs font-semibold text-[#287F72]">{passed.length} {en ? 'passed' : 'geçilen test'}</span><span className="rounded-full bg-[#FFF4DB] px-3 py-1 text-xs font-semibold text-[#926419]">{streak} {en ? 'day streak' : 'günlük seri'}</span></div></div>
    {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    <div className="mt-4 flex flex-wrap gap-2" aria-label={en ? 'Badges' : 'Rozetler'}>{badges.map(([earned, label]) => <span key={label} className={`rounded-full border px-3 py-1 text-xs font-semibold ${earned ? 'border-[#B9E5D6] bg-[#EDF8F5] text-[#287F72]' : 'border-[#E3E8EE] bg-[#F7F9FB] text-[#9AA6B5]'}`}>{earned ? '★ ' : '☆ '}{label}</span>)}</div>
    {roleName && <div className="mt-5 rounded-2xl border border-[#DCE9E4] bg-[#F5FAF8] p-4"><p className="font-semibold text-[#243B64]">{en ? `Courses for ${roleName}` : `${roleName} için dersler`}</p><p className="mt-1 text-sm text-[#65748B]">{relevantBanks.length ? (en ? `${relevantBanks.length} matching course${relevantBanks.length > 1 ? 's' : ''} available for this role.` : `Bu rolün becerileriyle eşleşen ${relevantBanks.length} ders var.`) : (en ? 'There is no prepared course for this role yet. Your roadmap and skill requirements are still available.' : 'Bu rol için henüz hazırlanmış ders yok. Yol haritan ve gerekli becerilerin kullanılabilir.')}</p>{otherBanks.length > 0 && <button type="button" onClick={() => setShowOtherBanks((value) => !value)} className="mt-3 rounded-lg border border-[#B7D8D1] bg-white px-3 py-2 text-sm font-semibold text-[#287F72]">{showOtherBanks ? (en ? 'Hide other courses' : 'Diğer dersleri gizle') : (en ? `Explore other courses (${otherBanks.length})` : `Diğer dersleri keşfet (${otherBanks.length})`)}</button>}</div>}
    <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{visibleBanks.map((bank) => {
      const completed = new Set(attempts.filter((item) => item.banka_kodu === bank.id && item.sinav_turu === 'tutorial' && item.gecti_mi).map((item) => item.bolum_kodu));
      return <article key={bank.id} className="rounded-2xl border border-[#DCE5EE] p-4"><h3 className="font-bold text-[#243B64]">{bank.title?.[en ? 'en' : 'tr']}</h3><p className="mt-1 text-xs text-[#65748B]">{completed.size}/{bank.sections} {en ? 'lessons passed' : 'bölüm testi geçildi'}</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-[#E9EFF4]"><div className="h-full bg-[#2C9B89]" style={{ width: `${Math.min(100, completed.size / bank.sections * 100)}%` }} /></div><button type="button" onClick={() => open(bank)} className="mt-3 rounded-xl bg-[#243B64] px-3 py-2 text-sm font-semibold text-white">{openBank?.id === bank.id ? (en ? 'Hide lessons' : 'Dersleri gizle') : (en ? 'Show lessons' : 'Dersleri göster')}</button>{openBank?.id === bank.id && <div className="mt-3 space-y-2">{openBank.sections?.map((section, index) => <button type="button" key={section.id} onClick={() => setQuiz({ id: bank.id, sectionId: section.id })} className="flex w-full items-center justify-between rounded-xl border border-[#DCE5EE] px-3 py-2 text-left text-sm text-[#243B64]"><span>{index + 1}. {section.title?.[en ? 'en' : 'tr'] ?? section.id}</span><span className="text-[#287F72]">{completed.has(section.id) ? '✓' : '→'}</span></button>)}</div>}</article>;
    })}</div>
    {quiz && <SkillQuizModal bankId={quiz.id} sectionId={quiz.sectionId} type="tutorial" runAuthenticated={runAuthenticated} onClose={() => setQuiz(null)} onPassed={refresh} />}
  </section>;
}
