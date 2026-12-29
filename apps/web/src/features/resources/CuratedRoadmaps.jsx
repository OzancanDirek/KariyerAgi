import { Ic } from '../../design/icons.jsx';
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
  return <section className="sec">
    <h2>{lang === 'en' ? 'Project based roadmaps' : 'Projeli hazır yol haritaları'}</h2>
    <p className="sub">{lang === 'en' ? 'Follow a sequence of topics and complete a small project at each stage.' : 'Konuları sırayla öğren, her aşamada küçük bir proje tamamla.'}</p>
    {error && <p role="alert" className="msg bad sec1">{error}</p>}
    <div className="row wrap sec1">{visible.map((item) => <button key={item.id} type="button" className="chip" aria-pressed={selected?.id === item.id} onClick={() => open(item.id)}>{item.title?.[lang]}</button>)}</div>
    {selected && <div className="stack sec1"><p className="sub">{selected.intro?.[lang]}</p>{selected.stages?.map((stage, index) => <details key={stage.id} className="card area" open={index === 0}><summary><Ic n="next" s={18} /><b>{index + 1}. {stage.title?.[lang]}</b><span className="dim">{stage.weeks} {lang === 'en' ? 'weeks' : 'hafta'}</span></summary>
      <div className="stack how"><p className="sub">{stage.goal?.[lang]}</p><ul className="pl">{stage.topics?.map((topic) => <li key={topic.id}>{topic.text?.[lang]}</li>)}</ul>{stage.project && <div className="sub-card stack"><h3>{stage.project.title?.[lang]}</h3><ol className="steps">{stage.project.steps?.map((step) => <li key={step.id}><span>{step.text?.[lang]}</span></li>)}</ol></div>}{stage.links?.length > 0 && <div className="row wrap">{stage.links.map((link) => <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer" className="lk sm">{link.title}<Ic n="link" s={16} /></a>)}</div>}</div></details>)}</div>}
  </section>;
}
