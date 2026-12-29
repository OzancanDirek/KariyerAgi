import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import { useMemo, useRef, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Scene } from '../../design/Scene.jsx';
import { Go, Ic } from '../../design/icons.jsx';
import { Segments } from '../../design/ui.jsx';
import { Modal } from '../../shared/ui/Modal.jsx';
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
  if (path.error && !roadmap) return <main><p role="alert" className="msg bad">{path.error} <button type="button" onClick={path.reload} className="btn t">{t('Tekrar dene')}</button></p></main>;
  if (!roadmap) return <main><PathoraLoader message={i18n.t('Becerilerin yükleniyor…')} /></main>;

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

  const levels = roleSkills.map((skill) => (skill.selected ? (skill.verified ? 2 : 1) : 0)).sort((left, right) => left - right).slice(-14);
  const banner = error && !catalogOpen && !suggestion;

  return <main className="in">
    <section className="card skh">
      <div className="stack tx2"><h1>{roleSkills.length > 0 ? (learn.length ? L(`${learn.length} beceri kaldı.`, `${learn.length} ${learn.length === 1 ? 'skill' : 'skills'} to go.`) : L('Bütün beceriler tamam.', 'You have every skill.')) : L('Becerilerin', 'Your skills')}</h1>
        <p className="sub">{roleSkills.length > 0 ? L(`${roleName} için gereken ${roleSkills.length} becerinin ${roleHave} tanesi sende var. Bir beceriye dokun, kaynakları ve testi aç.`, `You have ${roleHave} of the ${roleSkills.length} skills needed for ${roleName}. Tap a skill to open its resources and test.`) : L('Hedef mesleğini seç, hangi becerilerin eksik olduğunu gösterelim.', 'Choose your target profession and we will show which skills you are missing.')}</p>
        <TargetRolePicker roadmap={roadmap} runAuthenticated={runAuthenticated} onChanged={changeTarget} />
        {roleSkills.length > 0 && <Segments done={roleHave} total={roleSkills.length} tone="te" />}</div>
      <Scene name="skills" eager n={levels.length || 10} state={{ lv: levels.length ? levels : Array(10).fill(0) }} label={roleSkills.length > 0 ? L(`${roleSkills.length} beceri sütunu, ${roleHave} tanesi yüksek`, `${roleSkills.length} skill columns, ${roleHave} of them tall`) : undefined} />
    </section>
    <div className={banner || notice ? 'sec1' : undefined}>
      {banner && <p role="alert" className="msg bad">{error}</p>}
      <p role="status" aria-live="polite" className={notice ? 'msg ok' : 'sr'}>{notice}</p>
    </div>

    {showSetup && <CustomCareerSetup key={roadmap.targetTitle ?? ''} roadmap={roadmap} catalog={map.skills} runAuthenticated={runAuthenticated} onReady={changeTarget} onPickRole={(picked) => changeTarget(picked.id)} />}

    {learn.length > 0 && <section className="card on row sp wrap firstup"><div className="stack"><p className="sub">{L('Önce bunu öğren', 'Learn this first')}</p><h2 className="brk">{catalogName(first)}</h2><p className="sub">{why(first)}</p></div><button type="button" onClick={() => onOpenSkill(first)} className="btn a">{L('Öğrenmeye başla', 'Start learning')} <Go /></button></section>}

    <div className="duo sec">
      {learn.length > 0 && <section aria-labelledby="learn-title"><h2 id="learn-title">{L('Öğrenmen gerekenler', 'Still to learn')}</h2>
        <ul className="list sec1">{learn.map((skill) => {
          const entry = row(skill);
          const extras = [skill.resources.length > 0 && L(`${skill.resources.length} seçilmiş kaynak`, `${skill.resources.length} picked ${skill.resources.length === 1 ? 'resource' : 'resources'}`), skill.bank && L('ders ve test hazır', 'lesson and test ready')].filter(Boolean).join(', ');
          return <li key={skill.key} className="srow"><button type="button" onClick={() => onOpenSkill(skill)}><b className="brk">{catalogName(skill)}</b><span className="sm dim">{why(skill)}{extras && `. ${extras.charAt(0).toLocaleUpperCase(en ? 'en' : 'tr')}${extras.slice(1)}.`}</span></button>
            <button type="button" disabled={pending.has(entry.id)} onClick={() => perform(entry, 'add')} aria-label={L(`${catalogName(skill)} bende var`, `I already have ${catalogName(skill)}`)} className="btn g sm">{L('Bende var', 'I have it')}</button></li>;
        })}</ul>
        <p className="sec1"><button type="button" onClick={onOpenPlan} className="btn p">{L('Haftalık plana böl', 'Turn into a weekly plan')} <Go /></button></p></section>}
      <div className="stack g28">
        {fromCv.length > 0 && <section aria-labelledby="cv-title" className="card"><h2 id="cv-title">{L('CV’nde bunları gördük', 'We saw these in your CV')}</h2><p className="sub sm">{L('Doğruysa ekle, değilse gizle.', 'Add the right ones, hide the rest.')}</p>
          <ul className="list sec1">{fromCv.map((skill) => <li key={skill.id} className="row sp"><b className="brk">{skill.unmatched ? skill.name : catalogName(skill)}</b><span className="row tight"><button type="button" disabled={pending.has(skill.id)} onClick={() => perform(skill, 'add')} className="btn g sm">{t('Ekle')}</button><button type="button" disabled={pending.has(skill.id)} onClick={() => perform(skill, 'dismiss')} className="btn t sm">{L('Gizle', 'Hide')}</button></span></li>)}</ul></section>}
        <section aria-labelledby="have-title">
          <div className="row sp wrap"><h2 id="have-title">{L('Sende olanlar', 'You already have')} ({have.length})</h2><div className="row tight wrap">{have.length > 0 && <button type="button" onClick={() => setView(view === 'map' ? 'list' : 'map')} className="btn t sm"><Ic n="tree" s={20} />{view === 'map' ? L('Liste olarak gör', 'Show as a list') : L('Ağaç olarak gör', 'Show as a tree')}</button>}<button type="button" onClick={openCatalog} className="btn g sm"><Ic n="plus" s={18} />{t('Beceri ekle')}</button></div></div>
          {have.length === 0 ? <p className="sub sec1">{L('Henüz beceri eklemedin. Bildiklerini ekle; ilanlar ve planın ona göre hazırlansın.', 'You have not added any skills yet. Add what you know so jobs and your plan can follow it.')}</p>
            : view === 'list' && <ul className="list sec1">{have.map((skill) => { const entry = row(skill); return <li key={skill.key} className="srow"><button type="button" onClick={() => onOpenSkill(skill)}><b className="brk">{catalogName(skill)}</b>{skill.verified && <span className="sm dim">{L('Testle doğrulandı', 'Verified by a test')}</span>}</button><button type="button" className="ico sm" disabled={pending.has(entry.id)} onClick={() => perform(entry, 'remove')} aria-label={L(`${catalogName(skill)} becerisini çıkar`, `Remove ${catalogName(skill)}`)} title={L('Çıkar', 'Remove')}><Ic n="x" s={18} /></button></li>; })}</ul>}
        </section>
      </div>
    </div>
    {view === 'map' && graphSkills.length > 0 && <SkillGraph skills={graphSkills} categories={map.categories.map((category) => ({ ...category, label: catalogName(category) }))} onAdd={(skill) => perform(skill, 'add')} onRemove={(skill) => perform(skill, 'remove')} onDismiss={(skill) => perform(skill, 'dismiss')} pending={pending} />}

    {earlier.length > 0 && <details className="card replan sec"><summary><Ic n="next" s={18} />{L(`Önceki hedeflerinden kalan test sonuçların (${earlier.length})`, `Test results from your earlier goals (${earlier.length})`)}</summary>
      <ul className="list">{earlier.map((bank) => <li key={bank.id} className="srow"><button type="button" onClick={() => onOpenSkill({ skillId: map.skills.find((item) => searchKey(item.name) === searchKey(bank.skillName))?.id, name: bank.skillName })}><b>{i18n.t(bank.skillName)}</b></button><Ic n="next" s={18} /></li>)}</ul></details>}

    <SkillCatalogModal isOpen={catalogOpen} onClose={() => setCatalogOpen(false)} categories={map.categories} skills={map.skills} pending={pending} error={error} failure={customFailure} onAdd={(skill) => perform(skill, 'add')} onAddCustom={addNamedSkill} />
    {quizFor && <SkillQuizModal skill={quizFor.skill} bankId={quizFor.bankId} runAuthenticated={runAuthenticated} onClose={() => setQuizFor(null)} onPassed={async () => { await runAuthenticated((token) => skillsApi.add(token, quizFor.skill.id)); changeSkill(quizFor.skill, { selected: true }); refreshSoon(); }} />}
    <Modal isOpen={Boolean(suggestion)} onClose={() => setSuggestion(null)} title={`${suggestion?.name ?? ''} ${i18n.t('hangi alana ait?')}`}>
      {error && <p role="alert" className="msg bad mb-4">{error}</p>}
      <select autoFocus aria-label={i18n.t('Beceri alanı')} value={suggestionCategoryId} onChange={(event) => setSuggestionCategoryId(event.target.value)} className="w-full"><option value="">{i18n.t('Alan seç')}</option>{map.categories.map((category) => <option key={category.id} value={category.id}>{catalogName(category)}</option>)}</select>
      <div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setSuggestion(null)} className="btn g">{t('Vazgeç')}</button><button type="button" onClick={confirmSuggestion} disabled={!suggestionCategoryId || pending.has('custom')} className="btn p">{t('Becerilerime ekle')}</button></div>
    </Modal>
  </main>;
}
