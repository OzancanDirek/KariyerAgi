import { useMemo, useRef, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Check, ChevronDown, List, Network, Plus, X } from 'lucide-react';
import { catalogName, searchKey } from '../../shared/i18n/catalogName.js';
import { fieldMessage } from '../../shared/forms/validationMessages.js';
import { CustomCareerSetup } from '../learning/CustomCareerSetup.jsx';
import { skillsToLearn } from '../learning/learningModel.js';
import { useLearningPath } from '../learning/useLearningPath.js';
import { TargetRolePicker } from '../roadmap/TargetRolePicker.jsx';
import { SkillCatalogModal } from './SkillCatalogModal.jsx';
import { SkillGraph } from './SkillGraph.jsx';
import { SkillQuizModal } from './SkillQuizModal.jsx';
import { skillsApi } from './skillsApi.js';

const primary = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:opacity-50';
const outline = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface px-4 text-base font-semibold text-ink hover:bg-wash disabled:opacity-50';

/** Becerilerim: neyin var, neyi öğrenmelisin, sırada ne var. Her beceri kendi öğrenme sayfasına açılır. */
export function SkillMapScreen({ runAuthenticated, roleId, onSelectRole, onOpenSkill, onOpenPlan, startCustom = false }) {
  const { i18n, t } = useTranslation();
  const en = i18n.language === 'en';
  const L = (tr, english) => (en ? english : tr);
  const path = useLearningPath(runAuthenticated, roleId);
  const { roadmap, map, skills, setCore } = path;
  const [error, setError] = useState('');
  const [customFailure, setCustomFailure] = useState(null);
  const [settingUp, setSettingUp] = useState(startCustom);
  // İşlemi süren becerilerin kimlikleri; diğer beceriler kullanılmaya devam eder.
  const [pending, setPending] = useState(() => new Set());
  const pendingIds = useRef(new Set());
  const refreshTimer = useRef(null);
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [quizFor, setQuizFor] = useState(null);
  const [suggestion, setSuggestion] = useState(null);
  const [suggestionCategoryId, setSuggestionCategoryId] = useState('');
  const [view, setView] = useState('list');
  const [notice, setNotice] = useState('');
  useEffect(() => () => clearTimeout(refreshTimer.current), []);

  function setBusy(id, on) {
    if (on) pendingIds.current.add(id); else pendingIds.current.delete(id);
    setPending(new Set(pendingIds.current));
  }

  // Liste yalnız işlemler bitince ve arka planda bir kez yenilenir (seçim kimliği ve CV önerileri için).
  function refreshSoon() {
    clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => { if (pendingIds.current.size === 0) path.reload(); else refreshSoon(); }, 600);
  }

  function changeSkill(skill, changes) {
    setCore((current) => ({
      map: { ...current.map,
        skills: current.map.skills.map((item) => (item.id === skill.id ? { ...item, ...changes } : item)),
        unmatchedCvSkills: skill.unmatched ? current.map.unmatchedCvSkills.filter((name) => name !== skill.name) : current.map.unmatchedCvSkills },
      roadmap: { ...current.roadmap, skills: current.roadmap.skills.map((item) => ((item.catalogSkillId ?? item.id) === skill.id || searchKey(item.name) === searchKey(skill.name) ? { ...item, ...('selected' in changes ? { selected: changes.selected } : {}) } : item)) },
    }));
  }

  /* skill: katalog kaydı biçiminde { id, name, nameEn, selectionId, unmatched } */
  async function perform(skill, action) {
    if (pendingIds.current.has(skill.id)) return;
    setNotice('');
    if (action === 'add') {
      const bank = path.banks.find((item) => !item.practice && searchKey(item.skillName) === searchKey(skill.name));
      const passed = path.attempts.some((item) => item.sinav_turu === 'skill_gate' && item.gecti_mi && item.beceri_id === skill.id);
      if (bank && !passed) { setQuizFor({ skill, bankId: bank.id }); setCatalogOpen(false); return; }
      if (skill.unmatched) { setSuggestion(skill); setSuggestionCategoryId(''); setError(''); return; }
    }
    // Yeni eklenen becerinin seçim kimliği liste yenilenince gelir.
    if (action === 'remove' && !skill.selectionId) { refreshSoon(); return; }

    const previous = { map, roadmap };
    setError('');
    setBusy(skill.id, true);
    changeSkill(skill, action === 'add' ? { selected: true } : action === 'remove' ? { selected: false, selectionId: null } : { suggestedFromCv: false });
    try {
      await runAuthenticated((token) => {
        if (action === 'dismiss') return skillsApi.dismiss(token, skill.unmatched ? { name: skill.name } : { skillId: skill.id });
        if (action === 'remove') return skillsApi.remove(token, skill.selectionId);
        return skillsApi.add(token, skill.id);
      });
      setNotice(action === 'add' ? L(`${catalogName(skill)} becerilerine eklendi.`, `${catalogName(skill)} was added to your skills.`) : action === 'remove' ? L(`${catalogName(skill)} becerilerinden çıkarıldı.`, `${catalogName(skill)} was removed from your skills.`) : '');
    } catch (failure) {
      const before = previous.map.skills.find((item) => item.id === skill.id);
      setCore((current) => ({
        map: { ...current.map, skills: before ? current.map.skills.map((item) => (item.id === skill.id ? before : item)) : current.map.skills,
          unmatchedCvSkills: skill.unmatched ? [...current.map.unmatchedCvSkills, skill.name] : current.map.unmatchedCvSkills },
        roadmap: { ...current.roadmap, skills: current.roadmap.skills.map((item) => {
          const old = previous.roadmap.skills.find((entry) => entry.id === item.id);
          return old && ((item.catalogSkillId ?? item.id) === skill.id || searchKey(item.name) === searchKey(skill.name)) ? old : item;
        }) },
      }));
      setError(`${catalogName(skill)}: ${failure.message}`);
    } finally {
      setBusy(skill.id, false);
      refreshSoon();
    }
  }

  async function addNamedSkill(name, categoryId) {
    if (pendingIds.current.has('custom')) return false;
    if (!name || name.length > 80 || !categoryId) {
      setError(!categoryId ? i18n.t('Beceri alanını seç.') : fieldMessage(name ? 'tooLong' : 'required', 80));
      return false;
    }
    setBusy('custom', true); setError(''); setCustomFailure(null);
    try {
      await runAuthenticated((token) => skillsApi.addCustom(token, name, categoryId));
      setCore({ roadmap, map: await runAuthenticated((token) => skillsApi.getMap(token)) });
      return true;
    } catch (failure) { setError(failure.message); setCustomFailure(failure); return false; }
    finally { setBusy('custom', false); }
  }

  function changeTarget(nextRoleId) {
    setSettingUp(false);
    onSelectRole(nextRoleId);
    path.reload();
  }

  async function confirmSuggestion() {
    if (await addNamedSkill(suggestion.name, suggestionCategoryId)) { setSuggestion(null); setSuggestionCategoryId(''); }
  }

  function openCatalog() { setError(''); setCustomFailure(null); setCatalogOpen(true); }

  const catalog = useMemo(() => new Map((map?.skills ?? []).map((skill) => [skill.id, skill])), [map]);
  if (path.error && !roadmap) return <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8"><p role="alert" className="rounded-md bg-danger-bg p-4 text-base text-danger">{path.error} <button type="button" onClick={path.reload} className="ml-2 min-h-11 font-semibold underline">{t('Tekrar dene')}</button></p></main>;
  if (!roadmap) return <main className="mx-auto max-w-7xl px-5 py-10 text-lg text-muted sm:px-8" role="status">{L('Becerilerin yükleniyor...', 'Loading your skills...')}</main>;

  const row = (skill) => catalog.get(skill.skillId) ?? (map.skills.find((item) => searchKey(item.name) === searchKey(skill.name)) ?? { id: skill.key, name: skill.name, nameEn: skill.nameEn, unmatched: true });
  const role = roadmap.roles.find((item) => item.id === roadmap.roleId);
  const roleName = role ? catalogName(role) : roadmap.targetTitle;
  const learn = skillsToLearn(skills);
  const have = skills.filter((skill) => skill.selected).sort((a, b) => Number(b.inRole) - Number(a.inRole) || Number(b.verified) - Number(a.verified));
  const roleSkills = skills.filter((skill) => skill.inRole);
  const roleHave = roleSkills.filter((skill) => skill.selected).length;
  const fromCv = [...skills.filter((skill) => skill.suggestedFromCv && !skill.selected && !skill.inRole).map(row), ...map.unmatchedCvSkills.map((name) => ({ id: `cv:${name}`, name, unmatched: true }))];
  const first = learn[0];
  const noList = !roadmap.roleId && Boolean(roadmap.targetTitle);
  const showSetup = settingUp || noList;
  const shownBanks = new Set(skills.map((skill) => skill.bank?.id));
  const earlier = path.banks.filter((bank) => !shownBanks.has(bank.id) && path.attempts.some((item) => item.banka_kodu === bank.id));
  const graphSkills = view === 'map' ? [...map.skills.filter((skill) => skill.selected || skill.suggestedFromCv), ...map.unmatchedCvSkills.map((name) => ({ id: `cv:${name}`, name, unmatched: true, suggestedFromCv: true }))].map((skill) => ({ ...skill, label: skill.unmatched ? skill.name : catalogName(skill) })) : [];

  const why = (skill) => [
    skill.required ? L('Bu iş için temel', 'Essential for this job') : L('Seni öne çıkarır', 'Helps you stand out'),
    skill.jobIds.length > 0 && L(`${skill.jobIds.length} ilanda isteniyor`, `asked for in ${skill.jobIds.length} ${skill.jobIds.length === 1 ? 'listing' : 'listings'}`),
    skill.suggestedFromCv && L('CV’nde gördük', 'seen in your CV'),
  ].filter(Boolean).join(', ');

  return <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 md:py-12">
    <div className="page-in flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
      <div className="max-w-2xl"><h1 className="font-display text-4xl font-semibold leading-[1.05] text-ink sm:text-5xl">{roleSkills.length > 0 ? (learn.length ? L(`${learn.length} beceri kaldı.`, `${learn.length} ${learn.length === 1 ? 'skill' : 'skills'} to go.`) : L('Bütün beceriler tamam.', 'You have every skill.')) : L('Becerilerin', 'Your skills')}</h1>
        <p className="mt-4 max-w-[56ch] text-lg leading-8 text-muted">{roleSkills.length > 0 ? L(`${roleName} için gereken ${roleSkills.length} becerinin ${roleHave} tanesi sende var. Bir beceriye dokun, kaynakları ve testi aç.`, `You have ${roleHave} of the ${roleSkills.length} skills needed for ${roleName}. Tap a skill to open its resources and test.`) : L('Hedef mesleğini seç, hangi becerilerin eksik olduğunu gösterelim.', 'Choose your target profession and we will show which skills you are missing.')}</p></div>
      <TargetRolePicker roadmap={roadmap} runAuthenticated={runAuthenticated} onChanged={changeTarget} />
    </div>
    {roleSkills.length > 0 && <div className="mt-7 flex h-3 gap-1" aria-hidden="true">{[...roleSkills].sort((a, b) => Number(b.selected) - Number(a.selected)).map((skill) => <span key={skill.key} className={`flex-1 rounded-sm ${skill.selected ? 'bg-ok' : 'bg-line'}`} />)}</div>}
    {error && !catalogOpen && !suggestion && <p role="alert" className="mt-6 rounded-md bg-danger-bg p-4 text-base text-danger">{error}</p>}
    <p role="status" aria-live="polite" className={notice ? 'mt-6 flex items-center gap-2 rounded-md bg-ok-bg px-4 py-3 text-base font-semibold text-ok' : 'sr-only'}>{notice && <Check size={19} className="shrink-0" aria-hidden="true" />}{notice}</p>

    {showSetup && <CustomCareerSetup key={roadmap.targetTitle ?? ''} roadmap={roadmap} catalog={map.skills} runAuthenticated={runAuthenticated} onReady={changeTarget} onPickRole={(picked) => changeTarget(picked.id)} />}

    {learn.length > 0 && <section aria-labelledby="learn-title" className="mt-12">
      <button type="button" onClick={() => onOpenSkill(first)} className="group flex w-full flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-lg bg-ink p-6 text-left text-white hover:bg-ink-hover sm:p-8">
        <span className="min-w-0"><span className="block text-base text-white/80">{L('Önce bunu öğren', 'Learn this first')}</span><span className="mt-1 block font-display text-3xl font-semibold leading-tight [overflow-wrap:anywhere] sm:text-4xl">{catalogName(first)}</span><span className="mt-2 block text-base text-white/80">{why(first)}</span></span>
        <span className="inline-flex min-h-14 items-center gap-2 rounded-md bg-white px-5 text-lg font-semibold text-ink">{L('Öğrenmeye başla', 'Start learning')}<ArrowRight size={20} aria-hidden="true" /></span>
      </button>
      <div className="mt-10 flex flex-wrap items-end justify-between gap-3"><h2 id="learn-title" className="font-display text-3xl font-semibold text-ink">{L('Öğrenmen gerekenler', 'Still to learn')}</h2><button type="button" onClick={onOpenPlan} className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-link underline underline-offset-4 hover:text-ink">{L('Haftalık plana böl', 'Turn into a weekly plan')}<ArrowRight size={18} aria-hidden="true" /></button></div>
      <ul className="mt-4 border-t border-line-strong">{learn.map((skill) => {
        const entry = row(skill);
        const extras = [skill.resources.length > 0 && L(`${skill.resources.length} seçilmiş kaynak`, `${skill.resources.length} picked ${skill.resources.length === 1 ? 'resource' : 'resources'}`), skill.bank && L('ders ve test hazır', 'lesson and test ready')].filter(Boolean).join(', ');
        return <li key={skill.key} className="grid items-center gap-x-5 border-b border-line-strong sm:grid-cols-[minmax(0,1fr)_auto]">
          <button type="button" onClick={() => onOpenSkill(skill)} className="group flex min-h-[4.5rem] min-w-0 items-center gap-4 py-3.5 text-left"><span className="min-w-0 flex-1"><span className="block text-xl font-semibold text-ink underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">{catalogName(skill)}</span><span className="block text-base text-muted">{why(skill)}{extras && `. ${extras.charAt(0).toLocaleUpperCase(en ? 'en' : 'tr')}${extras.slice(1)}.`}</span></span><ArrowRight size={20} className="shrink-0 text-muted group-hover:text-ink" aria-hidden="true" /></button>
          <button type="button" disabled={pending.has(entry.id)} onClick={() => perform(entry, 'add')} aria-label={L(`${catalogName(skill)} bende var`, `I already have ${catalogName(skill)}`)} className={`${outline} mb-4 justify-self-start sm:mb-0`}><Check size={18} aria-hidden="true" />{L('Bende var', 'I have it')}</button>
        </li>;
      })}</ul>
    </section>}

    {fromCv.length > 0 && <section aria-labelledby="cv-title" className="mt-14 rounded-lg bg-wash p-5 sm:p-7">
      <h2 id="cv-title" className="font-display text-2xl font-semibold text-ink">{L('CV’nde bunları gördük', 'We saw these in your CV')}</h2><p className="mt-1 text-base text-muted">{L('Doğruysa ekle, değilse gizle.', 'Add the right ones, hide the rest.')}</p>
      <ul className="mt-4 divide-y divide-line-strong border-y border-line-strong">{fromCv.map((skill) => <li key={skill.id} className="flex flex-wrap items-center gap-3 py-3"><span className="min-w-0 flex-1 basis-40 text-lg font-semibold text-ink [overflow-wrap:anywhere]">{skill.unmatched ? skill.name : catalogName(skill)}</span><button type="button" disabled={pending.has(skill.id)} onClick={() => perform(skill, 'add')} className={outline}><Plus size={18} aria-hidden="true" />{t('Ekle')}</button><button type="button" disabled={pending.has(skill.id)} onClick={() => perform(skill, 'dismiss')} className="min-h-12 px-2 text-base font-semibold text-muted underline underline-offset-4 hover:text-ink">{L('Gizle', 'Hide')}</button></li>)}</ul>
    </section>}

    <section aria-labelledby="have-title" className="mt-14">
      <div className="flex flex-wrap items-end justify-between gap-4"><h2 id="have-title" className="font-display text-3xl font-semibold text-ink">{L('Sende olanlar', 'You already have')} <span className="font-sans text-xl font-normal text-muted">({have.length})</span></h2>
        <div className="flex flex-wrap gap-2.5">{have.length > 0 && <button type="button" onClick={() => setView(view === 'map' ? 'list' : 'map')} className={outline}>{view === 'map' ? <List size={18} aria-hidden="true" /> : <Network size={18} aria-hidden="true" />}{view === 'map' ? L('Liste olarak gör', 'Show as a list') : L('Ağaç olarak gör', 'Show as a tree')}</button>}<button type="button" onClick={openCatalog} className={primary}><Plus size={19} aria-hidden="true" />{t('Beceri ekle')}</button></div></div>
      {view === 'map' && graphSkills.length > 0 ? <div className="mt-5"><SkillGraph skills={graphSkills} categories={map.categories.map((category) => ({ ...category, label: catalogName(category) }))} onAdd={(skill) => perform(skill, 'add')} onRemove={(skill) => perform(skill, 'remove')} onDismiss={(skill) => perform(skill, 'dismiss')} pending={pending} /></div>
        : have.length > 0 ? <ul className="mt-5 grid gap-x-10 border-t border-line md:grid-cols-2">{have.map((skill) => {
          const entry = row(skill);
          return <li key={skill.key} className="flex items-center gap-2 border-b border-line"><button type="button" onClick={() => onOpenSkill(skill)} className="group flex min-h-14 min-w-0 flex-1 items-center gap-3 py-2 text-left"><span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-ok-bg text-ok" aria-hidden="true"><Check size={18} strokeWidth={2.6} /></span><span className="min-w-0"><span className="block text-lg font-semibold text-ink underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">{catalogName(skill)}</span>{skill.verified && <span className="block text-sm font-semibold text-ok">{L('Testle doğrulandı', 'Verified by a test')}</span>}</span></button><button type="button" disabled={pending.has(entry.id)} onClick={() => perform(entry, 'remove')} aria-label={L(`${catalogName(skill)} becerisini çıkar`, `Remove ${catalogName(skill)}`)} title={L('Çıkar', 'Remove')} className="inline-flex size-11 shrink-0 items-center justify-center rounded-md text-soft hover:bg-danger-bg hover:text-danger disabled:opacity-40"><X size={20} aria-hidden="true" /></button></li>;
        })}</ul> : <p className="mt-4 max-w-[54ch] text-lg leading-8 text-muted">{L('Henüz beceri eklemedin. Bildiklerini ekle; ilanlar ve planın ona göre hazırlansın.', 'You have not added any skills yet. Add what you know so jobs and your plan can follow it.')}</p>}
    </section>

    {earlier.length > 0 && <details className="group mt-12 border-t border-line-strong pt-3"><summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-base font-semibold text-ink [&::-webkit-details-marker]:hidden"><ChevronDown size={19} className="transition-transform group-open:rotate-180" aria-hidden="true" />{L(`Önceki hedeflerinden kalan test sonuçların (${earlier.length})`, `Test results from your earlier goals (${earlier.length})`)}</summary>
      <ul className="mt-2 divide-y divide-line border-y border-line">{earlier.map((bank) => <li key={bank.id}><button type="button" onClick={() => onOpenSkill({ skillId: map.skills.find((item) => searchKey(item.name) === searchKey(bank.skillName))?.id, name: bank.skillName })} className="group/row flex min-h-14 w-full items-center gap-4 text-left"><span className="min-w-0 flex-1 text-lg font-semibold text-ink underline-offset-4 group-hover/row:underline">{i18n.t(bank.skillName)}</span><ArrowRight size={19} className="text-muted" aria-hidden="true" /></button></li>)}</ul></details>}

    <SkillCatalogModal isOpen={catalogOpen} onClose={() => setCatalogOpen(false)} categories={map.categories} skills={map.skills} pending={pending} error={error} failure={customFailure} onAdd={(skill) => perform(skill, 'add')} onAddCustom={addNamedSkill} />
    {quizFor && <SkillQuizModal skill={quizFor.skill} bankId={quizFor.bankId} runAuthenticated={runAuthenticated} onClose={() => setQuizFor(null)} onPassed={async () => { await runAuthenticated((token) => skillsApi.add(token, quizFor.skill.id)); changeSkill(quizFor.skill, { selected: true }); refreshSoon(); }} />}
    {suggestion && <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 px-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSuggestion(null); }}><div role="dialog" aria-modal="true" aria-labelledby="skill-category-title" className="w-full max-w-md rounded-md border border-line-strong bg-surface p-6"><h2 id="skill-category-title" className="font-display text-xl font-semibold text-ink">{suggestion.name} {i18n.t('hangi alana ait?')}</h2>{error && <p role="alert" className="mt-4 rounded-md bg-danger-bg p-3 text-base text-danger">{error}</p>}<select autoFocus aria-label={i18n.t('Beceri alanı')} value={suggestionCategoryId} onChange={(event) => setSuggestionCategoryId(event.target.value)} className="mt-5 min-h-12 w-full rounded-md border border-line-strong bg-surface px-3 text-base text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink"><option value="">{i18n.t('Alan seç')}</option>{map.categories.map((category) => <option key={category.id} value={category.id}>{catalogName(category)}</option>)}</select><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setSuggestion(null)} className={outline}>{t('Vazgeç')}</button><button type="button" onClick={confirmSuggestion} disabled={!suggestionCategoryId || pending.has('custom')} className={primary}>{t('Becerilerime ekle')}</button></div></div></div>}
  </main>;
}
