import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import { providerName, resourceTitle } from '../../shared/i18n/catalogName.js';
import i18n from '../../i18n.js';
import { useEffect, useMemo, useState } from 'react';
import { FieldError, FormFailure, ValidatedForm } from '../../shared/forms/ValidatedForm.jsx';
import { ArrowLeft, Check, ExternalLink, Pencil, Plus, Search } from 'lucide-react';
import { request } from '../../shared/api/request.js';
import { isStale } from '../admin/adminContent.js';
import { Mark, alertBox, btnOutline, btnPrimary, btnSmall, field, label as labelCls, noticeBox, warnBox } from '../marketplace/employerUi.jsx';
import { L, formatDate } from '../marketplace/recruitment.js';

const blank = { skillId: '', title: '', url: '', provider: '', type: 'kurs', language: 'tr', level: 'baslangic', paid: false, active: true };
const choices = () => ({
  type: [L('Tür', 'Type'), [['kurs', L('Kurs', 'Course')], ['video', 'Video'], ['makale', L('Makale', 'Article')], ['dokumantasyon', L('Doküman', 'Docs')], ['uygulama', L('Uygulama', 'Practice')]]],
  level: [L('Düzey', 'Level'), [['baslangic', L('Başlangıç', 'Beginner')], ['orta', L('Orta', 'Intermediate')], ['ileri', L('İleri', 'Advanced')]]],
  language: [L('Dil', 'Language'), [['tr', L('Türkçe', 'Turkish')], ['en', L('İngilizce', 'English')]]],
});
const optionName = (group, value) => choices()[group][1].find(([key]) => key === value)?.[1] ?? value;
const toForm = (item) => Object.fromEntries(Object.keys(blank).map((key) => [key, item[key]]));
const sameUrl = (url) => url.trim().replace(/\/+$/, '').toLowerCase();

function Choice({ name, value, onChange }) {
  const [legend, options] = choices()[name];
  return <fieldset><legend className={labelCls}>{legend}</legend><div className="mt-2 flex flex-wrap gap-2">{options.map(([key, text]) => <label key={key} className={`inline-flex min-h-11 cursor-pointer items-center rounded-md border px-4 text-base font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink ${value === key ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink hover:bg-wash'}`}><input type="radio" name={name} checked={value === key} onChange={() => onChange(key)} className="sr-only" />{text}</label>)}</div></fieldset>;
}

