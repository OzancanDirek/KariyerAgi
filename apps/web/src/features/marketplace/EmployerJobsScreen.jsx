import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { FieldError, FormFailure, ValidatedForm } from '../../shared/forms/ValidatedForm.jsx';
import { useEffect, useState } from 'react';
import { Archive, ArrowLeft, ArrowRight, ListChecks, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { fieldMessage } from '../../shared/forms/validationMessages.js';
import { useConfirm } from '../../shared/ui/ConfirmDialog.jsx';
import { jobApi } from './jobApi.js';
import { CompanyMark, Mark, StageBar, alertBox, btnDanger, btnOutline, btnPrimary, btnSmall, field, label as labelCls, markTone, noticeBox, warnBox } from './employerUi.jsx';
import { L, countStages, deadlineText, isExpired, jobTerms, stageSummary, useRecruitment } from './recruitment.js';

const emptyJob = {
  companyId: '', title: '', description: '', location: '', workModel: 'hibrit',
  employmentType: 'tam_zamanli', status: 'taslak', applicationDeadline: '',
};
const jobStatus = (status) => ({ taslak: L('Taslak', 'Draft'), yayinda: L('Yayında', 'Live'), kapali: L('Kapalı', 'Closed') })[status] ?? status;
const workModels = () => [['ofis', L('Ofis', 'On-site')], ['hibrit', L('Hibrit', 'Hybrid')], ['uzaktan', L('Uzaktan', 'Remote')]];
const employmentTypes = () => [['tam_zamanli', L('Tam zamanlı', 'Full-time')], ['yari_zamanli', L('Yarı zamanlı', 'Part-time')], ['staj', L('Staj', 'Internship')], ['sozlesmeli', L('Sözleşmeli', 'Contract')]];
const today = () => new Date().toLocaleDateString('sv-SE');
const params = () => new URLSearchParams(window.location.search);

function toForm(job) {
  return {
    companyId: job.companyId, title: job.title, description: job.description, location: job.location ?? '',
    workModel: job.workModel, employmentType: job.employmentType, status: job.status,
    applicationDeadline: job.applicationDeadline ? new Date(job.applicationDeadline).toLocaleDateString('sv-SE') : '',
  };
}

function toRequest(form, status) {
  return {
    ...form, status, location: form.location.trim() || null,
    applicationDeadline: form.applicationDeadline ? new Date(`${form.applicationDeadline}T23:59:59`).toISOString() : null,
  };
}

function Choice({ legend, name, options, value, onChange }) {
  return <fieldset><legend className={labelCls}>{legend}</legend><div className="mt-2 flex flex-wrap gap-2">{options.map(([key, text]) => <label key={key} className={`inline-flex min-h-11 cursor-pointer items-center rounded-md border px-4 text-base font-semibold focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink ${value === key ? 'border-ink bg-ink text-white' : 'border-line-strong bg-surface text-ink hover:bg-wash'}`}><input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} className="sr-only" />{text}</label>)}</div></fieldset>;
}

