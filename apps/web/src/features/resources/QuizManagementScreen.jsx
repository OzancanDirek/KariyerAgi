import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { useEffect, useState } from 'react';
import { Scene } from '../../design/Scene.jsx';
import { Go, Ic } from '../../design/icons.jsx';
import { useConfirm } from '../../shared/ui/ConfirmDialog.jsx';
import { request } from '../../shared/api/request.js';
import { RetryNote } from '../marketplace/hireUi.jsx';
import { L } from '../marketplace/recruitment.js';
import { CourseEditor, newSection, pair } from './CourseEditor.jsx';

const slug = (name) => name.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
const editableBank = (source) => ({ ...source, title: source.title ?? pair(), sections: (source.sections ?? []).map((section) => ({
  ...section, title: section.title ?? pair(), lesson: section.lesson ?? [],
  questions: (section.questions ?? []).map((question) => ({ ...question, options: question.options.map((option) => typeof option === 'string' ? { tr: option, en: option } : option) })),
})) });

export function QuizManagementScreen({ runAuthenticated }) {
  const [items, setItems] = useState([]);
  const [skills, setSkills] = useState([]);
  const [bank, setBank] = useState(null);
  const [bankId, setBankId] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirm, confirmDialog] = useConfirm();

  useEffect(() => {
    let active = true;
    setLoading(true);
    runAuthenticated((token) => Promise.all([request('quiz', 'manage', { token }), request('learning-resources', 'manage/skills', { token })]))
      .then(([banks, catalog]) => { if (active) { setItems(banks); setSkills([...catalog].sort((left, right) => left.name.localeCompare(right.name, 'tr'))); setFailed(false); setError(''); } })
      .catch((cause) => { if (active) { setFailed(true); setError(cause.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [runAuthenticated, reloadKey]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function change(mutator) {
    setBank((current) => { const next = structuredClone(current); mutator(next); return next; });
    setDirty(true);
    setNotice('');
  }
  function show(next, id) {
    setBank(next); setBankId(id); setDirty(false); setError(''); setNotice('');
    window.scrollTo(0, 0);
  }
  async function edit(item) {
    setBusy(true); setError(''); setNotice('');
    try {
      const detail = await runAuthenticated((token) => request('quiz', `manage/${item.id}`, { token }));
      // Eski derslerde yayın alanı yok; doğru durum listeden gelir.
      show({ ...editableBank(detail), published: item.published }, item.id);
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  }
  async function leave() {
    if (dirty && !(await confirm(L('Kaydetmediğin değişiklikler kaybolacak.', 'Your unsaved changes will be lost.'), { title: L('Kaydetmeden çıkılsın mı?', 'Leave without saving?'), confirmLabel: L('Çık', 'Leave') }))) return;
    show(null, null);
  }
  async function save(publish) {
    const id = bankId ?? slug(bank.skillName ?? '');
    if (id.length < 2) { setError(L('Önce bir beceri seç.', 'Select a skill first.')); window.scrollTo(0, 0); return; }
    if (bank.published && !publish && !(await confirm(L('Adaylar bu dersi ve testini artık göremez. İçerik taslak olarak kalır.', 'Candidates will no longer see this course or its test. The content stays as a draft.'), { title: L('Ders yayından kaldırılsın mı?', 'Unpublish this course?'), confirmLabel: L('Yayından kaldır', 'Unpublish') }))) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const candidate = { ...bank, id, published: publish };
      const saved = await runAuthenticated((token) => request('quiz', `manage/${id}`, { method: 'PUT', token, body: candidate }));
      setBank(candidate); setBankId(id); setDirty(false);
      setItems((current) => [...current.filter((item) => item.id !== id), saved].sort((a, b) => a.id.localeCompare(b.id)));
      setNotice(publish ? L('Ders yayında. Adaylar görebilir.', 'The course is live. Candidates can see it.') : candidate.practice ? L('Kaydedildi. Adaylar yalnız alıştırma olarak çözebilir.', 'Saved. Candidates can only use it as practice.') : L('Taslak kaydedildi. Adaylar göremez.', 'Draft saved. Candidates cannot see it.'));
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); window.scrollTo(0, 0); }
  }

  const taken = new Set(items.map((item) => item.skillName?.toLocaleLowerCase('tr-TR')));
  const free = skills.filter((skill) => !taken.has(skill.name.toLocaleLowerCase('tr-TR')));
  const start = (skillName = '') => show({ id: '', version: 1, skillName, title: pair(), published: false, sections: [newSection(), newSection()] }, null);
  const sorted = [...items].sort((left, right) => Number(Boolean(right.practice)) - Number(Boolean(left.practice)) || Number(left.published) - Number(right.published));
  const live = items.filter((item) => item.published).length;
  // Rafta en çok 24 kitap durur; dersler daha fazlaysa oran korunur.
  const books = Math.min(24, items.length);
  const ready = live === items.length ? books : Math.min(books - 1, Math.round(live / Math.max(1, items.length) * books));
  return <main data-dirty={Boolean(bank) && dirty} className="in">
    {error && (failed ? <RetryNote tone="bad" onRetry={() => setReloadKey((key) => key + 1)}>{error}</RetryNote> : <p role="alert" className="msg bad mb-4">{error}</p>)}
    {notice && <p role="status" className="msg ok mb-4">{notice}</p>}
    {loading ? <PathoraLoader message={i18n.t('Dersler getiriliyor…')} /> : failed ? null
      : bank ? <CourseEditor bank={bank} isNew={bankId === null} skills={bankId === null ? free : skills} dirty={dirty} busy={busy} onChange={change} onSave={save} onBack={leave} />
        : <>
          <section className="card skh"><div className="stack tx2"><h1>{L(`${items.length} ders`, `${items.length} courses`)}</h1>
            {items.length > 0 ? <ul className="legend lite"><li>{L(`${live} yayında`, `${live} live`)}</li>{live < items.length && <li className="gl">{L(`${items.length - live} hazırlanıyor`, `${items.length - live} in preparation`)}</li>}</ul> : <p className="sub">{L('Henüz ders yok.', 'No courses yet.')}</p>}
            <button type="button" onClick={() => start()} className="btn a self"><Ic n="plus" s={20} />{L('Yeni ders', 'New course')}</button></div>
            <Scene name="shelf" eager state={{ b: Array.from({ length: books }, (_, index) => (index < ready ? 1 : 0)), sel: -1 }} label={L('Ders rafı: yeşil kitaplar yayında', 'Course shelf: green books are live')} /></section>
          {items.length > 0 && <ul className="cards three sec0">{sorted.map((item) => <li key={item.id} className="flex"><button type="button" disabled={busy} onClick={() => edit(item)} className="card jc">
            <span className="row sp top"><span className={`tag ${item.published ? 'ok' : 'am'}`}>{item.published ? i18n.t('Yayında') : item.practice ? L('Yapay zekâ hazırladı, onay bekliyor', 'Prepared by AI, needs approval') : i18n.t('Taslak')}</span></span>
            <span><b className="jt brk">{item.skillName ? i18n.t(item.skillName) : item.id}</b><span className="sub sm">{item.title?.[i18n.language === 'en' ? 'en' : 'tr']}</span></span>
            <span className="foot row sp"><span className="segs te" aria-hidden="true">{Array.from({ length: item.sections }, (_, index) => <i key={index} className={item.published ? 'x' : ''} />)}</span><span className="sm dim">{L(`${item.sections} bölüm`, `${item.sections} section${item.sections === 1 ? '' : 's'}`)}</span><Go /></span>
          </button></li>)}</ul>}
        </>}
    {confirmDialog}
  </main>;
}