function ResourceForm({ initial, editingId, skills, resources, saving, failure, onSave, onCancel }) {
  const [form, setForm] = useState(initial);
  const set = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const twin = form.url.trim() && resources.find((item) => item.id !== editingId && item.skillId === form.skillId && sameUrl(item.url) === sameUrl(form.url));
  return <ValidatedForm onSubmit={() => onSave(form)} failure={failure} className="mx-auto max-w-3xl">
    <button type="button" onClick={onCancel} className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-link hover:text-ink"><ArrowLeft size={18} aria-hidden="true" />{L('Kaynaklara dön', 'Back to resources')}</button>
    <h1 className="mt-1 font-display text-3xl font-semibold text-ink">{editingId ? i18n.t('Kaynağı düzenle') : i18n.t('Yeni kaynak ekle')}</h1>
    <div className="mt-6 space-y-6 rounded-md border border-line-strong bg-surface p-5 sm:p-7">
      <label className={labelCls}>{L('Hangi beceriyi öğretiyor?', 'Which skill does it teach?')}<select name="skillId" required value={form.skillId} onChange={(event) => set('skillId', event.target.value)} className={field}><option value="">{i18n.t('Beceri seç')}</option>{skills.map((skill) => <option key={skill.id} value={skill.id}>{i18n.t(skill.name)}</option>)}</select><FieldError name="skillId" /></label>
      <div><label className={labelCls}>{L('Bağlantı (https://)', 'Link (https://)')}<input name="url" required type="url" maxLength={2048} value={form.url} onChange={(event) => set('url', event.target.value)} className={field} /><FieldError name="url" /></label>{/^https:\/\/.+\..+/.test(form.url) && <a href={form.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-link hover:underline"><ExternalLink size={16} aria-hidden="true" />{L('Bağlantıyı dene', 'Test the link')}</a>}{twin && <p className={`${warnBox} mt-2`}>{L(`Bu bağlantı zaten kayıtlı: ${twin.title}`, `This link is already saved: ${twin.title}`)}</p>}</div>
      <div className="grid gap-6 sm:grid-cols-2"><label className={labelCls}>{i18n.t('Kaynak başlığı')}<input name="title" required minLength={5} maxLength={160} value={form.title} onChange={(event) => set('title', event.target.value)} className={field} /><FieldError name="title" /></label><label className={labelCls}>{L('Hazırlayan', 'Provider')}<input name="provider" required minLength={2} maxLength={100} placeholder={L('Örneğin: BTK Akademi', 'For example: freeCodeCamp')} value={form.provider} onChange={(event) => set('provider', event.target.value)} className={field} /><FieldError name="provider" /></label></div>
      <Choice name="type" value={form.type} onChange={(value) => set('type', value)} /><Choice name="level" value={form.level} onChange={(value) => set('level', value)} /><Choice name="language" value={form.language} onChange={(value) => set('language', value)} />
      <div className="flex flex-wrap gap-x-8 gap-y-1 border-t border-line pt-4"><label className="flex min-h-11 items-center gap-3 text-base text-ink"><input type="checkbox" className="size-5 accent-ink" checked={form.active} onChange={(event) => set('active', event.target.checked)} />{L('Adaylar görsün', 'Visible to candidates')}</label><label className="flex min-h-11 items-center gap-3 text-base text-ink"><input type="checkbox" className="size-5 accent-ink" checked={form.paid} onChange={(event) => set('paid', event.target.checked)} />{L('Ücretli', 'Paid')}</label></div>
    </div>
    <div className="mt-5"><FormFailure failure={failure} /></div>
    <div className="mt-5 flex flex-wrap gap-3"><button type="submit" disabled={saving} className={`${btnPrimary} min-h-12`}>{saving ? i18n.t('Kaydediliyor...') : i18n.t('Kaydet')}</button><button type="button" onClick={onCancel} className={`${btnOutline} min-h-12`}>{i18n.t('Vazgeç')}</button></div>
  </ValidatedForm>;
}

export function ResourceManagementScreen({ runAuthenticated }) {
  const [resources, setResources] = useState([]);
  const [skills, setSkills] = useState([]);
  const [form, setForm] = useState(null);
  const [show, setShow] = useState(() => new URLSearchParams(window.location.search).get('show') ?? 'all');
  const [search, setSearch] = useState('');
  const [limit, setLimit] = useState(30);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [workingId, setWorkingId] = useState(null);
  const [error, setError] = useState('');
  const [failure, setFailure] = useState(null);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    runAuthenticated((token) => Promise.all([request('learning-resources', 'manage', { token }), request('learning-resources', 'manage/skills', { token })]))
      .then(([items, catalog]) => { if (active) { setResources(items); setSkills([...catalog].sort((left, right) => left.name.localeCompare(right.name, 'tr'))); setFailed(false); setError(''); } })
      .catch((cause) => { if (active) { setFailed(true); setError(cause.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [runAuthenticated, reloadKey]);

  const skillNames = useMemo(() => new Map(skills.map((skill) => [skill.id, skill.name])), [skills]);
  const covered = new Set(resources.filter((item) => item.active).map((item) => item.skillId));
  const missing = skills.filter((skill) => !covered.has(skill.id));
  const groups = { all: resources, live: resources.filter((item) => item.active), hidden: resources.filter((item) => !item.active), stale: resources.filter((item) => item.active && isStale(item)) };
  const tabs = [['all', L('Hepsi', 'All'), resources.length], ['live', i18n.t('Yayında'), groups.live.length], ['hidden', L('Gizli', 'Hidden'), groups.hidden.length], ['stale', L('Kontrol zamanı', 'Needs a check'), groups.stale.length], ['missing', L('Kaynağı olmayan beceriler', 'Skills with no resource'), missing.length]];
  const needle = search.trim().toLocaleLowerCase('tr-TR');
  const has = (text) => text.toLocaleLowerCase('tr-TR').includes(needle);
  const visible = (groups[show] ?? resources).filter((item) => has(`${item.title} ${resourceTitle(item)} ${item.provider} ${skillNames.get(item.skillId) ?? ''}`));
  const visibleMissing = missing.filter((skill) => has(skill.name));

  function open(values, id = null) {
    setForm({ id, values });
    setError('');
    setMessage('');
    window.scrollTo(0, 0);
  }

  async function save(id, values, text) {
    setWorkingId(id ?? 'new');
    setError('');
    setFailure(null);
    setMessage('');
    try {
      const saved = await runAuthenticated((token) => request('learning-resources', id ?? '', { method: id ? 'PUT' : 'POST', token, body: values }));
      setResources((current) => [...current.filter((item) => item.id !== saved.id), saved].sort((a, b) => a.title.localeCompare(b.title, 'tr')));
      setForm(null);
      setMessage(text);
    } catch (cause) {
      if (form) { setFailure(cause); return; }
      setError(cause.message);
      window.scrollTo(0, 0);
    } finally {
      setWorkingId(null);
    }
  }

  return <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8">
    {error && <div role="alert" className={`${alertBox} mb-5 flex flex-wrap items-center justify-between gap-3`}><span>{error}</span>{failed && <button type="button" onClick={() => setReloadKey((key) => key + 1)} className={btnOutline}>{i18n.t('Yeniden dene')}</button>}</div>}
    {message && <p role="status" className={`${noticeBox} mb-5`}>{message}</p>}
    {loading ? <PathoraLoader message={i18n.t('Kaynaklar getiriliyor…')} /> : failed ? null
      : form ? <ResourceForm key={form.id ?? 'new'} initial={form.values} editingId={form.id} skills={skills} resources={resources} saving={workingId !== null} failure={failure} onCancel={() => { setForm(null); setError(''); setFailure(null); }} onSave={(values) => save(form.id, values, values.active ? L('Kaynak kaydedildi. Adaylar görebilir.', 'Resource saved. Candidates can see it.') : L('Kaynak kaydedildi. Adaylar göremez.', 'Resource saved. Candidates cannot see it.'))} />
        : <>
          <h1 className="sr-only">{i18n.t('Eğitim kaynakları')}</h1>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-md border border-line-strong bg-surface px-3 text-muted focus-within:border-ink focus-within:ring-1 focus-within:ring-ink sm:max-w-md"><Search size={19} aria-hidden="true" /><span className="sr-only">{i18n.t('Kaynaklarda ara')}</span><input value={search} onChange={(event) => { setSearch(event.target.value); setLimit(30); }} placeholder={L('Kaynak veya beceri ara', 'Search resources or skills')} className="w-full min-w-0 bg-transparent text-base text-ink placeholder:text-soft focus:outline-none" /></label>
            <button type="button" onClick={() => open(blank)} className={`${btnPrimary} ml-auto max-sm:w-full`}><Plus size={18} aria-hidden="true" />{L('Yeni kaynak', 'New resource')}</button>
          </div>
          <div role="group" aria-label={L('Filtre', 'Filter')} className="mt-4 flex flex-wrap gap-2">{tabs.map(([key, text, count]) => <button key={key} type="button" aria-pressed={show === key} onClick={() => { setShow(key); setLimit(30); }} className={`inline-flex min-h-11 items-center gap-2 rounded-md border px-3.5 text-sm font-semibold ${show === key ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink hover:bg-wash'}`}>{text}<span className="tabular-nums opacity-75">{count}</span></button>)}</div>
          {show === 'missing' ? visibleMissing.length === 0 ? <p className="mt-5 rounded-md border border-line-strong bg-surface p-8 text-base text-muted">{needle ? L('Bu adla eşleşen beceri yok.', 'No skill matches.') : L('Her becerinin en az bir kaynağı var.', 'Every skill has at least one resource.')}</p>
            : <><p className="mt-5 text-base text-muted">{L('Kaynak eklemek için beceriye dokun.', 'Pick a skill to add a resource.')}</p><ul className="mt-3 flex flex-wrap gap-2">{visibleMissing.map((skill) => <li key={skill.id}><button type="button" onClick={() => open({ ...blank, skillId: skill.id })} className={btnSmall + ' min-h-11'}><Plus size={16} aria-hidden="true" />{i18n.t(skill.name)}</button></li>)}</ul></>
            : visible.length === 0 ? <p className="mt-5 rounded-md border border-line-strong bg-surface p-8 text-base text-muted">{i18n.t('Kaynak bulunamadı.')}</p>
              : <><ul className="mt-5 divide-y divide-line rounded-md border border-line-strong bg-surface">{visible.slice(0, limit).map((item) => <li key={item.id} className="grid items-center gap-x-6 gap-y-3 p-4 sm:px-5 lg:grid-cols-[minmax(0,1fr)_170px_350px]">
                <div className="min-w-0"><a href={/^https:\/\//i.test(item.url) ? item.url : undefined} target="_blank" rel="noopener noreferrer" className="text-base font-semibold text-ink [overflow-wrap:anywhere] hover:underline">{resourceTitle(item)}<ExternalLink size={14} className="ml-1.5 inline text-soft" aria-hidden="true" /></a><p className="text-sm text-muted"><strong className="font-semibold text-link">{skillNames.has(item.skillId) ? i18n.t(skillNames.get(item.skillId)) : i18n.t('Bilinmeyen beceri')}</strong>, {[providerName(item), optionName('type', item.type), optionName('level', item.level), optionName('language', item.language), item.paid ? L('Ücretli', 'Paid') : null].filter(Boolean).join(', ')}</p></div>
                <div><Mark tone={item.active ? 'bg-ok' : 'bg-soft'}>{item.active ? i18n.t('Yayında') : L('Gizli', 'Hidden')}</Mark>{item.checkedOn && <p className={`text-sm ${isStale(item) ? 'font-semibold text-danger' : 'text-soft'}`}>{L('Kontrol:', 'Checked:')} {formatDate(item.checkedOn)}</p>}</div>
                <div className="flex flex-wrap gap-2 lg:justify-end">{item.active && isStale(item) && <button type="button" disabled={workingId === item.id} onClick={() => save(item.id, toForm(item), L('Kontrol tarihi bugün olarak kaydedildi.', 'Marked as checked today.'))} className={btnSmall}><Check size={16} aria-hidden="true" />{L('Bağlantı çalışıyor', 'Link works')}</button>}<button type="button" disabled={workingId === item.id} onClick={() => save(item.id, { ...toForm(item), active: !item.active }, item.active ? L('Kaynak gizlendi.', 'Resource hidden.') : L('Kaynak yayında.', 'Resource is live.'))} className={btnSmall}>{item.active ? L('Gizle', 'Hide') : L('Yayınla', 'Publish')}</button><button type="button" onClick={() => open(toForm(item), item.id)} className={btnSmall}><Pencil size={15} aria-hidden="true" />{i18n.t('Düzenle')}</button></div>
              </li>)}</ul>{visible.length > limit && <button type="button" onClick={() => setLimit((count) => count + 30)} className={`${btnOutline} mt-4`}>{L(`Daha fazla göster (${visible.length - limit})`, `Show more (${visible.length - limit})`)}</button>}</>}
        </>}
  </main>;
}
