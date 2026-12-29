import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import { providerName, resourceTitle } from '../../shared/i18n/catalogName.js';
import i18n from '../../i18n.js';
import { useEffect, useMemo, useState } from 'react';
import { FieldError, FormFailure, ValidatedForm } from '../../shared/forms/ValidatedForm.jsx';
import { Scene } from '../../design/Scene.jsx';
import { Ic } from '../../design/icons.jsx';
import { Back } from '../../design/ui.jsx';
import { request } from '../../shared/api/request.js';
import { isStale } from '../admin/adminContent.js';
import { RetryNote } from '../marketplace/hireUi.jsx';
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
  return <fieldset className="f"><legend>{legend}</legend><div className="row wrap chips">{options.map(([key, text]) => <label key={key} className="chip rad"><input type="radio" name={name} checked={value === key} onChange={() => onChange(key)} className="sr-only" />{text}</label>)}</div></fieldset>;
}

function ResourceForm({ initial, editingId, skills, resources, saving, failure, onSave, onCancel }) {
  const [form, setForm] = useState(initial);
  const set = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const twin = form.url.trim() && resources.find((item) => item.id !== editingId && item.skillId === form.skillId && sameUrl(item.url) === sameUrl(form.url));
  return <ValidatedForm onSubmit={() => onSave(form)} failure={failure}>
    <Back onClick={onCancel}>{L('Kaynaklara dön', 'Back to resources')}</Back>
    <div className="ph"><h1>{editingId ? i18n.t('Kaynağı düzenle') : i18n.t('Yeni kaynak ekle')}</h1></div>
    <div className="jd2">
      <div className="card stack g22">
        <label className="f">{L('Hangi beceriyi öğretiyor?', 'Which skill does it teach?')}<select name="skillId" required value={form.skillId} onChange={(event) => set('skillId', event.target.value)}><option value="">{i18n.t('Beceri seç')}</option>{skills.map((skill) => <option key={skill.id} value={skill.id}>{i18n.t(skill.name)}</option>)}</select><FieldError name="skillId" /></label>
        <div className="stack tight2"><label className="f">{L('Bağlantı (https://)', 'Link (https://)')}<input name="url" required type="url" maxLength={2048} value={form.url} onChange={(event) => set('url', event.target.value)} /><FieldError name="url" /></label>{/^https:\/\/.+\..+/.test(form.url) && <a href={form.url} target="_blank" rel="noopener noreferrer" className="lk sm self"><Ic n="link" s={18} />{L('Bağlantıyı dene', 'Test the link')}</a>}{twin && <p className="msg">{L(`Bu bağlantı zaten kayıtlı: ${twin.title}`, `This link is already saved: ${twin.title}`)}</p>}</div>
        <div className="two"><label className="f">{i18n.t('Kaynak başlığı')}<input name="title" required minLength={5} maxLength={160} value={form.title} onChange={(event) => set('title', event.target.value)} /><FieldError name="title" /></label><label className="f">{L('Hazırlayan', 'Provider')}<input name="provider" required minLength={2} maxLength={100} placeholder={L('Örneğin: BTK Akademi', 'For example: freeCodeCamp')} value={form.provider} onChange={(event) => set('provider', event.target.value)} /><FieldError name="provider" /></label></div>
        <Choice name="type" value={form.type} onChange={(value) => set('type', value)} /><Choice name="level" value={form.level} onChange={(value) => set('level', value)} /><Choice name="language" value={form.language} onChange={(value) => set('language', value)} />
        <div className="row wrap flags"><label className="ck"><input type="checkbox" checked={form.active} onChange={(event) => set('active', event.target.checked)} /><span>{L('Adaylar görsün', 'Visible to candidates')}</span></label><label className="ck"><input type="checkbox" checked={form.paid} onChange={(event) => set('paid', event.target.checked)} /><span>{L('Ücretli', 'Paid')}</span></label></div>
      </div>
      <div className="stack g18 stickcol formside">
        <section className="card left chaincard max-lg:hidden"><Scene name="chain" eager state={form.active ? { live: 1, stale: 0, hidden: 0 } : { live: 0, stale: 0, hidden: 1 }} label={form.active ? L('Yeşil zincir: adaylar görecek', 'Green chain: candidates will see it') : L('Gri zincir: adaylar görmeyecek', 'Grey chain: candidates will not see it')} /></section>
        <FormFailure failure={failure} />
        <div className="stack"><button type="submit" disabled={saving} className="btn a wide">{saving ? i18n.t('Kaydediliyor...') : i18n.t('Kaydet')}</button><button type="button" onClick={onCancel} className="btn g wide">{i18n.t('Vazgeç')}</button></div>
      </div>
    </div>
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

  const healthy = groups.live.length - groups.stale.length;
  return <main className="in">
    {error && (failed ? <RetryNote tone="bad" onRetry={() => setReloadKey((key) => key + 1)}>{error}</RetryNote> : <p role="alert" className="msg bad mb-4">{error}</p>)}
    {message && <p role="status" className="msg ok mb-4">{message}</p>}
    {loading ? <PathoraLoader message={i18n.t('Kaynaklar getiriliyor…')} /> : failed ? null
      : form ? <ResourceForm key={form.id ?? 'new'} initial={form.values} editingId={form.id} skills={skills} resources={resources} saving={workingId !== null} failure={failure} onCancel={() => { setForm(null); setError(''); setFailure(null); }} onSave={(values) => save(form.id, values, values.active ? L('Kaynak kaydedildi. Adaylar görebilir.', 'Resource saved. Candidates can see it.') : L('Kaynak kaydedildi. Adaylar göremez.', 'Resource saved. Candidates cannot see it.'))} />
        : <>
          <section className="card skh"><div className="stack tx2"><h1>{L(`${resources.length} kaynak`, `${resources.length} resources`)}</h1>
            <ul className="legend lite chainl"><li>{L(`${groups.live.length} yayında`, `${groups.live.length} live`)}</li>{groups.stale.length > 0 && <li className="gl">{L(`${groups.stale.length} kontrol bekliyor`, `${groups.stale.length} due for a check`)}</li>}{groups.hidden.length > 0 && <li className="wt">{L(`${groups.hidden.length} gizli`, `${groups.hidden.length} hidden`)}</li>}</ul>
            <button type="button" onClick={() => open(blank)} className="btn a self"><Ic n="plus" s={20} />{L('Yeni kaynak', 'New resource')}</button></div>
            <Scene name="chain" eager state={{ live: healthy, stale: groups.stale.length, hidden: groups.hidden.length }} label={L('Kaynak zinciri: yeşil halkalar yayında, sarılar kontrol bekliyor, griler gizli', 'Resource chain: green links are live, amber are due for a check, grey are hidden')} /></section>
          <div className="stack g18 filters"><label className="search wide2"><Ic n="find" /><span className="sr">{i18n.t('Kaynaklarda ara')}</span><input value={search} onChange={(event) => { setSearch(event.target.value); setLimit(30); }} placeholder={L('Kaynak veya beceri ara', 'Search resources or skills')} /></label>
            <div role="group" aria-label={L('Filtre', 'Filter')} className="row wrap chips">{tabs.map(([key, text, count]) => <button key={key} type="button" aria-pressed={show === key} onClick={() => { setShow(key); setLimit(30); }} className="chip">{text}<span className="cnt">{count}</span></button>)}</div></div>
          {show === 'missing' ? visibleMissing.length === 0 ? <p className="card sub">{needle ? L('Bu adla eşleşen beceri yok.', 'No skill matches.') : L('Her becerinin en az bir kaynağı var.', 'Every skill has at least one resource.')}</p>
            : <div className="card stack"><p className="sub">{L('Kaynak eklemek için beceriye dokun.', 'Pick a skill to add a resource.')}</p><ul className="row wrap chips">{visibleMissing.map((skill) => <li key={skill.id}><button type="button" onClick={() => open({ ...blank, skillId: skill.id })} className="chip pickskill"><Ic n="plus" s={18} />{i18n.t(skill.name)}</button></li>)}</ul></div>
            : visible.length === 0 ? <p className="card sub">{i18n.t('Kaynak bulunamadı.')}</p>
              : <><ul className="card list resl">{visible.slice(0, limit).map((item) => <li key={item.id}>
                <div className="stack tight2"><a href={/^https:\/\//i.test(item.url) ? item.url : undefined} target="_blank" rel="noopener noreferrer" className="resn brk">{resourceTitle(item)}<Ic n="link" s={16} /></a><p className="sm dim"><b>{skillNames.has(item.skillId) ? i18n.t(skillNames.get(item.skillId)) : i18n.t('Bilinmeyen beceri')}</b>, {[providerName(item), optionName('type', item.type), optionName('level', item.level), optionName('language', item.language), item.paid ? L('Ücretli', 'Paid') : null].filter(Boolean).join(', ')}</p></div>
                <div className="stack tight2 rest"><span className={`tag ${item.active ? isStale(item) ? 'am' : 'ok' : ''}`}>{item.active ? i18n.t('Yayında') : L('Gizli', 'Hidden')}</span>{item.checkedOn && <span className={`sm ${isStale(item) ? 'over' : 'dim'}`}>{L('Kontrol:', 'Checked:')} {formatDate(item.checkedOn)}</span>}</div>
                <div className="row wrap resa">{item.active && isStale(item) && <button type="button" disabled={workingId === item.id} onClick={() => save(item.id, toForm(item), L('Kontrol tarihi bugün olarak kaydedildi.', 'Marked as checked today.'))} className="btn g sm"><Ic n="ok" s={18} />{L('Bağlantı çalışıyor', 'Link works')}</button>}<button type="button" disabled={workingId === item.id} onClick={() => save(item.id, { ...toForm(item), active: !item.active }, item.active ? L('Kaynak gizlendi.', 'Resource hidden.') : L('Kaynak yayında.', 'Resource is live.'))} className="btn t sm">{item.active ? L('Gizle', 'Hide') : L('Yayınla', 'Publish')}</button><button type="button" onClick={() => open(toForm(item), item.id)} className="btn g sm"><Ic n="edit" s={18} />{i18n.t('Düzenle')}</button></div>
              </li>)}</ul>{visible.length > limit && <button type="button" onClick={() => setLimit((count) => count + 30)} className="btn g sec1">{L(`Daha fazla göster (${visible.length - limit})`, `Show more (${visible.length - limit})`)}</button>}</>}
        </>}
  </main>;
}
