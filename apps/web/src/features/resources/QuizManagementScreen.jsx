import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { useEffect, useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { useConfirm } from '../../shared/ui/ConfirmDialog.jsx';
import { request } from '../../shared/api/request.js';
import { Mark, alertBox, btnOutline, btnPrimary, noticeBox } from '../marketplace/employerUi.jsx';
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
  return <main data-dirty={Boolean(bank) && dirty} className="mx-auto max-w-7xl px-5 py-7 sm:px-8">
    {error && <div role="alert" className={`${alertBox} mb-5 flex flex-wrap items-center justify-between gap-3`}><span>{error}</span>{failed && <button type="button" onClick={() => setReloadKey((key) => key + 1)} className={btnOutline}>{i18n.t('Yeniden dene')}</button>}</div>}
    {notice && <p role="status" className={`${noticeBox} mb-5`}>{notice}</p>}
    {loading ? <PathoraLoader message={i18n.t('Dersler getiriliyor…')} /> : failed ? null
      : bank ? <CourseEditor bank={bank} isNew={bankId === null} skills={bankId === null ? free : skills} dirty={dirty} busy={busy} onChange={change} onSave={save} onBack={leave} />
        : <>
          <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-3xl font-semibold text-ink">{L(`${items.length} ders`, `${items.length} courses`)}</h1><button type="button" onClick={() => start()} className={btnPrimary}><Plus size={18} aria-hidden="true" />{L('Yeni ders', 'New course')}</button></div>
          {items.length === 0 ? <p className="mt-5 rounded-md border border-line-strong bg-surface p-8 text-base text-muted">{L('Henüz ders yok.', 'No courses yet.')}</p>
            : <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{sorted.map((item) => <li key={item.id}><button type="button" disabled={busy} onClick={() => edit(item)} className="flex h-full w-full flex-col rounded-md border border-line-strong bg-surface p-5 text-left hover:border-ink disabled:opacity-60">
              <span className="flex w-full items-center justify-between gap-3"><Mark tone={item.published ? 'bg-ok' : 'bg-accent'}>{item.published ? i18n.t('Yayında') : item.practice ? L('Yapay zekâ hazırladı, onay bekliyor', 'Prepared by AI, needs approval') : i18n.t('Taslak')}</Mark><ArrowRight size={18} className="text-link" aria-hidden="true" /></span>
              <span className="mt-3 block font-display text-2xl font-semibold leading-tight text-ink [overflow-wrap:anywhere]">{item.skillName ? i18n.t(item.skillName) : item.id}</span><span className="mt-1 block text-base text-muted">{item.title?.[i18n.language === 'en' ? 'en' : 'tr']}</span>
              <span className="mt-auto flex w-full items-center gap-1 pt-5" aria-hidden="true">{Array.from({ length: item.sections }, (_, index) => <span key={index} className={`h-2 flex-1 rounded-sm ${item.published ? 'bg-stage-3' : 'bg-stage-1'}`} />)}</span><span className="mt-2 text-sm text-soft">{L(`${item.sections} bölüm`, `${item.sections} section${item.sections === 1 ? '' : 's'}`)}</span>
            </button></li>)}</ul>}
        </>}
    {confirmDialog}
  </main>;
}
