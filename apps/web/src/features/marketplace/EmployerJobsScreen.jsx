import i18n from '../../i18n.js';
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Users } from 'lucide-react';
import { companyApi } from './companyApi.js';
import { jobApi } from './jobApi.js';
import { Mark, Ruler, alertBox, btnOutline, btnPrimary, field, label as labelCls, markTone, modalBackdrop, noticeBox, rowLink, rowLinkDanger, rowLinkQuiet, warnBox } from './employerUi.jsx';

const emptyJob = {
  companyId: '', title: '', description: '', location: '', workModel: 'hibrit',
  employmentType: 'tam_zamanli', status: 'taslak', applicationDeadline: '',
};

const labels = {
  taslak: 'Taslak', yayinda: 'Yayında', kapali: 'Kapalı',
  uzaktan: 'Uzaktan', hibrit: 'Hibrit', ofis: 'Ofis',
  tam_zamanli: 'Tam zamanlı', yari_zamanli: 'Yarı zamanlı',
  staj: 'Staj', sozlesmeli: 'Sözleşmeli',
  gonderildi: 'Gönderildi', inceleniyor: 'İnceleniyor', mulakat: 'Mülakat', teklif: 'Teklif', reddedildi: 'Reddedildi', geri_cekildi: 'Geri çekildi',
};

function dateLabel(value) {
  if (!value) {
    return i18n.t('Belirtilmedi');
  }
  return new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-US' : 'tr-TR', { dateStyle: 'medium' }).format(new Date(value));
}

function toForm(job) {
  return {
    companyId: job.companyId,
    title: job.title,
    description: job.description,
    location: job.location ?? '',
    workModel: job.workModel,
    employmentType: job.employmentType,
    status: job.status,
    applicationDeadline: job.applicationDeadline ? job.applicationDeadline.slice(0, 10) : '',
  };
}

function toRequest(form) {
  return {
    ...form,
    location: form.location.trim() || null,
    applicationDeadline: form.applicationDeadline
      ? new Date(`${form.applicationDeadline}T23:59:59`).toISOString()
      : null,
  };
}

function JobForm({ companies, initialJob, onSave, onCancel, saving }) {
  const [form, setForm] = useState(() => initialJob ? toForm(initialJob) : {
    ...emptyJob, companyId: companies[0]?.id ?? '',
  });
  const selectedCompany = companies.find((company) => company.id === form.companyId);
  const canPublish = selectedCompany?.verificationStatus === 'onaylandi';

  function setField(fieldName, value) {
    setForm((current) => ({ ...current, [fieldName]: value }));
  }

  function submit(event) {
    event.preventDefault();
    onSave(toRequest(form));
  }

  return <form onSubmit={submit} className="mt-6">
    <button type="button" onClick={onCancel} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-link hover:text-ink"><ArrowLeft size={17} aria-hidden="true" /> {i18n.t("İlanlara dön")}</button>
    <h2 className="mt-1 font-display text-3xl font-semibold text-ink">{initialJob ? i18n.t("İlanı düzenle") : i18n.t("Yeni ilan oluştur")}</h2>
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="space-y-6">
        <label className={labelCls}>{i18n.t("Pozisyon adı *")}
          <input required minLength={5} maxLength={160} value={form.title} onChange={(event) => setField('title', event.target.value)} placeholder={i18n.t("Örneğin: Yazılım Geliştirici")} className={field} />
        </label>
        <label className={labelCls}>{i18n.t("İlan açıklaması *")}
          <textarea required minLength={50} maxLength={10000} rows={14} value={form.description} onChange={(event) => setField('description', event.target.value)} placeholder={i18n.t("Pozisyonun sorumluluklarını ve aranan nitelikleri yazın.")} className={`${field} leading-7`} />
          <span className="mt-1 block text-sm font-normal text-soft">{i18n.t("En az 50 karakter ·")} <span className="tabular-nums">{form.description.length}/10000</span></span>
        </label>
      </div>
      <div className="space-y-6 lg:sticky lg:top-24 lg:border-l lg:border-line-strong lg:pl-8">
        <div className="space-y-4">
          <label className={labelCls}>{i18n.t('Şirket *')}
            <select required disabled={Boolean(initialJob)} value={form.companyId} onChange={(event) => setField('companyId', event.target.value)} className={field}>
              {companies.map((company) => <option key={company.id} value={company.id}>{company.name}</option>)}
            </select>
          </label>
          <label className={labelCls}>{i18n.t("İlan durumu *")}
            <select value={form.status} onChange={(event) => setField('status', event.target.value)} className={field}>
              <option value="taslak">{i18n.t("Taslak")}</option>
              <option value="yayinda" disabled={!canPublish}>{i18n.t("Yayında")}</option>
              <option value="kapali">{i18n.t("Kapalı")}</option>
            </select>
          </label>
          {!canPublish && <p className={warnBox}>{i18n.t("Şirket onaylanana kadar ilanı taslak olarak kaydedebilirsin.")}</p>}
          <label className={labelCls}>{i18n.t("Çalışma modeli *")}
            <select value={form.workModel} onChange={(event) => setField('workModel', event.target.value)} className={field}><option value="uzaktan">{i18n.t("Uzaktan")}</option><option value="hibrit">{i18n.t("Hibrit")}</option><option value="ofis">{i18n.t("Ofis")}</option></select>
          </label>
          <label className={labelCls}>{i18n.t("İstihdam türü *")}
            <select value={form.employmentType} onChange={(event) => setField('employmentType', event.target.value)} className={field}><option value="tam_zamanli">{i18n.t("Tam zamanlı")}</option><option value="yari_zamanli">{i18n.t("Yarı zamanlı")}</option><option value="staj">{i18n.t("Staj")}</option><option value="sozlesmeli">{i18n.t("Sözleşmeli")}</option></select>
          </label>
          <label className={labelCls}>{i18n.t("Konum")}
            <input maxLength={150} value={form.location} onChange={(event) => setField('location', event.target.value)} placeholder={i18n.t("Örneğin: İstanbul")} className={field} />
          </label>
          <label className={labelCls}>{i18n.t("Son başvuru tarihi")}
            <input type="date" min={form.status === 'yayinda' ? new Date().toISOString().slice(0, 10) : undefined} value={form.applicationDeadline} onChange={(event) => setField('applicationDeadline', event.target.value)} className={field} />
          </label>
        </div>
        <div className="flex flex-col gap-3">
          <button type="submit" disabled={saving || !form.companyId} className={`${btnPrimary} w-full`}>{saving ? i18n.t('Kaydediliyor...') : initialJob ? i18n.t("Değişiklikleri kaydet") : i18n.t("İlanı kaydet")}</button>
          <button type="button" onClick={onCancel} className={`${btnOutline} w-full`}>{i18n.t("Vazgeç")}</button>
        </div>
      </div>
    </div>
  </form>;
}