function JobForm({ companies, initialJob, onSave, onCancel, saving, failure }) {
  const [form, setForm] = useState(() => initialJob ? toForm(initialJob) : { ...emptyJob, companyId: companies[0]?.id ?? '' });
  const company = companies.find((item) => item.id === form.companyId);
  const canPublish = company?.verificationStatus === 'onaylandi';
  const live = initialJob?.status === 'yayinda';
  const set = (name) => (value) => setForm((current) => ({ ...current, [name]: value }));
  const starter = L('Neler yapacaksın?\n- \n- \n\nSende aradıklarımız\n- \n- \n\nSana sunduklarımız\n- ', 'What you will do\n- \n- \n\nWhat we look for\n- \n- \n\nWhat we offer\n- ');

  function validate(event) {
    const problems = {};
    const publishing = (event.nativeEvent.submitter?.value || form.status) === 'yayinda';
    if (form.description.trim() === starter.trim()) problems.description = L('Başlıkların altını doldur.', 'Fill in the text under the headings.');
    // Eski bir taslağın geçmiş tarihi taslak kaldığı sürece sorun değildir; yayımlarken yenilenmelidir.
    if (form.applicationDeadline && form.applicationDeadline < today() && (publishing || form.applicationDeadline !== (initialJob ? toForm(initialJob).applicationDeadline : ''))) problems.applicationDeadline = fieldMessage('past');
    return problems;
  }

  function submit(event) {
    event.preventDefault();
    onSave(toRequest(form, event.nativeEvent.submitter?.value || form.status));
  }

  return <ValidatedForm onSubmit={submit} validate={validate} failure={failure}>
    <button type="button" onClick={onCancel} className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-link hover:text-ink"><ArrowLeft size={18} aria-hidden="true" />{i18n.t('İlanlara dön')}</button>
    <h1 className="mt-1 font-display text-3xl font-semibold text-ink">{initialJob ? i18n.t('İlanı düzenle') : i18n.t('Yeni ilan oluştur')}</h1>
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="space-y-6 rounded-md border border-line-strong bg-surface p-5 sm:p-7">
        {companies.length > 1 && <label className={labelCls}>{i18n.t('Şirket *')}<select name="companyId" required disabled={Boolean(initialJob)} value={form.companyId} onChange={(event) => set('companyId')(event.target.value)} className={field}>{companies.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><FieldError name="companyId" /></label>}
        <label className={labelCls}>{i18n.t('Pozisyon adı *')}<input name="title" required minLength={5} maxLength={160} value={form.title} onChange={(event) => set('title')(event.target.value)} placeholder={i18n.t('Örneğin: Yazılım Geliştirici')} className={field} /><FieldError name="title" /></label>
        <Choice legend={L('Nerede çalışacak?', 'Where is the work?')} name="workModel" options={workModels()} value={form.workModel} onChange={set('workModel')} />
        <Choice legend={L('Çalışma şekli', 'Type of employment')} name="employmentType" options={employmentTypes()} value={form.employmentType} onChange={set('employmentType')} />
        <div className="grid gap-6 sm:grid-cols-2">
          <label className={labelCls}>{L('Şehir', 'City')}<input name="location" maxLength={150} value={form.location} onChange={(event) => set('location')(event.target.value)} placeholder={i18n.t('Örneğin: İstanbul')} className={field} /><FieldError name="location" /></label>
          <label className={labelCls}>{i18n.t('Son başvuru tarihi')}<input name="applicationDeadline" type="date" value={form.applicationDeadline} onChange={(event) => set('applicationDeadline')(event.target.value)} className={field} /><FieldError name="applicationDeadline" /></label>
        </div>
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2"><label htmlFor="job-description" className={labelCls}>{i18n.t('İlan açıklaması *')}</label>{!form.description.trim() && <button type="button" onClick={() => set('description')(starter)} className={btnSmall}>{L('Hazır başlıkları ekle', 'Insert headings')}</button>}</div>
          <textarea name="description" id="job-description" required minLength={50} maxLength={10000} rows={12} value={form.description} onChange={(event) => set('description')(event.target.value)} placeholder={i18n.t('Pozisyonun sorumluluklarını ve aranan nitelikleri yazın.')} className={`${field} leading-7`} /><FieldError name="description" />
          <p className="mt-1 text-sm tabular-nums text-soft">{form.description.length < 50 ? L(`En az 50 karakter (${form.description.length}/50)`, `At least 50 characters (${form.description.length}/50)`) : `${form.description.length}/10000`}</p>
        </div>
      </div>
      <div className="space-y-4 lg:sticky lg:top-6">
        <section aria-labelledby="preview-title" className="rounded-md border border-line-strong bg-surface max-lg:hidden">
          <h2 id="preview-title" className="border-b border-line px-5 py-3 font-sans text-sm font-semibold tracking-normal text-muted">{L('Aday böyle görecek', 'What candidates will see')}</h2>
          <div className="p-5"><div className="flex items-start gap-3"><CompanyMark name={company?.name} /><div className="min-w-0"><p className="font-display text-xl font-semibold leading-snug text-ink [overflow-wrap:anywhere]">{form.title || L('Pozisyon adı', 'Position')}</p><p className="text-base text-muted">{company?.name}</p></div></div>
            <p className="mt-3 text-sm font-semibold text-ink">{jobTerms(form)}</p>
            <p className="mt-3 max-h-64 overflow-y-auto whitespace-pre-wrap text-[15px] leading-6 text-muted [overflow-wrap:anywhere]">{form.description || L('Açıklama burada görünecek.', 'The description will appear here.')}</p></div>
        </section>
        {!canPublish && <p className={warnBox}>{i18n.t('Şirket onaylanana kadar ilanı taslak olarak kaydedebilirsin.')}</p>}
        <FormFailure failure={failure} />
        <div className="flex flex-col gap-2.5">
          {live ? <><button type="submit" value="yayinda" disabled={saving} className={`${btnPrimary} min-h-12`}>{saving ? i18n.t('Kaydediliyor...') : i18n.t('Değişiklikleri kaydet')}</button><button type="submit" value="kapali" disabled={saving} className={btnOutline}>{L('Başvurulara kapat', 'Close to applications')}</button></>
            : <><button type="submit" value="yayinda" disabled={saving || !canPublish} className={`${btnPrimary} min-h-12`}>{saving ? i18n.t('Kaydediliyor...') : L('Yayınla', 'Publish')}</button><button type="submit" value={initialJob?.status ?? 'taslak'} disabled={saving || !form.companyId} className={btnOutline}>{initialJob?.status === 'kapali' ? L('Yayınlamadan kaydet', 'Save without publishing') : L('Taslak olarak kaydet', 'Save as draft')}</button></>}
        </div>
      </div>
    </div>
  </ValidatedForm>;
}

const weightFills = ['bg-stage-4', 'bg-stage-3', 'bg-stage-2', 'bg-stage-1', 'bg-ok', 'bg-soft', 'bg-line-strong', 'bg-muted'];

// Puanları toplam 100 olacak biçimde oranlarını koruyarak dağıtır.
function balance(items) {
  const total = items.reduce((sum, item) => sum + Math.max(1, Number(item.weight) || 1), 0);
  const next = items.map((item) => ({ ...item, weight: Math.max(1, Math.round((Math.max(1, Number(item.weight) || 1) / total) * 100)) }));
  let gap = 100 - next.reduce((sum, item) => sum + item.weight, 0);
  while (gap !== 0) {
    const index = next.reduce((best, item, position) => item.weight > next[best].weight ? position : best, 0);
    next[index].weight += Math.sign(gap);
    gap -= Math.sign(gap);
  }
  return next;
}

function CriteriaPanel({ criteria, onDraft, onSave, busy }) {
  const [items, setItems] = useState(criteria?.criteria ?? []);
  useEffect(() => { setItems(criteria?.criteria ?? []); }, [criteria]);
  const change = (index, name, value) => setItems((current) => current.map((item, position) => position === index ? { ...item, [name]: value } : item));
  const total = items.reduce((sum, item) => sum + Number(item.weight || 0), 0);
  const incomplete = items.some((item) => !item.title.trim() || !item.description.trim());
  const problem = items.length < 4 ? L(`En az 4 ölçüt gerekli (şu an ${items.length})`, `At least 4 criteria are needed (now ${items.length})`) : incomplete ? L('Boş ölçüt alanlarını doldur', 'Fill in the empty criteria') : total !== 100 ? L(`Puanların toplamı 100 olmalı (şu an ${total})`, `Points must add up to 100 (now ${total})`) : '';
  const cell = 'min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink';
  if (!items.length) return <div className="mt-6 rounded-md border border-line-strong bg-surface p-6 sm:p-8">
    <p className="max-w-[56ch] text-lg leading-8 text-ink">{L('Yapay zekâ ilan metnini okuyup neye bakılacağını önerir. Sen düzeltip onaylarsın.', 'AI reads the job text and suggests what to look for. You edit and approve.')}</p>
    <button type="button" disabled={busy} onClick={onDraft} className={`${btnPrimary} mt-5`}><Sparkles size={18} aria-hidden="true" />{busy ? i18n.t('Hazırlanıyor...') : L('Ölçüt öner', 'Suggest criteria')}</button>
  </div>;
  return <div className="mt-6 rounded-md border border-line-strong bg-surface p-5 sm:p-7">
    <div aria-hidden="true" className="flex h-8 gap-0.5 overflow-hidden rounded-sm">{items.map((item, index) => <span key={index} className={weightFills[index % weightFills.length]} style={{ flexGrow: Math.max(1, Number(item.weight) || 1), flexBasis: 0 }} />)}</div>
    <ul className="mt-3 divide-y divide-line">{items.map((item, index) => <li key={index} className="grid gap-3 py-4 md:grid-cols-[14px_minmax(0,1fr)_minmax(0,1.6fr)_auto_auto_auto] md:items-center">
      <span aria-hidden="true" className={`size-3.5 max-md:hidden ${weightFills[index % weightFills.length]}`} />
      <input aria-label={L(`Ölçüt ${index + 1} adı`, `Criterion ${index + 1} name`)} placeholder={L('Ölçüt adı', 'Name')} aria-invalid={!item.title.trim() || undefined} maxLength={100} value={item.title} onChange={(event) => change(index, 'title', event.target.value)} className={`${cell} font-semibold`} />
      <input aria-label={L(`Ölçüt ${index + 1} açıklaması`, `Criterion ${index + 1} description`)} placeholder={L('CV’de ne aranacak?', 'What to look for in the CV?')} aria-invalid={!item.description.trim() || undefined} maxLength={500} value={item.description} onChange={(event) => change(index, 'description', event.target.value)} className={cell} />
      <div className="flex items-center gap-4 md:contents"><label className="flex items-center gap-2 text-sm text-muted"><input aria-label={L(`Ölçüt ${index + 1} puanı`, `Criterion ${index + 1} points`)} type="number" min="1" max="100" value={item.weight} onChange={(event) => change(index, 'weight', Number(event.target.value))} className={`${cell} !w-20 tabular-nums`} />{L('puan', 'points')}</label>
      <label className="flex min-h-11 items-center gap-2 text-base text-ink"><input type="checkbox" className="size-5 accent-ink" checked={item.required} onChange={(event) => change(index, 'required', event.target.checked)} />{i18n.t('Gerekli')}</label>
      <button type="button" aria-label={L(`${item.title || index + 1} ölçütünü kaldır`, `Remove ${item.title || index + 1}`)} onClick={() => setItems((current) => current.filter((_, position) => position !== index))} className={`${btnDanger} min-h-11 max-md:ml-auto`}><Trash2 size={18} aria-hidden="true" /></button></div>
    </li>)}</ul>
    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-5">
      <button type="button" disabled={items.length >= 8} onClick={() => setItems((current) => [...current, { title: '', description: '', weight: 10, required: false }])} className={btnOutline}><Plus size={18} aria-hidden="true" />{i18n.t('Ölçüt ekle')}</button>
      {total !== 100 && <button type="button" onClick={() => setItems(balance)} className={btnOutline}>{L('Puanları 100’e tamamla', 'Balance to 100')}</button>}
      <span className="ml-auto flex flex-wrap items-center gap-x-4 gap-y-2"><span role="status" className="text-base font-semibold text-danger">{problem}</span><button type="button" disabled={busy || Boolean(problem)} onClick={() => onSave(items)} className={btnPrimary}>{i18n.t('Ölçütleri kaydet')}</button></span>
    </div>
  </div>;
}

export function EmployerJobsScreen({ runAuthenticated, onOpenCompany, onOpenCandidates }) {
  const { companies, jobs, applications, criteria, loading, error: loadError, reload, saveCriteria } = useRecruitment(runAuthenticated);
  const [route, setRoute] = useState(() => { const query = params(); return query.get('edit') ? { view: 'form', id: query.get('edit') } : query.get('criteria') ? { view: 'criteria', id: query.get('criteria') } : query.get('new') ? { view: 'form' } : { view: 'list' }; });
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState(null);
  const [failure, setFailure] = useState(null);
  const [message, setMessage] = useState('');
  const [confirm, confirmDialog] = useConfirm();
  const job = route.id ? jobs.find((item) => item.id === route.id) : null;

  useEffect(() => {
    const sync = () => { const query = params(); setRoute(query.get('edit') ? { view: 'form', id: query.get('edit') } : query.get('criteria') ? { view: 'criteria', id: query.get('criteria') } : query.get('new') ? { view: 'form' } : { view: 'list' }); };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  function open(view, id) {
    const query = view === 'form' ? id ? `?edit=${id}` : '?new=1' : view === 'criteria' ? `?criteria=${id}` : '';
    window.history.pushState(null, '', `/employer-jobs${query}`);
    setRoute({ view, id });
    setDraft(null);
    setFailure(null);
    setMessage('');
    window.scrollTo(0, 0);
  }

  async function run(action) {
    setBusy(true);
    setFailure(null);
    setMessage('');
    try { return await action(); } catch (cause) { setFailure(cause); if (route.view !== 'form') window.scrollTo(0, 0); return undefined; } finally { setBusy(false); }
  }

  const save = (details) => run(async () => {
    await runAuthenticated((token) => job ? jobApi.update(token, job.id, details) : jobApi.create(token, details));
    open('list');
    setMessage(details.status === 'yayinda' && job?.status !== 'yayinda' ? L('İlanın yayında. Adaylar artık görebilir.', 'Your job is live. Candidates can see it now.') : details.status === 'kapali' && job?.status === 'yayinda' ? L('İlan başvurulara kapatıldı.', 'The job is closed to applications.') : i18n.t(job ? 'İlan güncellendi.' : 'İlan kaydedildi.'));
    reload();
  });

  async function archive(target) {
    if (!(await confirm(L('İlan listenden kalkar. Kayıtları silinmez.', 'The job leaves your list. Its records are kept.'), { title: L(`“${target.title}” arşivlensin mi?`, `Archive “${target.title}”?`), confirmLabel: i18n.t('Arşivle') }))) return;
    await run(async () => {
      await runAuthenticated((token) => jobApi.archive(token, target.id));
      setMessage(i18n.t('İlan arşivlendi.'));
      reload();
    });
  }

  const suggest = () => run(async () => setDraft(await runAuthenticated((token) => jobApi.draftMatchCriteria(token, job.id))));
  const storeCriteria = (items) => run(async () => {
    const saved = await runAuthenticated((token) => jobApi.saveMatchCriteria(token, job.id, items));
    saveCriteria(job.id, saved);
    setDraft(null);
    setMessage(L('Ölçütler kaydedildi. Artık CV’leri puanlayabilirsin.', 'Criteria saved. You can now score CVs.'));
  });

  const filters = [['all', L('Hepsi', 'All')], ['yayinda', jobStatus('yayinda')], ['taslak', jobStatus('taslak')], ['kapali', jobStatus('kapali')]].map(([key, text]) => [key, text, key === 'all' ? jobs.length : jobs.filter((item) => item.status === key).length]);
  const shown = jobs.filter((item) => filter === 'all' || item.status === filter);
  const quiet = 'inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-muted hover:bg-wash hover:text-ink';
  const ready = !loading && (route.view === 'list' || !route.id || job);
  return <main className="mx-auto max-w-7xl px-5 py-7 sm:px-8">
    {((failure && route.view !== 'form') || loadError) && <p role="alert" className={`${alertBox} mb-5`}>{failure?.message || loadError}</p>}
    {message && <p role="status" className={`${noticeBox} mb-5`}>{message}</p>}
    {loading ? <PathoraLoader message={i18n.t('İlanların getiriliyor…')} />
      : !ready ? <div><p className="text-lg text-ink">{L('Bu ilan bulunamadı.', 'This job was not found.')}</p><button type="button" onClick={() => open('list')} className={`${btnOutline} mt-4`}>{i18n.t('İlanlara dön')}</button></div>
        : companies.length === 0 ? <div><h1 className="font-display text-4xl font-semibold text-ink">{i18n.t('İş ilanlarım')}</h1><p className={`${warnBox} mt-6`}>{i18n.t('İlan oluşturmadan önce Şirketim ekranından bir şirket eklemelisin.')}</p><button type="button" onClick={onOpenCompany} className={`${btnPrimary} mt-5`}>{i18n.t('Şirketini tanıt')}</button></div>
          : route.view === 'form' ? <JobForm key={job?.id ?? 'new'} companies={companies} initialJob={job} onSave={save} onCancel={() => open('list')} saving={busy} failure={failure} />
            : route.view === 'criteria' ? <section>
              <button type="button" onClick={() => open('list')} className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-link hover:text-ink"><ArrowLeft size={18} aria-hidden="true" />{i18n.t('İlanlara dön')}</button>
              <h1 className="mt-1 font-display text-3xl font-semibold text-ink">{L('CV’lerde neye bakılsın?', 'What should we look for in CVs?')}</h1>
              <p className="mt-1 text-base text-muted [overflow-wrap:anywhere]">{job.title}</p>
              <CriteriaPanel key={job.id} criteria={draft ?? criteria[job.id]} busy={busy} onDraft={suggest} onSave={storeCriteria} />
            </section>
              : <>
                <h1 className="sr-only">{i18n.t('İş ilanlarım')}</h1>
                <div className="page-in flex flex-wrap items-center justify-between gap-3">
                  <div role="group" aria-label={L('Duruma göre filtrele', 'Filter by status')} className="flex max-w-full overflow-x-auto rounded-md border border-line-strong bg-surface p-[3px]">{filters.map(([key, text, count]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-[5px] px-3 text-sm font-semibold sm:px-4 ${filter === key ? 'bg-ink text-white' : 'text-muted hover:text-ink'}`}>{text}<span className="tabular-nums opacity-75">{count}</span></button>)}</div>
                  <button type="button" onClick={() => open('form')} className={`${btnPrimary} max-sm:w-full`}><Plus size={18} aria-hidden="true" />{i18n.t('Yeni ilan')}</button>
                </div>
                {shown.length === 0 ? <p className="mt-5 rounded-md border border-line-strong bg-surface p-8 text-base text-muted">{jobs.length ? L('Bu durumda ilan yok.', 'No jobs with this status.') : L('Henüz ilanın yok. “Yeni ilan” ile başla.', 'No jobs yet. Start with “New job”.')}</p>
                  : <ul className="mt-5 space-y-3">{shown.map((item) => {
                    const own = applications.filter((entry) => entry.jobId === item.id);
                    const counts = countStages(own);
                    const summary = stageSummary(counts) || L('Henüz aday yok', 'No candidates yet');
                    const missing = criteria[item.id] && !criteria[item.id].version;
                    return <li key={item.id} className="rounded-md border border-line-strong bg-surface">
                      <div className="grid items-center gap-x-8 gap-y-4 p-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto]">
                        <div className="min-w-0"><Mark tone={markTone[item.status] ?? 'bg-soft'}>{jobStatus(item.status)}</Mark><h2 className="mt-1 font-display text-2xl font-semibold leading-tight text-ink [overflow-wrap:anywhere]">{item.title}</h2><p className="mt-1 text-base text-muted">{companies.length > 1 ? `${item.companyName}, ` : ''}{jobTerms(item)}</p></div>
                        <div><StageBar counts={counts} label={summary} /><p className="mt-2 text-sm text-ink">{summary}</p><p className={`text-sm ${item.status === 'yayinda' && isExpired(item) ? 'font-semibold text-danger' : 'text-soft'}`}>{deadlineText(item)}</p></div>
                        <button type="button" onClick={() => onOpenCandidates(item.id)} className={`${own.length ? btnPrimary : btnOutline} md:w-40`}><span className="tabular-nums">{own.length}</span>{L('başvuru', own.length === 1 ? 'application' : 'applications')}<ArrowRight size={17} aria-hidden="true" /></button>
                      </div>
                      <div className="flex flex-wrap border-t border-line px-2 py-1"><button type="button" onClick={() => open('form', item.id)} className={quiet}><Pencil size={16} aria-hidden="true" />{i18n.t('Düzenle')}</button><button type="button" onClick={() => open('criteria', item.id)} className={`${quiet} ${missing ? 'text-accent-ink' : ''}`}><ListChecks size={17} aria-hidden="true" />{missing ? L('Ölçüt belirle', 'Set criteria') : L('Ölçütler', 'Criteria')}</button><button type="button" disabled={busy} onClick={() => archive(item)} className={`${quiet} ml-auto`}><Archive size={16} aria-hidden="true" />{i18n.t('Arşivle')}</button></div>
                    </li>;
                  })}</ul>}
              </>}
    {confirmDialog}
  </main>;
}
