import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { searchKey } from '../../shared/i18n/catalogName.js';
import { request } from '../../shared/api/request.js';

export function CuratedRoadmaps({ runAuthenticated, roleName }) {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'tr';
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    runAuthenticated((token) => request('roadmaps', 'curated', { token }))
      .then((value) => { if (active) setItems(value); })
      .catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [runAuthenticated]);
  // Yalnız hedef mesleğe ait hazır yol haritası gösterilir.
  const visible = items.filter((item) => item.roles?.some((role) => searchKey(role) === searchKey(roleName)));
  useEffect(() => { setSelected(null); }, [roleName]);
  async function open(id) {
    setError('');
    try { setSelected(await runAuthenticated((token) => request('roadmaps', `curated/${id}`, { token }))); }
    catch (failure) { setError(failure.message); }
  }
  if (visible.length === 0) return null;
  return <section className="mt-16 border-t-2 border-ink pt-4">
    <h2 className="font-display text-2xl font-semibold text-ink">{lang === 'en' ? 'Project based roadmaps' : 'Projeli hazır yol haritaları'}</h2>
    <p className="mt-1 max-w-[62ch] text-base leading-7 text-muted">{lang === 'en' ? 'Follow a sequence of topics and complete a small project at each stage.' : 'Konuları sırayla öğren, her aşamada küçük bir proje tamamla.'}</p>
    {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
    <div className="mt-5 flex flex-wrap gap-2">{visible.map((item) => <button key={item.id} type="button" aria-pressed={selected?.id === item.id} onClick={() => open(item.id)} className={`min-h-11 rounded-md px-4 text-sm font-semibold transition-colors ${selected?.id === item.id ? 'bg-ink text-white' : 'border border-line-strong bg-surface text-ink hover:bg-wash'}`}>{item.title?.[lang]}</button>)}</div>
    {selected && <div className="mt-8"><p className="max-w-[70ch] text-base leading-7 text-muted">{selected.intro?.[lang]}</p><div className="mt-4 divide-y divide-line border-y border-line">{selected.stages?.map((stage, index) => <details key={stage.id} className="group py-4" open={index === 0}><summary className="flex cursor-pointer items-baseline gap-4 text-lg font-semibold text-ink"><span className="w-7 shrink-0 font-display text-soft">{index + 1}</span><span className="flex-1">{stage.title?.[lang]}</span><span className="shrink-0 text-sm font-normal text-muted">{stage.weeks} {lang === 'en' ? 'weeks' : 'hafta'}</span></summary><div className="mt-3 sm:pl-11"><p className="max-w-[70ch] text-base leading-7 text-muted">{stage.goal?.[lang]}</p><ul className="mt-3 list-disc space-y-1 pl-5 text-base leading-7 text-muted">{stage.topics?.map((topic) => <li key={topic.id}>{topic.text?.[lang]}</li>)}</ul>{stage.project && <div className="mt-5 border-l-2 border-accent pl-4"><h3 className="text-base font-semibold text-ink">{stage.project.title?.[lang]}</h3><ol className="mt-2 list-decimal space-y-1 pl-5 text-base leading-7 text-muted">{stage.project.steps?.map((step) => <li key={step.id}>{step.text?.[lang]}</li>)}</ol></div>}{stage.links?.length > 0 && <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1">{stage.links.map((link) => <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-link underline">{link.title}</a>)}</div>}</div></details>)}</div></div>}
  </section>;
}
