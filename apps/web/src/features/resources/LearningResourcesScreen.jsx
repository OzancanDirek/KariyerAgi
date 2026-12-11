import { CuratedRoadmaps } from './CuratedRoadmaps.jsx';
import { RoleOptions } from '../roadmap/RoleOptions.jsx';
import i18n from '../../i18n.js';
import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { roadmapApi } from '../roadmap/roadmapApi.js';
import { learningResourceApi } from './learningResourceApi.js';
import { customCareerApi } from './customCareerApi.js';

const types = { dokumantasyon: 'Dokümantasyon', kurs: 'Kurs', makale: 'Makale', video: 'Video', uygulama: 'Uygulama' };
const levels = { baslangic: 'Başlangıç', orta: 'Orta', ileri: 'İleri' };

function isCustomTarget(roadmap) {
  if (roadmap.isCustomRole) {
    return true;
  }
  const target = roadmap.targetTitle?.trim();
  if (!target) {
    return false;
  }

  const normalizedTarget = target.replaceAll('-', ' ').replace(/developer/gi, 'Geliştirici').toLocaleLowerCase('tr-TR');
  return !roadmap.roles.some((role) => role.name.replaceAll('-', ' ').toLocaleLowerCase('tr-TR') === normalizedTarget);
}

function ResourceList({ items, exercise }) {
  return <div>
    {items.length > 0 && <ul className="divide-y divide-line border-y border-line">{items.map((item) => <li key={item.id}><a href={item.url} target="_blank" rel="noopener noreferrer" className="group flex min-h-14 items-start gap-3 px-1 py-3 hover:bg-wash"><div className="min-w-0 flex-1"><p className="text-base font-semibold text-ink group-hover:underline">{item.title}</p><p className="mt-0.5 text-sm text-muted">{item.provider} · {i18n.t(types[item.type] ?? item.type)} · {i18n.t(levels[item.level] ?? item.level)} · {item.language?.toUpperCase()} · {item.paid ? i18n.t("Ücretli") : i18n.t("Ücretsiz")}</p></div><ArrowUpRight size={17} className="mt-1 shrink-0 text-soft" aria-hidden="true" /></a></li>)}</ul>}
    {items.length === 0 && <div className="border-y border-line py-4 text-base text-muted"><p>{i18n.t("Bu beceri için henüz incelenmiş kaynak eklenmedi.")}</p>{exercise && <p className="mt-2"><strong className="text-ink">{i18n.t("Başlamak için:")}</strong> {exercise}</p>}</div>}
  </div>;
}

function SkillBlock({ title, meta, count, children }) {
  return <section className="grid gap-4 border-t border-line py-7 md:grid-cols-[250px_minmax(0,1fr)] md:gap-10">
    <div><h2 className="font-display text-xl font-semibold text-ink">{title}</h2><p className="mt-1 text-sm leading-5 text-muted">{meta}</p>{count != null && <p className="mt-2 text-sm text-muted">{count} {i18n.t('kaynak')}</p>}</div>
    <div className="min-w-0">{children}</div>
  </section>;
}

function CatalogGroup({ skill, items }) {
  return <SkillBlock title={<span className="flex items-center gap-2">{skill.selected && <Check size={18} className="shrink-0 text-ok" aria-hidden="true" />}{skill.name}</span>} meta={`${skill.category} · ${i18n.t(skill.required ? 'Temel beceri' : 'Destekleyici beceri')} · ${skill.selected ? i18n.t("Kaydettiğin beceri") : i18n.t("Öğrenme önerisi")}`} count={items.length}><ResourceList items={items} /></SkillBlock>;
}