function MatchCriteriaPanel({ criteria, onDraft, onSave, busy }) {
  const [items, setItems] = useState(criteria?.criteria ?? []);
  useEffect(() => { setItems(criteria?.criteria ?? []); }, [criteria]);
  function change(index, fieldName, value) {
    setItems((current) => current.map((item, position) => position === index ? { ...item, [fieldName]: value } : item));
  }
  const total = items.reduce((sum, item) => sum + Number(item.weight || 0), 0);
  const cell = 'min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink';
  return <div className="mt-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="max-w-[60ch] text-base leading-7 text-muted">{i18n.t("Yapay zekânın önerilerini inceleyip düzenle. Kaydedilen ölçütler başvuru uyumunda kullanılır.")}</p>
      <button type="button" disabled={busy} onClick={onDraft} className={btnOutline}>{busy ? i18n.t("Hazırlanıyor...") : i18n.t("İlandan ölçüt öner")}</button>
    </div>
    {items.length > 0 && <div className="mt-5">
      <ul className="divide-y divide-line border-y border-line-strong">{items.map((item, index) => <li key={index} className="grid gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_96px_auto_auto] lg:items-center">
        <input aria-label={`Ölçüt ${index + 1} adı`} maxLength={100} value={item.title} onChange={(event) => change(index, 'title', event.target.value)} className={cell} />
        <input aria-label={`Ölçüt ${index + 1} açıklaması`} maxLength={500} value={item.description} onChange={(event) => change(index, 'description', event.target.value)} className={cell} />
        <input aria-label={`Ölçüt ${index + 1} ağırlığı`} type="number" min="1" max="100" value={item.weight} onChange={(event) => change(index, 'weight', Number(event.target.value))} className={`${cell} tabular-nums`} />
        <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-ink"><input type="checkbox" className="size-5 accent-ink" checked={item.required} onChange={(event) => change(index, 'required', event.target.checked)} /> {i18n.t("Gerekli")}</label>
        <button type="button" aria-label={`${item.title} ölçütünü kaldır`} onClick={() => setItems((current) => current.filter((_, position) => position !== index))} className={btnDanger}>{i18n.t("Kaldır")}</button>
      </li>)}</ul>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className={`text-base font-semibold tabular-nums ${total === 100 ? 'text-ok' : 'text-accent-ink'}`}>{i18n.t("Toplam ağırlık:")} {total}/100 · {items.length}{i18n.t("/8 ölçüt")}</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={items.length >= 8} onClick={() => setItems((current) => [...current, { title: '', description: '', weight: 1, required: false }])} className={btnOutline}>{i18n.t("Ölçüt ekle")}</button>
          <button type="button" disabled={busy || total !== 100 || items.length < 4} onClick={() => onSave(items)} className={btnPrimary}>{i18n.t("Ölçütleri kaydet")}</button>
        </div>
      </div>
    </div>}
    {!items.length && <p className="mt-5 border-t border-line-strong py-10 text-base text-muted">{i18n.t("Henüz ölçüt kaydedilmedi. Bir taslak oluşturup onaylayabilirsin.")}</p>}
  </div>;
}

