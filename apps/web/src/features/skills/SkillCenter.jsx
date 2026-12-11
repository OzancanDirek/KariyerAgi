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
  return <section className="border-t-2 border-ink pt-4">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="font-display text-2xl font-semibold text-ink">{en ? 'Skill Center' : 'Beceri Merkezi'}</h2><p className="mt-1 text-base text-muted">{en ? 'Learn a topic, then test yourself.' : 'Önce konuyu öğren, sonra kendini test et.'}</p></div><p className="flex items-baseline gap-6 text-sm text-muted"><span><strong className="font-display text-2xl font-semibold text-ink">{passed.length}</strong> {en ? 'passed' : 'geçilen test'}</span><span><strong className="font-display text-2xl font-semibold text-ink">{streak}</strong> {en ? 'day streak' : 'günlük seri'}</span></p></div>
    {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    <ul className="mt-5 flex flex-wrap gap-2" aria-label={en ? 'Badges' : 'Rozetler'}>{badges.map(([earned, label]) => <li key={label} className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm font-semibold ${earned ? 'border-ok/40 bg-ok-bg text-ok' : 'border-line text-soft'}`}><span className={`size-2 ${earned ? 'bg-ok' : 'border border-line-strong'}`} aria-hidden="true" />{label}</li>)}</ul>
    {roleName && <div className="mt-6 border-l-2 border-accent pl-4"><p className="text-base font-semibold text-ink">{en ? `Courses for ${roleName}` : `${roleName} için dersler`}</p><p className="mt-1 max-w-[62ch] text-base text-muted">{relevantBanks.length ? (en ? `${relevantBanks.length} matching course${relevantBanks.length > 1 ? 's' : ''} available for this role.` : `Bu rolün becerileriyle eşleşen ${relevantBanks.length} ders var.`) : (en ? 'There is no prepared course for this role yet. Your roadmap and skill requirements are still available.' : 'Bu rol için henüz hazırlanmış ders yok. Yol haritan ve gerekli becerilerin kullanılabilir.')}</p>{otherBanks.length > 0 && <button type="button" onClick={() => setShowOtherBanks((value) => !value)} className="mt-3 min-h-11 rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-wash">{showOtherBanks ? (en ? 'Hide other courses' : 'Diğer dersleri gizle') : (en ? `Explore other courses (${otherBanks.length})` : `Diğer dersleri keşfet (${otherBanks.length})`)}</button>}</div>}
    <ul className="mt-6 divide-y divide-line border-y border-line">{visibleBanks.map((bank) => {
      const completed = new Set(attempts.filter((item) => item.banka_kodu === bank.id && item.sinav_turu === 'tutorial' && item.gecti_mi).map((item) => item.bolum_kodu));
      const isOpen = openBank?.id === bank.id;
      return <li key={bank.id} className="py-5">
        <div className="grid items-center gap-x-8 gap-y-3 md:grid-cols-[minmax(0,1fr)_220px_auto]">
          <div className="min-w-0"><h3 className="text-lg font-semibold text-ink">{bank.title?.[en ? 'en' : 'tr']}</h3><p className="mt-0.5 text-sm text-muted">{completed.size}/{bank.sections} {en ? 'lessons passed' : 'bölüm testi geçildi'}</p></div>
          <div className="h-2 overflow-hidden rounded-sm bg-wash" role="img" aria-label={`${completed.size}/${bank.sections}`}><div className="h-full bg-ok" style={{ width: `${Math.min(100, completed.size / bank.sections * 100)}%` }} /></div>
          <button type="button" aria-expanded={isOpen} onClick={() => open(bank)} className="min-h-11 rounded-md bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-hover">{isOpen ? (en ? 'Hide lessons' : 'Dersleri gizle') : (en ? 'Show lessons' : 'Dersleri göster')}</button>
        </div>
        {isOpen && <ol className="mt-4 divide-y divide-line border-t border-line">{openBank.sections?.map((section, index) => <li key={section.id}><button type="button" onClick={() => setQuiz({ id: bank.id, sectionId: section.id })} className="flex min-h-12 w-full items-center justify-between gap-4 px-1 py-3 text-left text-base text-ink hover:bg-wash"><span>{index + 1}. {section.title?.[en ? 'en' : 'tr'] ?? section.id}</span><span className={completed.has(section.id) ? 'font-semibold text-ok' : 'text-soft'}>{completed.has(section.id) ? '✓' : '→'}</span></button></li>)}</ol>}
      </li>;
    })}</ul>
    {quiz && <SkillQuizModal bankId={quiz.id} sectionId={quiz.sectionId} type="tutorial" runAuthenticated={runAuthenticated} onClose={() => setQuiz(null)} onPassed={refresh} />}
  </section>;
}
