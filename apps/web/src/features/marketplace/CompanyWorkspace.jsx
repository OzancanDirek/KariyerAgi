import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { useEffect, useState } from 'react';
import { FieldError, FormFailure, ValidatedForm } from '../../shared/forms/ValidatedForm.jsx';
import { companyApi } from './companyApi.js';
import { CompanyMembershipPanel } from './CompanyMembershipPanel.jsx';
import { Check, Globe, MapPin, Plus, Tag } from 'lucide-react';
import { alertBox, btnOutline, btnPrimary, field, label as labelCls, noticeBox } from './employerUi.jsx';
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
  const tabCls = (on) => `-mb-px inline-flex min-h-12 items-center gap-2 border-b-2 px-4 text-base font-semibold transition-colors ${on ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'}`;
  const card = 'rounded-lg border border-line-strong bg-surface p-5 sm:p-6';
  const formFields = <>{fields.map(([name, text, required]) => <label key={name} className={labelCls}>{text}{required && ' *'}<input name={name} type={name === 'website' ? 'url' : 'text'} required={required} maxLength={companyLimits[name]} value={form[name]} onChange={(event) => setForm((current) => ({ ...current, [name]: event.target.value }))} className={field} /><FieldError name={name} /></label>)}
    <label className={`${labelCls} sm:col-span-2`}>{i18n.t("Açıklama")}<textarea name="description" maxLength={companyLimits.description} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} rows={5} className={`${field} leading-7`} /><FieldError name="description" /></label>{failure && <div className="sm:col-span-2"><FormFailure failure={failure} /></div>}</>;
  return <main className="mx-auto flex max-w-6xl flex-col px-5 py-8 sm:px-8 md:py-10">
    {error && <p role="alert" className={`${alertBox} mb-5`}>{error}</p>}
    {message && <p role="status" className={`${noticeBox} mb-5`}>{message}</p>}
    {loading ? <PathoraLoader message={i18n.t('Şirket bilgilerin yükleniyor…')} />
      : !hasCompany || creating ? <section className="page-in" aria-labelledby="company-form-title">
        <h1 id="company-form-title" className="font-display text-4xl font-semibold text-ink sm:text-5xl">{hasCompany ? i18n.t("Yeni şirket ekle") : i18n.t("Şirketini tanıt")}</h1>
        <p className="mt-3 max-w-[56ch] text-base leading-7 text-muted">{i18n.t("Şirket bilgilerini kaydet. Yönetici incelemesinden sonra ilan yayımlayabileceksin.")}</p>
        <ValidatedForm onSubmit={save} failure={failure} className={`${card} mt-8 grid max-w-3xl gap-4 sm:grid-cols-2`}>{formFields}<div className="flex flex-wrap gap-3 sm:col-span-2"><button disabled={saving} type="submit" className={btnPrimary}>{saving ? i18n.t('Kaydediliyor...') : i18n.t("Şirketi kaydet")}</button>{hasCompany && <button type="button" onClick={cancelForm} className={btnOutline}>{i18n.t("Vazgeç")}</button>}</div></ValidatedForm>
      </section> : <>
        <header className="page-in rounded-lg bg-ink p-6 text-white sm:p-8">
          <div className="flex flex-wrap items-start gap-5">
            <span aria-hidden="true" className="flex size-20 shrink-0 items-center justify-center rounded-lg bg-white font-display text-4xl font-semibold text-ink">{company.name.trim().charAt(0).toLocaleUpperCase('tr-TR')}</span>
            <div className="min-w-0 flex-[1_1_13rem]"><h1 className="font-display text-3xl font-semibold leading-tight [overflow-wrap:anywhere] sm:text-4xl">{company.name}</h1>
              <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-base text-white/80">{company.sector && <span className="inline-flex items-center gap-1.5"><Tag size={16} aria-hidden="true" />{company.sector}</span>}{company.location && <span className="inline-flex items-center gap-1.5"><MapPin size={16} aria-hidden="true" />{company.location}</span>}{company.website && <span className="inline-flex items-center gap-1.5"><Globe size={16} aria-hidden="true" /><a href={company.website} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">{company.website.replace(/^https?:\/\//, '')}</a></span>}</p></div>
            <span className={`inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-semibold ${status === 'onaylandi' ? 'bg-ok-bg text-ok' : status === 'reddedildi' ? 'bg-danger-bg text-danger' : 'bg-accent text-ink'}`}>{status === 'onaylandi' && <Check size={16} aria-hidden="true" />}{i18n.t(statusText[status] ?? status)}</span>
          </div>
          {(companies.length > 1 || ownedCompanyIds.size > 0) && <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-white/20 pt-5">{companies.length > 1 && companies.map((item) => <button key={item.id} type="button" aria-pressed={item.id === company.id} onClick={() => { setActiveId(item.id); setEditingId(null); }} className={`min-h-10 rounded-md px-3 text-sm font-semibold ${item.id === company.id ? 'bg-white text-ink' : 'text-white/80 hover:bg-white/10'}`}>{item.name}</button>)}{ownedCompanyIds.size > 0 && <button type="button" onClick={() => { setEditingId(null); setCreating(true); setForm(emptyCompany); setError(''); }} className="ml-auto inline-flex min-h-10 items-center gap-1.5 rounded-md border border-white/40 px-3 text-sm font-semibold text-white hover:bg-white/10"><Plus size={16} aria-hidden="true" />{i18n.t("Başka şirket ekle")}</button>}</div>}
        </header>
        {status !== 'onaylandi' && <section className={`${card} mt-4`} aria-label={i18n.t("Şirket onay durumu")}>
          <ol className="grid grid-cols-3 gap-3">{steps.map((text, index) => { const done = index + 1 < stepIndex || (status === 'onaylandi'); const active = index + 1 === stepIndex && status !== 'onaylandi'; const bad = active && status === 'reddedildi'; return <li key={text}><div className="flex items-center gap-2"><span className={`flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${done ? 'border-ok bg-ok text-white' : bad ? 'border-danger bg-danger text-white' : active ? 'border-accent bg-accent text-ink' : 'border-line-strong text-soft'}`}>{done ? <Check size={16} aria-hidden="true" /> : index + 1}</span><span aria-hidden="true" className={`h-0.5 flex-1 ${index === 2 ? 'hidden' : done ? 'bg-ok' : 'bg-line-strong'}`} /></div><p className={`mt-2 text-sm ${active || done ? 'font-semibold text-ink' : 'text-soft'}`}>{text}</p></li>; })}</ol>
          <p className="mt-4 border-t border-line pt-4 text-base leading-7 text-muted">{verifyText}</p>
        </section>}
        <div role="tablist" className="mt-6 flex gap-1 border-b border-line-strong"><button type="button" role="tab" aria-selected={tab === 'info'} onClick={() => setTab('info')} className={tabCls(tab === 'info')}>{i18n.t("Şirket bilgileri")}</button><button type="button" role="tab" aria-selected={tab === 'team'} onClick={() => setTab('team')} className={tabCls(tab === 'team')}>{i18n.t("Şirket ekibi")}{pendingInvites > 0 && <span className="rounded bg-accent px-1.5 text-[13px] font-bold tabular-nums text-ink">{pendingInvites}</span>}</button></div>
        {tab === 'info' && <div className={`mt-6 grid items-start gap-4 ${doneCount < checklist.length ? 'lg:grid-cols-[minmax(0,1fr)_320px]' : ''}`}>
          <section className={card} aria-labelledby="info-title"><div className="flex flex-wrap items-center justify-between gap-3"><h2 id="info-title" className="font-display text-2xl font-semibold text-ink">{editingId === company.id ? i18n.t("Şirketi düzenle") : i18n.t("Kayıtlı şirket bilgileri")}</h2>{isOwner && editingId !== company.id && <button type="button" onClick={() => startEdit(company)} className={btnOutline}>{i18n.t("Bilgileri düzenle")}</button>}</div>
            {editingId === company.id ? <ValidatedForm onSubmit={save} failure={failure} className="mt-5 grid gap-4 sm:grid-cols-2">{formFields}<div className="flex flex-wrap gap-3 sm:col-span-2"><button disabled={saving} type="submit" className={btnPrimary}>{saving ? i18n.t('Kaydediliyor...') : i18n.t("Değişiklikleri kaydet")}</button><button type="button" onClick={cancelForm} className={btnOutline}>{i18n.t("Vazgeç")}</button></div></ValidatedForm>
              : <dl className="mt-4 divide-y divide-line">{checklist.map(([text, value]) => <div key={text} className="grid gap-1 py-4 sm:grid-cols-[150px_minmax(0,1fr)] sm:gap-6"><dt className="text-sm font-semibold text-soft">{text}</dt><dd className="break-words text-base leading-7 text-ink">{value || <span className="text-soft">{L('Eklenmedi', 'Not added')}</span>}</dd></div>)}</dl>}</section>
          {doneCount < checklist.length && <aside className={card} aria-labelledby="progress-title"><h2 id="progress-title" className="font-display text-xl font-semibold text-ink">{i18n.t("Profil tamamlama")}</h2>
            <p className="mt-3 font-display text-4xl font-semibold tabular-nums text-ink">{doneCount}<span className="text-2xl text-soft">/{checklist.length}</span></p>
            <div role="progressbar" aria-label={i18n.t("Profil tamamlama")} aria-valuenow={doneCount} aria-valuemin={0} aria-valuemax={checklist.length} className="mt-3 h-2.5 overflow-hidden rounded-sm bg-wash"><div className="h-full bg-ok" style={{ width: `${(doneCount / checklist.length) * 100}%` }} /></div>
            <ul className="mt-5 space-y-2">{checklist.map(([text, value]) => { const ok = value && String(value).trim(); return <li key={text} className="flex items-center gap-2 text-base"><span className={`flex size-5 shrink-0 items-center justify-center rounded-full ${ok ? 'bg-ok text-white' : 'border-2 border-line-strong'}`}>{ok && <Check size={13} aria-hidden="true" />}</span><span className={ok ? 'text-ink' : 'text-muted'}>{text}</span></li>; })}</ul></aside>}
        </div>}
      </>}
    {/* Şirketi olmayan işveren, kendisine gelen daveti form ekranının üstünde görür. */}
    <div hidden={hasCompany && (creating || tab !== 'team')} className={hasCompany ? 'mt-6' : 'order-first'}><CompanyMembershipPanel onlyInvites={!hasCompany} companies={companies} activeCompanyId={company?.id} runAuthenticated={runAuthenticated} onMembershipsChange={refreshAfterMembershipChange} /></div>
  </main>;
}