export function LearningResourcesScreen({ runAuthenticated, selectedRoleId, onSelectRole, onOpenRoadmap }) {
  const { t } = useTranslation();
  const [roadmap, setRoadmap] = useState(null);
  const [resources, setResources] = useState([]);
  const [career, setCareer] = useState(null);
  const [roleId, setRoleId] = useState(selectedRoleId);
  const [mode, setMode] = useState(null);
  const [customTitle, setCustomTitle] = useState('');
  const [selectedIndexes, setSelectedIndexes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => { setRoleId(selectedRoleId); }, [selectedRoleId]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [nextRoadmap, nextResources, latestCareer] = await runAuthenticated((token) => Promise.all([roadmapApi.get(token, roleId), learningResourceApi.list(token), customCareerApi.latest(token)]));
        if (active) {
          setRoadmap(nextRoadmap);
          setResources(nextResources);
          setCareer(latestCareer);
          const customTarget = isCustomTarget(nextRoadmap);
          const openCustom = new URLSearchParams(window.location.search).get('custom') === '1';
          setMode(openCustom || customTarget ? 'custom' : 'catalog');
          setCustomTitle((current) => current || (customTarget ? nextRoadmap.targetTitle : ''));
          if (latestCareer?.status === 'draft') {
            setSelectedIndexes(latestCareer.suggestedSkills.map((_, index) => index));
          }
        }
      } catch (failure) {
        if (active) { setError(failure.message); }
      } finally {
        if (active) { setLoading(false); }
      }
    }
    load();
    return () => { active = false; };
  }, [runAuthenticated, roleId, retry]);

  const groups = useMemo(() => {
    if (!roadmap) { return []; }
    const bySkill = new Map();
    for (const resource of resources) {
      const list = bySkill.get(resource.skillId) ?? [];
      list.push(resource);
      bySkill.set(resource.skillId, list);
    }
    return [...roadmap.skills].sort((a, b) => Number(a.selected) - Number(b.selected) || Number(b.required) - Number(a.required)).map((skill) => ({ skill, items: bySkill.get(skill.id) ?? [] }));
  }, [roadmap, resources]);

  async function generateDraft() {
    setWorking(true);
    setError('');
    try {
      const result = await runAuthenticated((token) => customCareerApi.createDraft(token, customTitle.trim()));
      setCareer(result);
      setSelectedIndexes(result.suggestedSkills.map((_, index) => index));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setWorking(false);
    }
  }

  async function confirmSkills() {
    setWorking(true);
    setError('');
    try {
      const result = await runAuthenticated((token) => customCareerApi.confirm(token, career.id, selectedIndexes));
      setCareer(result);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setWorking(false);
    }
  }

  function changeSelection(index) {
    setSelectedIndexes((current) => current.includes(index) ? current.filter((item) => item !== index) : [...current, index]);
  }

  const showCareer = career && career.title.toLocaleLowerCase('tr-TR') === customTitle.trim().toLocaleLowerCase('tr-TR');
  const resourceCount = groups.reduce((count, group) => count + group.items.length, 0);

  const inputCls = 'min-h-12 min-w-0 flex-1 rounded-md border border-line-strong bg-surface px-3 text-base text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink';
  const primary = 'min-h-12 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-50';
  return <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 md:py-16">
    <div className="page-in flex flex-wrap items-end justify-between gap-6"><div className="max-w-2xl"><h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{t("Öğrenme kütüphanen")}</h1><p className="mt-4 max-w-[56ch] text-base leading-7 text-muted">{t("Hedef mesleğinin becerilerine uygun, incelenmiş kaynaklar ve uygulanabilir çalışma adımları.")}</p></div><button type="button" onClick={onOpenRoadmap} className="inline-flex min-h-11 items-center rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-wash">{i18n.t("Yol haritama dön")}</button></div>
    {error && <div role="alert" className="mt-8 rounded-md border border-danger/40 bg-danger-bg p-4 text-sm text-danger">{error} <button type="button" onClick={() => setRetry((value) => value + 1)} className="ml-2 font-semibold underline">{t('Tekrar dene')}</button></div>}
    {loading && <p className="mt-10 text-base text-muted">{t("Kaynaklar yükleniyor...")}</p>}
    {!loading && roadmap && <>
      <section className="mt-12 flex flex-wrap items-end justify-between gap-5 border-t-2 border-ink pt-5"><div className="w-full max-w-lg"><label htmlFor="resources-role" className="block text-sm font-semibold text-ink">{t('Hedef meslek')}</label><select id="resources-role" value={mode === 'custom' ? 'custom' : roadmap.roleId ?? ''} onChange={(event) => { if (event.target.value === 'custom') { setMode('custom'); setCustomTitle(roadmap.targetTitle ?? career?.title ?? ''); } else { setMode('catalog'); setRoleId(event.target.value); onSelectRole(event.target.value); } }} className="mt-2 min-h-12 w-full rounded-md border border-line-strong bg-surface px-3 text-base font-semibold text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink"><option value="" disabled>{i18n.t("Meslek seç")}</option><RoleOptions roles={roadmap.roles} /><option value="custom">{mode === 'custom' && customTitle ? customTitle : i18n.t("Listede olmayan mesleğim…")}</option></select></div><p className="text-base text-muted">{mode === 'catalog' ? `${groups.filter(({ skill }) => !skill.selected).length} ${t('öğrenilecek beceri')} · ${resourceCount} ${t('kaynak')}` : i18n.t("Mesleğine özel becerileri birlikte belirle")}</p></section>
      {mode === 'catalog' && <><div className="mt-6">{groups.map(({ skill, items }) => <CatalogGroup key={skill.id} skill={skill} items={items} />)}</div>{groups.length === 0 && <div className="mt-6 border-y border-line py-8 text-base text-muted">{t("Bu meslek için beceriler henüz tanımlanmadı. Listede olmayan meslek seçeneğini kullanabilirsin.")}</div>}</>}
      {mode === 'custom' && <><section className="mt-8 max-w-3xl"><h2 className="font-display text-2xl font-semibold text-ink">{t("Kendi mesleğim")}</h2><p className="mt-2 max-w-[62ch] text-base leading-7 text-muted">{i18n.t("Mesleğini yaz; yapay zekâ beceri ve küçük çalışma önerileri hazırlasın. Önerileri sen seçtikten sonra varsa katalogdaki incelenmiş kaynaklar gösterilir.")}</p><div className="mt-5 flex flex-col gap-3 sm:flex-row"><input aria-label={i18n.t("Meslek adı")} value={customTitle} onChange={(event) => setCustomTitle(event.target.value)} maxLength={100} placeholder={i18n.t("Örneğin: Restoratör")} className={inputCls} /><button type="button" disabled={working || customTitle.trim().length < 3} onClick={generateDraft} className={primary}>{working ? i18n.t("Hazırlanıyor…") : showCareer ? i18n.t("Yeni taslak hazırla") : i18n.t("Beceri taslağı oluştur")}</button></div><p className="mt-3 text-sm text-muted">{i18n.t("Günlük en fazla 2 taslak oluşturulabilir. Meslek adı ve kaydettiğin beceriler öneri için Gemini’ye gönderilir.")}</p>{career && !showCareer && <button type="button" onClick={() => setCustomTitle(career.title)} className="mt-3 min-h-11 text-sm font-semibold text-link underline">{i18n.t("Kaydettiğim “")}{career.title}{i18n.t("” taslağını aç")}</button>}</section>
        {showCareer && career.status === 'draft' && <section className="mt-12 border-t-2 border-ink pt-4"><h2 className="font-display text-2xl font-semibold text-ink">{t('Becerileri onayla')}</h2><p className="mt-2 max-w-[62ch] text-base leading-7 text-muted">{i18n.t("Bunlar yapay zekâ önerisidir. Mesleğine uygun gördüklerini seç; kaydettikten sonra öğrenme alanında görünür.")}</p><ul className="mt-4 divide-y divide-line border-y border-line">{career.suggestedSkills.map((skill, index) => <li key={`${skill.name}-${index}`}><label className="flex cursor-pointer items-start gap-4 px-1 py-4 hover:bg-wash"><input type="checkbox" checked={selectedIndexes.includes(index)} onChange={() => changeSelection(index)} className="mt-1.5 size-5 shrink-0 accent-ink" /><span><strong className="text-base text-ink">{skill.name}</strong><span className="mt-1 block max-w-[70ch] text-base leading-7 text-muted">{skill.reason}</span></span></label></li>)}</ul><button type="button" disabled={working || selectedIndexes.length === 0} onClick={confirmSkills} className={`${primary} mt-5`}>{t("Seçtiklerimi kaydet")}</button></section>}
        {showCareer && career.status === 'confirmed' && <div className="mt-10">{career.confirmedSkills.map((skill) => <SkillBlock key={skill.name} title={skill.name} meta={skill.reason}><ResourceList items={resources.filter((item) => item.skillId === skill.catalogSkillId)} exercise={skill.exercise} /></SkillBlock>)}</div>}
      </>}
    </>}
    <CuratedRoadmaps runAuthenticated={runAuthenticated} />
  </main>;
}
