import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { request } from '../../shared/api/request.js';

export function CuratedRoadmaps({ runAuthenticated }) {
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
  async function open(id) {
    setError('');
    try { setSelected(await runAuthenticated((token) => request('roadmaps', `curated/${id}`, { token }))); }
    catch (failure) { setError(failure.message); }
  }
  return <section className="mt-8 rounded-3xl border border-[#DCE5EE] bg-white p-6 sm:p-8">
    <h2 className="text-2xl font-bold text-[#243B64]">{lang === 'en' ? 'Project based roadmaps' : 'Projeli hazır yol haritaları'}</h2>
    <p className="mt-2 text-sm text-[#65748B]">{lang === 'en' ? 'Follow a sequence of topics and complete a small project at each stage.' : 'Konuları sırayla öğren, her aşamada küçük bir proje tamamla.'}</p>
    {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    <div className="mt-5 flex flex-wrap gap-2">{items.map((item) => <button key={item.id} type="button" onClick={() => open(item.id)} className={`rounded-xl border px-4 py-2 text-sm font-semibold ${selected?.id === item.id ? 'border-[#2C9B8C] bg-[#EAF7F3] text-[#23796D]' : 'border-[#D8E0EA] text-[#243B64]'}`}>{item.title?.[lang]}</button>)}</div>
    {selected && <div className="mt-6 space-y-4"><p className="text-sm leading-6 text-[#52627A]">{selected.intro?.[lang]}</p>{selected.stages?.map((stage, index) => <details key={stage.id} className="rounded-2xl border border-[#DCE5EE] p-4" open={index === 0}><summary className="cursor-pointer font-bold text-[#243B64]">{index + 1}. {stage.title?.[lang]} · {stage.weeks} {lang === 'en' ? 'weeks' : 'hafta'}</summary><p className="mt-3 text-sm text-[#52627A]">{stage.goal?.[lang]}</p><ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#52627A]">{stage.topics?.map((topic) => <li key={topic.id}>{topic.text?.[lang]}</li>)}</ul>{stage.project && <div className="mt-4 rounded-xl bg-[#F1F8F6] p-4"><h3 className="font-semibold text-[#23796D]">{stage.project.title?.[lang]}</h3><ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-[#52627A]">{stage.project.steps?.map((step) => <li key={step.id}>{step.text?.[lang]}</li>)}</ol></div>}{stage.links?.length > 0 && <div className="mt-3 flex flex-wrap gap-3">{stage.links.map((link) => <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#5276A7] underline">{link.title}</a>)}</div>}</details>)}</div>}
  </section>;
}
