import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Search } from 'lucide-react';
import { catalogName, searchKey, providerName, resourceTitle } from '../../shared/i18n/catalogName.js';
import { skillsToLearn } from '../learning/learningModel.js';
import { useLearningPath } from '../learning/useLearningPath.js';
import { CuratedRoadmaps } from './CuratedRoadmaps.jsx';

const MAX_RESULTS = 8;

function SkillEntry({ skill, L, onOpen }) {
  const links = skill.resources.slice(0, 2);
  return <li className="grid gap-x-10 gap-y-2 border-b border-line-strong py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
    <button type="button" onClick={() => onOpen(skill)} className="group flex min-h-11 min-w-0 items-start gap-3 text-left"><span className="min-w-0 flex-1"><span className="block text-xl font-semibold text-ink underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">{skill.selected && <Check size={19} className="mr-1.5 inline text-ok" aria-hidden="true" />}{catalogName(skill)}</span><span className="mt-0.5 inline-flex items-center gap-1.5 text-base font-semibold text-link">{L('Konular, kaynaklar ve test', 'Topics, resources and test')}<ArrowRight size={17} aria-hidden="true" /></span></span></button>
    {links.length > 0 && <ul className="min-w-0">{links.map((item) => <li key={item.id}><a href={item.url} target="_blank" rel="noopener noreferrer" className="group flex min-h-11 items-center gap-2 py-1 text-base text-ink"><span className="min-w-0 flex-1 underline-offset-4 [overflow-wrap:anywhere] group-hover:underline">{resourceTitle(item)} <span className="text-muted">({providerName(item)}{item.paid ? L(', ücretli', ', paid') : ''})</span></span><ArrowUpRight size={18} className="shrink-0 text-muted" aria-hidden="true" /></a></li>)}</ul>}
    {links.length === 0 && <p className="self-center text-base text-muted">{L('Konu videoları, hazır aramalar ve küçük bir çalışma var.', 'Topic videos, ready searches and a small exercise.')}</p>}
  </li>;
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

  return <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 md:py-12">
    <div className="page-in max-w-3xl"><h1 id="library-title" className="font-display text-4xl font-semibold leading-[1.05] text-ink sm:text-5xl">{L('Ne öğrenmek istiyorsun?', 'What do you want to learn?')}</h1>
      <p className="mt-4 max-w-[56ch] text-lg leading-8 text-muted">{L('Bir beceri yaz. Konularını, kaynaklarını ve küçük bir çalışmasını tek sayfada açalım.', 'Type a skill. We will open its topics, resources and a small exercise on one page.')}</p>
      <form role="search" onSubmit={submit} className="relative mt-7"><Search size={22} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" /><input type="search" value={text} maxLength={80} aria-labelledby="library-title" onChange={(event) => setText(event.target.value)} placeholder={L('Örneğin: Excel, maden planlama, müzakere', 'For example: Excel, mine planning, negotiation')} className="min-h-16 w-full rounded-md border-2 border-ink bg-surface pl-12 pr-4 text-lg text-ink focus:outline-none focus:ring-2 focus:ring-ink" /></form>
      {query.length >= 2 && map && <div aria-live="polite" className="mt-3">
        {results.length > 0 && <ul className="divide-y divide-line rounded-md border border-line-strong bg-surface">{results.map((skill) => <li key={skill.id}><button type="button" onClick={() => open(skill)} className="group flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left hover:bg-wash"><span className="min-w-0 flex-1 text-lg font-semibold text-ink">{catalogName(skill)}</span>{skill.selected && <span className="inline-flex items-center gap-1.5 text-base text-ok"><Check size={18} aria-hidden="true" />{L('Sende var', 'You have it')}</span>}<ArrowRight size={19} className="shrink-0 text-muted group-hover:text-ink" aria-hidden="true" /></button></li>)}</ul>}
        {results.length === 0 && <button type="button" onClick={() => onOpenSkill({ name: text.trim() })} className="group flex min-h-14 w-full items-center gap-3 rounded-md border border-line-strong bg-surface px-4 py-3 text-left hover:bg-wash"><span className="min-w-0 flex-1 text-base text-ink [overflow-wrap:anywhere]">{L('Listemizde yok, yine de kaynak bulalım: ', 'Not in our list, but we can still find resources: ')}<strong>{text.trim()}</strong></span><ArrowRight size={19} className="shrink-0 text-muted" aria-hidden="true" /></button>}
      </div>}
    </div>
    {error && <p role="alert" className="mt-8 rounded-md bg-danger-bg p-4 text-base text-danger">{error} <button type="button" onClick={reload} className="ml-2 min-h-11 font-semibold underline">{t('Tekrar dene')}</button></p>}
    {!roadmap && !error && <p role="status" className="mt-10 text-lg text-muted">{t('Kaynaklar yükleniyor...')}</p>}
    {roadmap && <>
      <section aria-labelledby="goal-title" className="mt-14">
        <div className="flex flex-wrap items-end justify-between gap-3"><h2 id="goal-title" className="font-display text-3xl font-semibold text-ink">{learn.length || have.length ? L(`${roleName} için`, `For ${roleName}`) : L('Hedefine göre', 'For your goal')}</h2><button type="button" onClick={onOpenSkills} className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-link underline underline-offset-4 hover:text-ink">{L('Hedef mesleğimi değiştir', 'Change my target profession')}<ArrowRight size={18} aria-hidden="true" /></button></div>
        {learn.length > 0 && <ul className="mt-4 border-t border-line-strong">{learn.map((skill) => <SkillEntry key={skill.key} skill={skill} L={L} onOpen={open} />)}</ul>}
        {learn.length === 0 && <p className="mt-3 max-w-[56ch] text-lg leading-8 text-muted">{have.length ? L('Bu iş için gereken her beceri sende var. Yukarıdan başka bir beceri arayabilirsin.', 'You have every skill this job needs. You can search for another skill above.') : L('Hedef mesleğini belirleyince öğrenmen gerekenler burada sıralanır.', 'Once you set your target profession, the skills to learn are listed here.')}</p>}
        {have.length > 0 && <details className="group mt-3"><summary className="flex min-h-12 cursor-pointer list-none items-center gap-2 text-base font-semibold text-ink [&::-webkit-details-marker]:hidden"><ChevronDown size={19} className="transition-transform group-open:rotate-180" aria-hidden="true" />{L(`Sende olanları tazele (${have.length})`, `Refresh what you know (${have.length})`)}</summary><ul className="border-t border-line-strong">{have.map((skill) => <SkillEntry key={skill.key} skill={skill} L={L} onOpen={open} />)}</ul></details>}
      </section>
      <CuratedRoadmaps runAuthenticated={runAuthenticated} roleName={role?.name ?? roadmap.targetTitle} />
      {areas.length > 0 && <section aria-labelledby="areas-title" className="mt-16"><h2 id="areas-title" className="font-display text-3xl font-semibold text-ink">{L('Alanlara göre gez', 'Browse by area')}</h2>
        <div className="mt-4 grid gap-x-10 border-t border-line-strong md:grid-cols-2">{areas.map((area) => <details key={area.id} className="group border-b border-line-strong"><summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 text-lg font-semibold text-ink [&::-webkit-details-marker]:hidden"><span className="min-w-0 flex-1">{catalogName(area)} <span className="text-base font-normal text-muted">({area.skills.length})</span></span><ChevronDown size={20} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" /></summary><ul className="pb-4">{area.skills.map((skill) => <li key={skill.id}><button type="button" onClick={() => open(skill)} className="min-h-11 text-left text-base text-link underline-offset-4 hover:text-ink hover:underline">{catalogName(skill)}</button></li>)}</ul></details>)}</div></section>}
    </>}
  </main>;
}
