import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { useEffect, useState } from 'react';
import { FieldError, FormFailure, ValidatedForm } from '../../shared/forms/ValidatedForm.jsx';
import { Scene } from '../../design/Scene.jsx';
import { Ic } from '../../design/icons.jsx';
import { CompanyLogo } from '../../design/ui.jsx';
import { companyApi } from './companyApi.js';
import { CompanyMembershipPanel } from './CompanyMembershipPanel.jsx';
import { RouteStrip } from './hireUi.jsx';
import { L } from './recruitment.js';

// API'deki uzunluk sınırlarıyla aynı.
const companyLimits = { name: 160, description: 2000, sector: 120, location: 150, website: 2048 };
const emptyCompany = { name: '', description: '', sector: '', location: '', website: '' };

const statusText = {
  beklemede: 'İnceleme bekliyor',
  onaylandi: 'Şirket onaylandı',
  reddedildi: 'Başvuru reddedildi',
};

export function CompanyWorkspace({ runAuthenticated }) {
  const [companies, setCompanies] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [form, setForm] = useState(emptyCompany);
  const [editingId, setEditingId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [failure, setFailure] = useState(null);
  const [message, setMessage] = useState('');
  const [tab, setTab] = useState('info');
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    let active = true;
    runAuthenticated((token) => companyApi.mine(token))
      .then((items) => {
        if (active) {
          setCompanies(items);
        }
      })
      .catch((cause) => {
        if (active) {
          setError(cause.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [runAuthenticated]);

  function startEdit(company) {
    setCreating(false);
    setEditingId(company.id);
    setForm({ name: company.name, description: company.description ?? '', sector: company.sector ?? '', location: company.location ?? '', website: company.website ?? '' });
    setError('');
    setMessage('');
  }

  async function save(event) {
    event.preventDefault();
    setFailure(null);
    setMessage('');
    setSaving(true);
    try {
      const saved = await runAuthenticated((token) => editingId ? companyApi.update(token, editingId, form) : companyApi.create(token, form));
      setCompanies((items) => editingId ? items.map((item) => item.id === saved.id ? saved : item) : [saved, ...items]);
      setEditingId(null);
      setCreating(false);
      setForm(emptyCompany);
      setMessage(saved.verificationStatus === 'beklemede' ? L('Şirket bilgilerin kaydedildi ve incelemeye alındı.', 'Your company details were saved and sent for review.') : L('Şirket bilgilerin güncellendi.', 'Your company details were updated.'));
    } catch (cause) {
      setFailure(cause);
    } finally {
      setSaving(false);
    }
  }

  const hasCompany = companies.length > 0;
  const ownedCompanyIds = new Set(memberships.filter((item) => item.role === 'sahip' && item.status === 'aktif').map((item) => item.companyId));
  const selectedCompany = companies.find((company) => company.id === editingId) ?? companies[0];
  const showForm = !loading && (!hasCompany || editingId !== null || creating);

  function cancelForm() {
    setEditingId(null);
    setCreating(false);
    setForm(emptyCompany);
    setError('');
    setFailure(null);
  }

  function refreshAfterMembershipChange(items) {
    setMemberships(items);
    runAuthenticated((token) => companyApi.mine(token))
      .then(setCompanies)
      .catch((cause) => setError(cause.message));
  }

  const fields = [['name', i18n.t("Şirket adı"), true], ['sector', i18n.t("Sektör"), false], ['location', i18n.t('Konum'), false], ['website', `${L('Web sitesi', 'Website')} (https://)`, false]];
  const company = companies.find((item) => item.id === activeId) ?? companies[0];
  const isOwner = company ? ownedCompanyIds.has(company.id) : false;
  const pendingInvites = memberships.filter((item) => item.role === 'ise_alim' && item.status === 'beklemede').length;
  const status = company?.verificationStatus ?? 'beklemede';
  const steps = [i18n.t("Bilgiler kaydedildi"), i18n.t("İnceleme"), i18n.t("Onaylandı")];
  const stepIndex = status === 'onaylandi' ? 3 : 2;
  const checklist = company ? [[i18n.t("Şirket adı"), company.name], [i18n.t("Sektör"), company.sector], [i18n.t('Konum'), company.location], [L('Web sitesi', 'Website'), company.website], [i18n.t("Açıklama"), company.description]] : [];
  const doneCount = checklist.filter(([, value]) => value && String(value).trim()).length;
  const verifyText = status === 'onaylandi' ? i18n.t("Şirketin onaylandı. İlanlarını yayımlayabilirsin.") : status === 'reddedildi' ? i18n.t("Bilgileri düzelterek yeniden incelemeye gönderebilirsin.") : i18n.t("Şirket onaylanana kadar ilanı taslak olarak kaydedebilirsin.");
  const approval = status === 'onaylandi' ? 1 : status === 'reddedildi' ? -1 : 0;
  const stops = steps.map((text, index) => ({ id: `onay-${index}`, label: text, state: index + 1 < stepIndex ? 'done' : index + 1 > stepIndex ? 'next' : approval < 0 ? 'bad' : 'current' }));
  const formDone = [form.name, form.sector, form.location, form.website, form.description].filter((value) => value.trim()).length;
  const formFields = <>{fields.map(([name, text, required]) => <label key={name} className="f">{text}{required && ' *'}<input name={name} type={name === 'website' ? 'url' : 'text'} required={required} maxLength={companyLimits[name]} value={form[name]} onChange={(event) => setForm((current) => ({ ...current, [name]: event.target.value }))} /><FieldError name={name} /></label>)}
    <label className="f span2">{i18n.t("Açıklama")}<textarea name="description" maxLength={companyLimits.description} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} rows={5} /><FieldError name="description" /></label>{failure && <div className="span2"><FormFailure failure={failure} /></div>}</>;
  const tabButton = (key, text, extra) => <button type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>{text}{extra}</button>;
  return <main className="in company">
    {error && <p role="alert" className="msg bad mb-4">{error}</p>}
    {message && <p role="status" className="msg ok mb-4">{message}</p>}
    {loading ? <PathoraLoader message={i18n.t('Şirket bilgilerin yükleniyor…')} />
      : !hasCompany || creating ? <section aria-labelledby="company-form-title">
        <div className="ph"><h1 id="company-form-title">{hasCompany ? i18n.t("Yeni şirket ekle") : i18n.t("Şirketini tanıt")}</h1><p className="sub">{i18n.t("Şirket bilgilerini kaydet. Yönetici incelemesinden sonra ilan yayımlayabileceksin.")}</p></div>
        <div className="buildg"><ValidatedForm onSubmit={save} failure={failure} className="card two g18">{formFields}<div className="row wrap span2"><button disabled={saving} type="submit" className="btn a">{saving ? i18n.t('Kaydediliyor...') : i18n.t("Şirketi kaydet")}</button>{hasCompany && <button type="button" onClick={cancelForm} className="btn g">{i18n.t("Vazgeç")}</button>}</div></ValidatedForm>
          <aside className="card on left stickcol"><Scene name="office" tone="dark" eager state={{ done: formDone, total: 5, ok: 0 }} label={L(`Şirket binası: 5 kattan ${formDone} tanesi hazır`, `Company building: ${formDone} of 5 floors ready`)} /><p className="sub pad">{L('Doldurduğun her bilgi binaya bir kat ekler.', 'Every detail you fill in adds a floor.')}</p></aside></div>
      </section> : <>
        <header className={`card on today cohead ${status === 'onaylandi' ? 'plain' : ''}`}>
          <div className="tx"><CompanyLogo name={company.name} /><h1 className="brk">{company.name}</h1>
            <p className="meta">{company.sector && <span><Ic n="jobs" />{company.sector}</span>}{company.location && <span><Ic n="pin" />{company.location}</span>}{company.website && <span><Ic n="globe" /><a href={company.website} target="_blank" rel="noopener noreferrer" className="brk">{company.website.replace(/^https?:\/\//, '')}</a></span>}</p>
            <p><span className={`tag ${approval > 0 ? 'ok' : approval < 0 ? 'no' : 'am'}`}>{approval > 0 && <Ic n="ok" s={14} />}{i18n.t(statusText[status] ?? status)}</span></p>
            <p className="sub">{verifyText}</p>
            {(companies.length > 1 || ownedCompanyIds.size > 0) && <div className="row wrap act">{companies.length > 1 && companies.map((item) => <button key={item.id} type="button" aria-pressed={item.id === company.id} onClick={() => { setActiveId(item.id); setEditingId(null); }} className="chip dk">{item.name}</button>)}{ownedCompanyIds.size > 0 && <button type="button" onClick={() => { setEditingId(null); setCreating(true); setForm(emptyCompany); setError(''); }} className="btn g sm"><Ic n="plus" s={18} />{i18n.t("Başka şirket ekle")}</button>}</div>}</div>
          <Scene name="office" tone="dark" eager state={{ done: editingId === company.id ? formDone : doneCount, total: checklist.length, ok: approval }} label={L(`Şirket binası: ${checklist.length} kattan ${doneCount} tanesi hazır`, `Company building: ${doneCount} of ${checklist.length} floors ready`)} />
          {status !== 'onaylandi' && <RouteStrip stops={stops} label={i18n.t("Şirket onay durumu")} />}
        </header>
        <div role="tablist" className="seg big cotabs">{tabButton('info', i18n.t("Şirket bilgileri"))}{tabButton('team', i18n.t("Şirket ekibi"), pendingInvites > 0 && <span className="cnt am">{pendingInvites}</span>)}</div>
        {tab === 'info' && <div className={doneCount < checklist.length ? 'side3' : ''}>
          <section className="card stack g18" aria-labelledby="info-title"><div className="row sp wrap"><h2 id="info-title">{editingId === company.id ? i18n.t("Şirketi düzenle") : i18n.t("Kayıtlı şirket bilgileri")}</h2>{isOwner && editingId !== company.id && <button type="button" onClick={() => startEdit(company)} className="btn g sm"><Ic n="edit" s={18} />{i18n.t("Bilgileri düzenle")}</button>}</div>
            {editingId === company.id ? <ValidatedForm onSubmit={save} failure={failure} className="two g18">{formFields}<div className="row wrap span2"><button disabled={saving} type="submit" className="btn a">{saving ? i18n.t('Kaydediliyor...') : i18n.t("Değişiklikleri kaydet")}</button><button type="button" onClick={cancelForm} className="btn g">{i18n.t("Vazgeç")}</button></div></ValidatedForm>
              : <dl className="kv wide3 list">{checklist.map(([text, value]) => <div key={text}><dt>{text}</dt><dd className="pre">{value || <span className="dim">{L('Eklenmedi', 'Not added')}</span>}</dd></div>)}</dl>}</section>
          {doneCount < checklist.length && <aside className="card stack g18" aria-labelledby="progress-title"><h2 id="progress-title" className="h3">{i18n.t("Profil tamamlama")}</h2>
            <p className="big">{doneCount}<small>/{checklist.length}</small></p>
            <div role="progressbar" aria-label={i18n.t("Profil tamamlama")} aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={checklist.length} className="segs te">{checklist.map(([text], index) => <i key={text} className={index < doneCount ? 'x' : ''} />)}</div>
            <ul className="stack">{checklist.map(([text, value]) => { const ok = value && String(value).trim(); return <li key={text} className={`row ${ok ? '' : 'dim'}`}>{ok ? <Ic n="ok" s={18} /> : <span className="nochk" />}<span>{text}</span></li>; })}</ul>
            <p className="sm dim">{L('Eksik her bilgi, binada boş bir kat olarak görünür.', 'Every missing detail is an empty floor in the building.')}</p></aside>}
        </div>}
      </>}
    {/* Şirketi olmayan işveren, kendisine gelen daveti form ekranının üstünde görür. */}
    <div hidden={hasCompany && (creating || tab !== 'team')} className={hasCompany ? '' : 'first'}><CompanyMembershipPanel onlyInvites={!hasCompany} companies={companies} activeCompanyId={company?.id} runAuthenticated={runAuthenticated} onMembershipsChange={refreshAfterMembershipChange} /></div>
  </main>;
}
