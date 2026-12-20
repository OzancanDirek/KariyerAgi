import { RoleOptions } from '../roadmap/RoleOptions.jsx';
import i18n from '../../i18n.js';
import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { SkillCatalogModal } from './SkillCatalogModal.jsx';
import { SkillGraph } from './SkillGraph.jsx';
import { SkillCenter } from './SkillCenter.jsx';
import { SkillQuizModal } from './SkillQuizModal.jsx';
import { skillsApi } from './skillsApi.js';
import { roadmapApi } from '../roadmap/roadmapApi.js';

const views = [
  ['all', 'Tüm harita'],
  ['saved', 'Kaydettiklerim'],
  ['cv', 'CV keşifleri'],
  ['role', 'Hedef rol'],
];

export function SkillMapScreen({ runAuthenticated, roleId, onSelectRole }) {
  const { t } = useTranslation();
  const [map, setMap] = useState(null);
  const [roadmap, setRoadmap] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [quizBanks, setQuizBanks] = useState([]);
  const [passedSkillIds, setPassedSkillIds] = useState(new Set());
  const [skillToQuiz, setSkillToQuiz] = useState(null);
  const [suggestionToAdd, setSuggestionToAdd] = useState(null);
  const [suggestionCategoryId, setSuggestionCategoryId] = useState('');
  const [view, setView] = useState(roleId ? 'role' : 'all');
  const requestVersion = useRef(0);
  const mutationInProgress = useRef(false);

  async function load() {
    const version = ++requestVersion.current;
    try {
      setError('');
      const result = await runAuthenticated((token) => skillsApi.getMap(token));
      if (version === requestVersion.current) {
        setMap(result);
      }
    } catch (failure) {
      if (version === requestVersion.current) {
        setError(failure.message);
      }
    }
  }

  useEffect(() => { load(); }, []);
  useEffect(() => {
    let active = true;
    Promise.all([
      runAuthenticated((token) => skillsApi.quizBanks(token)),
      runAuthenticated((token) => skillsApi.quizAttempts(token)),
    ]).then(([banks, attempts]) => {
      if (active) { setQuizBanks(banks); setPassedSkillIds(new Set(attempts.filter((attempt) => attempt.sinav_turu === 'skill_gate' && attempt.gecti_mi).map((attempt) => attempt.beceri_id))); }
    }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [runAuthenticated]);

  useEffect(() => {
    let active = true;
    setRoadmap(null);
    runAuthenticated((token) => roadmapApi.get(token, roleId)).then((result) => {
      if (active) setRoadmap(result);
    }).catch((failure) => {
      if (active) setError(failure.message);
    });
    return () => { active = false; };
  }, [roleId, runAuthenticated]);

  async function perform(skill, action) {
    const bank = action === 'add' && quizBanks.find((item) => item.skillName?.toLocaleLowerCase('tr-TR') === skill.name?.toLocaleLowerCase('tr-TR'));
    if (bank && !passedSkillIds.has(skill.id)) {
      setSkillToQuiz({ skill, bankId: bank.id });
      setCatalogOpen(false);
      return;
    }
    if (action === 'add' && skill.unmatched) {
      setSuggestionToAdd(skill);
      setSuggestionCategoryId('');
      setError('');
      return;
    }
    if (mutationInProgress.current) {
      return;
    }

    mutationInProgress.current = true;
    setBusy(skill.id);
    try {
      await runAuthenticated((token) => {
        if (action === 'dismiss') return skillsApi.dismiss(token, skill.unmatched ? { name: skill.name } : { skillId: skill.id });
        if (action === 'remove') return skillsApi.remove(token, skill.selectionId);
        return skillsApi.add(token, skill.id);
      });
      await load();
    } catch (failure) {
      setError(failure.message);
      return true;
    } finally {
      mutationInProgress.current = false;
      setBusy('');
    }
  }

  async function addNamedSkill(name, categoryId) {
    if (mutationInProgress.current) {
      return false;
    }
    if (!name || name.length > 80) {
      setError('Beceri adı 1 ile 80 karakter arasında olmalıdır.');
      return false;
    }
    if (!categoryId) {
      setError('Beceri alanını seç.');
      return false;
    }

    mutationInProgress.current = true;
    setBusy('custom');
    try {
      setError('');
      await runAuthenticated((token) => skillsApi.addCustom(token, name, categoryId));
      await load();
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    } finally {
      mutationInProgress.current = false;
      setBusy('');
    }
  }

  async function confirmSuggestion() {
    if (await addNamedSkill(suggestionToAdd.name, suggestionCategoryId)) {
      setSuggestionToAdd(null);
      setSuggestionCategoryId('');
    }
  }

  const savedCount = map?.skills.filter((skill) => skill.selected).length || 0;
  const graphSkills = useMemo(() => {
    if (!map) return [];
    const catalogSkills = map.skills.filter((skill) => skill.selected || skill.suggestedFromCv);
    const cvOnly = map.unmatchedCvSkills.map((name) => ({ id: `cv:${name}`, name, selected: false, suggestedFromCv: true, unmatched: true }));
    const all = [...catalogSkills, ...cvOnly];
    if (view === 'saved') return all.filter((skill) => skill.selected);
    if (view === 'cv') return all.filter((skill) => skill.suggestedFromCv && !skill.selected);
    if (view === 'role') {
      const requirements = new Map(roadmap?.skills.map((skill) => [skill.id, skill]) ?? []);
      return map.skills.filter((skill) => requirements.has(skill.id)).map((skill) => ({ ...skill, required: requirements.get(skill.id).required }));
    }
    return all;
  }, [map, view, roadmap]);
  const cvCount = map ? map.skills.filter((skill) => skill.suggestedFromCv && !skill.selected).length + map.unmatchedCvSkills.length : 0;
  const shownCategoryCount = new Set(graphSkills.filter((skill) => !skill.unmatched).map((skill) => skill.categoryId || 'other')).size;

  return <main className="mx-auto max-w-7xl space-y-14 px-5 py-10 sm:px-8 md:py-16">
    <section className="page-in">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl"><h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{t("Becerilerin")} {t('bir arada.')}</h1><p className="mt-4 max-w-[56ch] text-base leading-7 text-muted">{i18n.t("Kaydettiğin ve CV’nden keşfedilen becerileri alanlarına ayrılmış dallarda gör. Kartlardaki düğmelerle beceri ekle veya kaldır; ağacını kendine göre büyüt.")}</p></div>
        <button type="button" onClick={() => setCatalogOpen(true)} className="inline-flex min-h-11 items-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover"><Plus size={18} aria-hidden="true" />{t('Beceri ekle')}</button>
      </div>
      <dl className="mt-8 grid grid-cols-3 divide-x divide-line border-y border-line">{[[savedCount, i18n.language === "en" && savedCount === 1 ? "saved skill" : t("kayıtlı beceri")], [cvCount, i18n.language === "en" && cvCount === 1 ? "CV discovery" : t("CV keşfi")], [shownCategoryCount, i18n.language === "en" && shownCategoryCount === 1 ? "skill area" : t("beceri alanı")]].map(([value, label], index) => <div key={index} className="px-4 py-5 first:pl-0 sm:px-8 sm:first:pl-0"><dd className="font-display text-4xl font-semibold text-ink">{value}</dd><dt className="mt-1 text-sm text-muted">{label}</dt></div>)}</dl>
    </section>

    {error && <p role="alert" className="rounded-md border border-danger/40 bg-danger-bg p-4 text-sm text-danger">{error}</p>}
    {!map && !error && <p role="status" className="text-base text-muted">{t("Beceri haritan yükleniyor...")}</p>}
    {map && <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-t-2 border-ink pt-4"><div><h2 className="font-display text-2xl font-semibold text-ink">{t("Haritanı keşfet")}</h2><p className="mt-1 text-sm text-muted">{i18n.t("CV’den gelen beceriler öneridir; kayıtlı becerilerin ayrı işaretlenir.")}</p></div><div className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line-strong bg-line-strong sm:grid-cols-4">{views.map(([key, label]) => <button key={key} type="button" onClick={() => setView(key)} aria-pressed={view === key} className={`min-h-11 px-4 text-sm font-semibold transition-colors ${view === key ? 'bg-ink text-white' : 'bg-surface text-ink hover:bg-wash'}`}>{t(label)}</button>)}</div></div>
      {roadmap && <div className="flex flex-wrap items-center gap-x-4 gap-y-2"><label htmlFor="skill-map-role" className="text-sm font-semibold text-ink">{t("İncelenen rol")}</label><select id="skill-map-role" value={roadmap.roleId ?? ''} onChange={(event) => { onSelectRole(event.target.value); setView('role'); }} className="min-h-11 min-w-56 rounded-md border border-line-strong bg-surface px-3 text-base text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink"><option value="" disabled>{i18n.t("Rol seç")}</option><RoleOptions roles={roadmap.roles} /></select><span className="max-w-[60ch] text-sm text-muted">{i18n.t("Hedef rol görünümünde bu rolün gerekli becerileri gösterilir. Kayıtlı becerilerin tüm rollerde seninle kalır.")}</span></div>}
      {graphSkills.length === 0 ? <div className="border-y border-line py-12"><h3 className="font-display text-xl font-semibold text-ink">{t("Bu görünümde henüz beceri yok")}</h3><p className="mt-2 max-w-[56ch] text-base text-muted">{i18n.t("Katalogdan bir beceri ekleyerek kendi ağacını oluşturmaya başlayabilirsin.")}</p><button type="button" onClick={() => setCatalogOpen(true)} className="mt-5 min-h-11 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover">{t("Beceri seç")}</button></div> : <SkillGraph skills={graphSkills} categories={map.categories} onAdd={(skill) => perform(skill, 'add')} onRemove={(skill) => perform(skill, 'remove')} onDismiss={(skill) => perform(skill, 'dismiss')} busyId={busy} />}
    </section>}

    <SkillCenter runAuthenticated={runAuthenticated} roleName={roadmap?.roles.find((role) => role.id === roadmap.roleId)?.name} roleSkills={roadmap?.skills} />
    <SkillCatalogModal isOpen={catalogOpen} onClose={() => setCatalogOpen(false)} categories={map?.categories || []} skills={map?.skills || []} busy={busy} error={error} onAdd={(skill) => perform(skill, 'add')} onAddCustom={addNamedSkill} />
    {skillToQuiz && <SkillQuizModal skill={skillToQuiz.skill} bankId={skillToQuiz.bankId} runAuthenticated={runAuthenticated} onClose={() => setSkillToQuiz(null)} onPassed={async () => { setPassedSkillIds((current) => new Set([...current, skillToQuiz.skill.id])); await runAuthenticated((token) => skillsApi.add(token, skillToQuiz.skill.id)); await load(); }} />}
    {suggestionToAdd && <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/65 px-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSuggestionToAdd(null); }}><div role="dialog" aria-modal="true" aria-labelledby="skill-category-title" className="w-full max-w-md rounded-md border border-line-strong bg-surface p-6"><h2 id="skill-category-title" className="font-display text-xl font-semibold text-ink">{suggestionToAdd.name} {i18n.t("hangi alana ait?")}</h2><p className="mt-2 text-base leading-7 text-muted">{i18n.t("CV’de bulunan bu beceriyi ağacında doğru dalda göstermek için alanını seç.")}</p>{error && <p role="alert" className="mt-4 rounded-md bg-danger-bg p-3 text-sm text-danger">{error}</p>}<select aria-label={i18n.t("Beceri alanı")} value={suggestionCategoryId} onChange={(event) => setSuggestionCategoryId(event.target.value)} className="mt-5 min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 text-base text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink"><option value="">{i18n.t("Alan seç")}</option>{map.categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setSuggestionToAdd(null)} className="min-h-11 rounded-md border border-line-strong px-4 text-sm font-semibold text-ink hover:bg-wash">{t("Vazgeç")}</button><button type="button" onClick={confirmSuggestion} disabled={!suggestionCategoryId || Boolean(busy)} className="min-h-11 rounded-md bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-hover disabled:opacity-50">{t('Becerilerime ekle')}</button></div></div></div>}
  </main>;
}