export function EmployerJobsScreen({ runAuthenticated, onOpenCandidates }) {
  const [companies, setCompanies] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [activeJob, setActiveJob] = useState(null);
  const [view, setView] = useState('list');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [archiveTarget, setArchiveTarget] = useState(null);
  const [criteria, setCriteria] = useState(null);
  const [criteriaBusy, setCriteriaBusy] = useState(false);

  const load = useCallback(async () => {
    const [companyItems, jobItems] = await Promise.all([
      runAuthenticated((token) => companyApi.mine(token)),
      runAuthenticated((token) => jobApi.mine(token)),
    ]);
    setCompanies(companyItems);
    setJobs(jobItems);
  }, [runAuthenticated]);

  useEffect(() => {
    let active = true;
    Promise.all([
      runAuthenticated((token) => companyApi.mine(token)),
      runAuthenticated((token) => jobApi.mine(token)),
    ]).then(([companyItems, jobItems]) => {
      if (active) {
        setCompanies(companyItems);
        setJobs(jobItems);
      }
    }).catch((cause) => {
      if (active) {
        setError(cause.message);
      }
    }).finally(() => {
      if (active) {
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [runAuthenticated]);

  function openForm(job = null) {
    setActiveJob(job);
    setView('form');
    setError('');
    setMessage('');
  }

  async function save(details) {
    setSaving(true);
    setError('');
    try {
      if (activeJob) {
        await runAuthenticated((token) => jobApi.update(token, activeJob.id, details));
      } else {
        await runAuthenticated((token) => jobApi.create(token, details));
      }
      await load();
      setView('list');
    setMessage(i18n.t(activeJob ? 'İlan güncellendi.' : 'İlan kaydedildi.'));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setSaving(false);
    }
  }

  async function archive() {
    if (!archiveTarget) {
      return;
    }
    setError('');
    try {
      await runAuthenticated((token) => jobApi.archive(token, archiveTarget.id));
      setJobs((items) => items.filter((item) => item.id !== archiveTarget.id));
      setArchiveTarget(null);
      setMessage(i18n.t('İlan arşivlendi.'));
    } catch (cause) {
      setError(cause.message);
    }
  }

  async function openCriteria(job) {
    setActiveJob(job);
    setCriteria(null);
    setView('criteria');
    setError('');
    setMessage('');
    setCriteriaBusy(true);
    try {
      setCriteria(await runAuthenticated((token) => jobApi.matchCriteria(token, job.id)));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setCriteriaBusy(false);
    }
  }

  async function draftCriteria() {
    setCriteriaBusy(true);
    setError('');
    try {
      setCriteria(await runAuthenticated((token) => jobApi.draftMatchCriteria(token, activeJob.id)));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setCriteriaBusy(false);
    }
  }

  async function saveCriteria(items) {
    setCriteriaBusy(true);
    setError('');
    try {
      setCriteria(await runAuthenticated((token) => jobApi.saveMatchCriteria(token, activeJob.id, items)));
      setMessage(i18n.t('İlan ölçütleri kaydedildi. Önceki eşleşmeler yeni sürüm için yeniden değerlendirilir.'));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setCriteriaBusy(false);
    }
  }

  const count = (status) => jobs.filter((job) => job.status === status).length;
  const statusName = (status) => i18n.t(labels[status] ?? status);
  return <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8 md:py-14">
    <div className="page-in flex flex-wrap items-end justify-between gap-5">
      <div><h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{i18n.t("İş ilanlarım")}</h1><p className="mt-3 max-w-[56ch] text-base leading-7 text-muted">{i18n.t("Şirketin için ilan oluştur, yayımla ve gelen başvuruları takip et.")}</p></div>
      {view === 'list' && <button type="button" disabled={companies.length === 0} onClick={() => openForm()} className={btnPrimary}><Plus size={18} aria-hidden="true" /> {i18n.t("Yeni ilan")}</button>}
    </div>
    {error && <p role="alert" className={`${alertBox} mt-6`}>{error}</p>}
    {message && <p role="status" className={`${noticeBox} mt-6`}>{message}</p>}
    {view === 'form' ? <JobForm key={activeJob?.id ?? 'new'} companies={companies} initialJob={activeJob} onSave={save} onCancel={() => setView('list')} saving={saving} />
      : view === 'criteria' ? <section className="mt-6">
        <button type="button" onClick={() => setView('list')} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-link hover:text-ink"><ArrowLeft size={17} aria-hidden="true" /> {i18n.t("İlanlara dön")}</button>
        <h2 className="mt-1 font-display text-3xl font-semibold text-ink [overflow-wrap:anywhere]">{activeJob.title} {i18n.t("· Değerlendirme ölçütleri")}</h2>
        <p className="mt-2 max-w-[60ch] text-base leading-7 text-muted">{i18n.t("Bu ilanın başvurularını değerlendirmeden önce ölçütleri burada belirleyebilirsin.")}</p>
        <MatchCriteriaPanel key={activeJob.id} criteria={criteria} busy={criteriaBusy} onDraft={draftCriteria} onSave={saveCriteria} />
      </section>
        : <section className="mt-12" aria-busy={loading}>
          {!loading && jobs.length > 0 && <Ruler label={i18n.t("Yayımladığın ve taslak ilanların")} items={[{ key: 'yayinda', label: statusName('yayinda'), count: count('yayinda') }, { key: 'taslak', label: statusName('taslak'), count: count('taslak') }, { key: 'kapali', label: statusName('kapali'), count: count('kapali') }, { key: 'all', label: i18n.t('ilan'), count: jobs.length }]} />}
          {loading && <p className="text-base text-muted">{i18n.t("Yükleniyor...")}</p>}
          {!loading && companies.length === 0 && <p className={warnBox}>{i18n.t("İlan oluşturmadan önce Şirketim ekranından bir şirket eklemelisin.")}</p>}
          {!loading && jobs.length === 0 && <p className="max-w-[56ch] border-t border-line-strong py-10 text-base leading-7 text-muted">{i18n.t("Henüz ilan oluşturmadın. İlk ilanını taslak olarak hazırlayabilir veya onaylı şirketin için yayımlayabilirsin.")}</p>}
          {jobs.length > 0 && <ul className="mt-10 border-b border-line">{jobs.map((job) => <li key={job.id} className="grid gap-x-8 gap-y-4 border-t border-line py-7 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1"><h2 className="font-display text-3xl font-semibold leading-tight text-ink [overflow-wrap:anywhere]">{job.title}</h2><Mark tone={markTone[job.status] ?? 'bg-soft'}>{statusName(job.status)}</Mark></div>
              <p className="mt-2 text-base text-muted">{job.companyName || companies.find((company) => company.id === job.companyId)?.name} · {i18n.t(labels[job.workModel] ?? job.workModel)} · {i18n.t(labels[job.employmentType] ?? job.employmentType)}{job.location ? ` · ${job.location}` : ''}</p>
              <p className="mt-1 text-sm text-soft">{i18n.t("Oluşturulma:")} {dateLabel(job.createdAt)} {i18n.t("· Son başvuru:")} {dateLabel(job.applicationDeadline)}</p>
              <p className="mt-3 line-clamp-2 max-w-[70ch] whitespace-pre-wrap text-base leading-7 text-muted">{job.description}</p>
            </div>
            <div className="flex flex-wrap items-start gap-x-5 lg:flex-col lg:items-end lg:gap-x-0">
              <button type="button" onClick={() => onOpenCandidates?.(job.id)} className={rowLink}><Users size={16} aria-hidden="true" /> {i18n.t("Başvurular")}<ArrowRight size={15} aria-hidden="true" /></button>
              <button type="button" onClick={() => openCriteria(job)} className={rowLinkQuiet}>{i18n.t("Ölçütler")}</button>
              <button type="button" onClick={() => openForm(job)} className={rowLinkQuiet}>{i18n.t("Düzenle")}</button>
              <button type="button" onClick={() => setArchiveTarget(job)} className={rowLinkDanger}>{i18n.t("Arşivle")}</button>
            </div>
          </li>)}</ul>}
        </section>}
    {archiveTarget && <div className={modalBackdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setArchiveTarget(null); } }}><div role="dialog" aria-modal="true" aria-labelledby="archive-title" className="w-full max-w-md rounded-md border border-line-strong bg-surface p-6"><h2 id="archive-title" className="font-display text-2xl font-semibold text-ink">{i18n.t("İlanı arşivle")}</h2><p className="mt-3 text-base leading-7 text-muted">“{archiveTarget.title}{i18n.t("” ilanı listelerden kaldırılacak. Kaydı veritabanında korunacak.")}</p><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setArchiveTarget(null)} className={btnOutline}>{i18n.t("Vazgeç")}</button><button type="button" onClick={archive} className="inline-flex min-h-11 items-center rounded-md bg-danger px-5 text-base font-semibold text-white hover:opacity-90">{i18n.t("Arşivle")}</button></div></div></div>}
  </main>;
}
