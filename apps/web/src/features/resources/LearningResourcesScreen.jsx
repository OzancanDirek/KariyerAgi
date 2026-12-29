import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Go, Ic } from '../../design/icons.jsx';
import { More } from '../../design/ui.jsx';
import { catalogName, searchKey, providerName, resourceTitle } from '../../shared/i18n/catalogName.js';
import { skillsToLearn } from '../learning/learningModel.js';
import { useLearningPath } from '../learning/useLearningPath.js';
import { CuratedRoadmaps } from './CuratedRoadmaps.jsx';

const MAX_RESULTS = 8;

function SkillEntry({ skill, L, onOpen }) {
  const links = skill.resources.slice(0, 2);
  return <li className="card stack rc tap"><div className="row sp"><h3 className="jt brk"><button type="button" onClick={() => onOpen(skill)}>{catalogName(skill)}</button></h3>{skill.selected && <Ic n="ok" s={20} />}</div>
    {links.length > 0 ? <ul className="rlinks">{links.map((item) => <li key={item.id}><a href={item.url} target="_blank" rel="noopener noreferrer" className="sm brk">{resourceTitle(item)} <span className="dim">({providerName(item)}{item.paid ? L(', ücretli', ', paid') : ''})</span></a></li>)}</ul>
      : <p className="sub sm">{L('Konu videoları, hazır aramalar ve küçük bir çalışma var.', 'Topic videos, ready searches and a small exercise.')}</p>}
    <span className="lk sm">{L('Konular, kaynaklar ve test', 'Topics, resources and test')}</span></li>;
}

/** Kaynaklar: istenen her beceriyi arayıp öğrenme sayfasını açan kütüphane; hedef mesleğin becerileri önde durur. */
export function LearningResourcesScreen({ runAuthenticated, selectedRoleId, onOpenSkill, onOpenSkills }) {
  const { i18n, t } = useTranslation();
  const L = (tr, en) => (i18n.language === 'en' ? en : tr);
  const { roadmap, map, skills, error, reload } = useLearningPath(runAuthenticated, selectedRoleId);
  const [text, setText] = useState('');

  const query = searchKey(text).trim();
  const results = useMemo(() => {
    if (query.length < 2 || !map) return [];
    const starts = (skill) => [skill.name, skill.nameEn].some((name) => name && searchKey(name).startsWith(query));
    return map.skills.filter((skill) => searchKey(skill.name, skill.nameEn).includes(query)).sort((a, b) => Number(starts(b)) - Number(starts(a))).slice(0, MAX_RESULTS);
  }, [query, map]);
  const areas = useMemo(() => (map?.categories ?? []).map((category) => ({ ...category, skills: map.skills.filter((skill) => skill.categoryId === category.id && !skill.custom).sort((a, b) => catalogName(a).localeCompare(catalogName(b), i18n.language)) })).filter((category) => category.skills.length > 0), [map, i18n.language]);

  const open = (skill) => onOpenSkill({ skillId: skill.custom ? null : skill.skillId ?? skill.id ?? null, name: skill.name });
  const learn = skillsToLearn(skills);
  const have = skills.filter((skill) => skill.inRole && skill.selected);
  const role = roadmap?.roles.find((item) => item.id === roadmap.roleId);
  const roleName = role ? catalogName(role) : roadmap?.targetTitle;

  function submit(event) {
    event.preventDefault();
    if (results[0]) open(results[0]); else if (query.length >= 2) onOpenSkill({ name: text.trim() });
  }

  return <main className="in">
    <div className="ph"><h1 id="library-title">{L('Ne öğrenmek istiyorsun?', 'What do you want to learn?')}</h1><p className="sub">{L('Bir beceri yaz. Konularını, kaynaklarını ve küçük bir çalışmasını tek sayfada açalım.', 'Type a skill. We will open its topics, resources and a small exercise on one page.')}</p></div>
    <form role="search" onSubmit={submit} className="search wide2"><Ic n="find" /><input type="search" value={text} maxLength={80} aria-labelledby="library-title" onChange={(event) => setText(event.target.value)} placeholder={L('Örneğin: Excel, maden planlama, müzakere', 'For example: Excel, mine planning, negotiation')} /></form>
    {query.length >= 2 && map && <div aria-live="polite" className="wide2 sec1">
      {results.length > 0 ? <ul className="card list">{results.map((skill) => <li key={skill.id} className="srow"><button type="button" onClick={() => open(skill)}><b className="brk">{catalogName(skill)}</b></button>{skill.selected && <span className="tag ok"><Ic n="ok" s={14} />{L('Sende var', 'You have it')}</span>}<Ic n="next" s={18} /></li>)}</ul>
        : <button type="button" onClick={() => onOpenSkill({ name: text.trim() })} className="card row sp"><span className="brk">{L('Listemizde yok, yine de kaynak bulalım: ', 'Not in our list, but we can still find resources: ')}<b>{text.trim()}</b></span><Go /></button>}
    </div>}
    {error && <p role="alert" className="msg bad sec1">{error} <button type="button" onClick={reload} className="btn t">{t('Tekrar dene')}</button></p>}
    {!roadmap && !error && <PathoraLoader message={t('Kaynaklar getiriliyor…')} />}
    {roadmap && <>
      <section aria-labelledby="goal-title" className="sec">
        <div className="row sp wrap"><h2 id="goal-title">{learn.length || have.length ? L(`${roleName} için`, `For ${roleName}`) : L('Hedefine göre', 'For your goal')}</h2><More onClick={onOpenSkills}>{L('Hedef mesleğimi değiştir', 'Change my target profession')}</More></div>
        {learn.length > 0 ? <ul className="cards three">{learn.map((skill) => <SkillEntry key={skill.key} skill={skill} L={L} onOpen={open} />)}</ul>
          : <p className="sub sec1">{have.length ? L('Bu iş için gereken her beceri sende var. Yukarıdan başka bir beceri arayabilirsin.', 'You have every skill this job needs. You can search for another skill above.') : L('Hedef mesleğini belirleyince öğrenmen gerekenler burada sıralanır.', 'Once you set your target profession, the skills to learn are listed here.')}</p>}
        {have.length > 0 && <details className="sec1"><summary><Ic n="next" s={18} />{L(`Sende olanları tazele (${have.length})`, `Refresh what you know (${have.length})`)}</summary><ul className="cards three">{have.map((skill) => <SkillEntry key={skill.key} skill={skill} L={L} onOpen={open} />)}</ul></details>}
      </section>
      <CuratedRoadmaps runAuthenticated={runAuthenticated} roleName={role?.name ?? roadmap.targetTitle} />
      {areas.length > 0 && <section aria-labelledby="areas-title" className="sec"><h2 id="areas-title">{L('Alanlara göre gez', 'Browse by area')}</h2>
        <div className="stack sec1">{areas.map((area) => <details key={area.id} className="card area"><summary><Ic n="next" s={18} /><b>{catalogName(area)}</b><span className="dim">{area.skills.length}</span></summary><ul className="row wrap chips how">{area.skills.map((skill) => <li key={skill.id}><button type="button" onClick={() => open(skill)} className="chip">{catalogName(skill)}</button></li>)}</ul></details>)}</div></section>}
    </>}
  </main>;
}
