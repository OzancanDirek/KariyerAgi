import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { FieldError, FormFailure, ValidatedForm } from '../../shared/forms/ValidatedForm.jsx';
import { useEffect, useState } from 'react';
import { Scene } from '../../design/Scene.jsx';
import { Go, Ic } from '../../design/icons.jsx';
import { Back, CompanyLogo } from '../../design/ui.jsx';
import { fieldMessage } from '../../shared/forms/validationMessages.js';
import { useConfirm } from '../../shared/ui/ConfirmDialog.jsx';
import { jobApi } from './jobApi.js';
import { JobStatusTag, StageLine, jobStatus } from './hireUi.jsx';
import { L, countStages, deadlineText, isExpired, jobTerms, stageSummary, useRecruitment } from './recruitment.js';

const emptyJob = {
  companyId: '', title: '', description: '', location: '', workModel: 'hibrit',
  employmentType: 'tam_zamanli', status: 'taslak', applicationDeadline: '',
};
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
  return <fieldset className="f"><legend>{legend}</legend><div className="row wrap chips">{options.map(([key, text]) => <label key={key} className="chip rad"><input type="radio" name={name} value={key} checked={value === key} onChange={() => onChange(key)} className="sr-only" />{text}</label>)}</div></fieldset>;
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
    <Back onClick={onCancel}>{i18n.t('İlanlara dön')}</Back>
    <div className="ph"><h1>{initialJob ? i18n.t('İlanı düzenle') : i18n.t('Yeni ilan oluştur')}</h1></div>
    <div className="jd2">
      <div className="card stack g22">
        {companies.length > 1 && <label className="f">{i18n.t('Şirket *')}<select name="companyId" required disabled={Boolean(initialJob)} value={form.companyId} onChange={(event) => set('companyId')(event.target.value)}>{companies.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><FieldError name="companyId" /></label>}
        <label className="f">{i18n.t('Pozisyon adı *')}<input name="title" required minLength={5} maxLength={160} value={form.title} onChange={(event) => set('title')(event.target.value)} placeholder={i18n.t('Örneğin: Yazılım Geliştirici')} /><FieldError name="title" /></label>
        <Choice legend={L('Nerede çalışacak?', 'Where is the work?')} name="workModel" options={workModels()} value={form.workModel} onChange={set('workModel')} />
        <Choice legend={L('Çalışma şekli', 'Type of employment')} name="employmentType" options={employmentTypes()} value={form.employmentType} onChange={set('employmentType')} />
        <div className="two">
          <label className="f">{L('Şehir', 'City')}<input name="location" maxLength={150} value={form.location} onChange={(event) => set('location')(event.target.value)} placeholder={i18n.t('Örneğin: İstanbul')} /><FieldError name="location" /></label>
          <label className="f">{i18n.t('Son başvuru tarihi')}<input name="applicationDeadline" type="date" value={form.applicationDeadline} onChange={(event) => set('applicationDeadline')(event.target.value)} /><FieldError name="applicationDeadline" /></label>
        </div>
        <div className="f">
          <div className="row sp wrap"><label htmlFor="job-description">{i18n.t('İlan açıklaması *')}</label>{!form.description.trim() && <button type="button" onClick={() => set('description')(starter)} className="btn t sm"><Ic n="plus" s={18} />{L('Hazır başlıkları ekle', 'Insert headings')}</button>}</div>
          <textarea name="description" id="job-description" required minLength={50} maxLength={10000} rows={12} value={form.description} onChange={(event) => set('description')(event.target.value)} placeholder={i18n.t('Pozisyonun sorumluluklarını ve aranan nitelikleri yazın.')} /><FieldError name="description" />
          <p className="hint">{form.description.length < 50 ? L(`En az 50 karakter (${form.description.length}/50)`, `At least 50 characters (${form.description.length}/50)`) : `${form.description.length}/10000`}</p>
        </div>
      </div>
      <div className="stack g18 stickcol formside">
        <section aria-labelledby="preview-title" className="card jh max-lg:hidden">
          <h2 id="preview-title" className="pvh">{L('Aday böyle görecek', 'What candidates will see')}</h2>
          <div className="stack bd"><div className="row top"><CompanyLogo name={company?.name} /><div><p className="h3 brk">{form.title || L('Pozisyon adı', 'Position')}</p><p className="sub brk">{company?.name}</p></div></div>
            <p className="meta"><span><Ic n="pin" />{jobTerms(form)}</span></p>
            <p className="pvt sub">{form.description || L('Açıklama burada görünecek.', 'The description will appear here.')}</p></div>
        </section>
        {!canPublish && <p className="msg">{i18n.t('Şirket onaylanana kadar ilanı taslak olarak kaydedebilirsin.')}</p>}
        <FormFailure failure={failure} />
        <div className="stack">
          {live ? <><button type="submit" value="yayinda" disabled={saving} className="btn a wide">{saving ? i18n.t('Kaydediliyor...') : i18n.t('Değişiklikleri kaydet')}</button><button type="submit" value="kapali" disabled={saving} className="btn g wide">{L('Başvurulara kapat', 'Close to applications')}</button></>
            : <><button type="submit" value="yayinda" disabled={saving || !canPublish} className="btn a wide">{saving ? i18n.t('Kaydediliyor...') : L('Yayınla', 'Publish')}</button><button type="submit" value={initialJob?.status ?? 'taslak'} disabled={saving || !form.companyId} className="btn g wide">{initialJob?.status === 'kapali' ? L('Yayınlamadan kaydet', 'Save without publishing') : L('Taslak olarak kaydet', 'Save as draft')}</button></>}
        </div>
      </div>
    </div>
  </ValidatedForm>;
}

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

/** Her ölçüt kulede bir blok; blokların toplamı 100 olunca halka yeşile döner. */
function CriteriaPanel({ criteria, onDraft, onSave, busy }) {
  const [items, setItems] = useState(criteria?.criteria ?? []);
  useEffect(() => { setItems(criteria?.criteria ?? []); }, [criteria]);
  const change = (index, name, value) => setItems((current) => current.map((item, position) => position === index ? { ...item, [name]: value } : item));
  const total = items.reduce((sum, item) => sum + Number(item.weight || 0), 0);
  const incomplete = items.some((item) => !item.title.trim() || !item.description.trim());
  const problem = items.length < 4 ? L(`En az 4 ölçüt gerekli (şu an ${items.length})`, `At least 4 criteria are needed (now ${items.length})`) : incomplete ? L('Boş ölçüt alanlarını doldur', 'Fill in the empty criteria') : total !== 100 ? L(`Puanların toplamı 100 olmalı (şu an ${total})`, `Points must add up to 100 (now ${total})`) : '';
  if (!items.length) return <section className="card kart0">
    <Scene name="tower" eager state={{ w: [30, 25, 25, 20] }} label={L('Ölçütler üst üste blok olarak durur', 'Criteria stand as stacked blocks')} />
    <div className="stack"><h2 className="h2x">{L('İlanını okuyup sana öneri hazırlayalım', 'Let us read your job and suggest criteria')}</h2><p className="sub">{L('Yapay zekâ ilan metnini okuyup neye bakılacağını önerir. Sen düzeltip onaylarsın.', 'AI reads the job text and suggests what to look for. You edit and approve.')}</p>
      <button type="button" disabled={busy} onClick={onDraft} className="btn a self"><Ic n="spark" s={20} />{busy ? i18n.t('Hazırlanıyor...') : L('Ölçüt öner', 'Suggest criteria')}</button></div>
  </section>;
  return <div className="an critg">
    <section className="card left"><Scene name="tower" eager state={{ w: items.map((item) => Math.max(0, Number(item.weight) || 0)) }} label={L(`${items.length} ölçüt, toplam ${total} puan`, `${items.length} criteria, ${total} points in total`)} />
      <div className="stack pad"><p className={`total ${total === 100 ? 'full' : ''}`}><b>{total}</b><span>/ 100 {L('puan', 'points')}</span></p><p className="sub sm">{L('Yüksek puan, o ölçüt daha önemli demektir. Bloklar halkaya tam gelince kaydedebilirsin.', 'More points means the criterion matters more. Save when the blocks reach the ring.')}</p>
        {total !== 100 && <button type="button" onClick={() => setItems(balance)} className="btn g sm self">{L('Puanları 100’e tamamla', 'Balance to 100')}</button>}</div></section>
    <div className="stack g18">
      <ul className="stack">{items.map((item, index) => <li key={index} className="card crow"><span aria-hidden="true" className={`sw w${index % 8}`} />
        <div className="stack">
          <div className="row top"><label className="f grow"><span className="sr">{L(`Ölçüt ${index + 1} adı`, `Criterion ${index + 1} name`)}</span><input placeholder={L('Ölçüt adı', 'Name')} aria-invalid={!item.title.trim() || undefined} maxLength={100} value={item.title} onChange={(event) => change(index, 'title', event.target.value)} className="strong" /></label>
            <button type="button" aria-label={L(`${item.title || index + 1} ölçütünü kaldır`, `Remove ${item.title || index + 1}`)} onClick={() => setItems((current) => current.filter((_, position) => position !== index))} className="ico sm"><Ic n="bin" /></button></div>
          <label className="f"><span className="sr">{L(`Ölçüt ${index + 1} açıklaması`, `Criterion ${index + 1} description`)}</span><textarea rows={2} placeholder={L('CV’de ne aranacak?', 'What to look for in the CV?')} aria-invalid={!item.description.trim() || undefined} maxLength={500} value={item.description} onChange={(event) => change(index, 'description', event.target.value)} className="short" /></label>
          <div className="row sp wrap"><label className="f pts"><input aria-label={L(`Ölçüt ${index + 1} puanı`, `Criterion ${index + 1} points`)} type="number" min="1" max="100" value={item.weight} onChange={(event) => change(index, 'weight', Number(event.target.value))} /><span>{L('puan', 'points')}</span></label>
            <label className="ck"><input type="checkbox" checked={item.required} onChange={(event) => change(index, 'required', event.target.checked)} /><span>{i18n.t('Gerekli')}</span></label></div>
        </div></li>)}</ul>
      <div className="row sp wrap"><button type="button" disabled={items.length >= 8} onClick={() => setItems((current) => [...current, { title: '', description: '', weight: 10, required: false }])} className="btn g"><Ic n="plus" s={20} />{i18n.t('Ölçüt ekle')}</button><button type="button" disabled={busy || Boolean(problem)} onClick={() => onSave(items)} className="btn a">{i18n.t('Ölçütleri kaydet')}</button></div>
      <p role="status" className="err">{problem}</p>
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

  const suggest = () => run(async () => setDraft(await runAuthenticated((token) => jobApi.draftMatchCriteria(token, job.id, i18n.language === 'en' ? 'en' : 'tr'))));
  const storeCriteria = (items) => run(async () => {
    const saved = await runAuthenticated((token) => jobApi.saveMatchCriteria(token, job.id, items));
    saveCriteria(job.id, saved);
    setDraft(null);
    setMessage(L('Ölçütler kaydedildi. Artık CV’leri puanlayabilirsin.', 'Criteria saved. You can now score CVs.'));
  });

  const filters = [['all', L('Hepsi', 'All')], ['yayinda', jobStatus('yayinda')], ['taslak', jobStatus('taslak')], ['kapali', jobStatus('kapali')]].map(([key, text]) => [key, text, key === 'all' ? jobs.length : jobs.filter((item) => item.status === key).length]);
  const shown = jobs.filter((item) => filter === 'all' || item.status === filter);
  const ready = !loading && (route.view === 'list' || !route.id || job);
  const liveCount = jobs.filter((item) => item.status === 'yayinda').length;
  const heading = jobs.length === 0 ? L('İlk ilanını oluştur', 'Create your first job') : liveCount ? L(`${liveCount} ilanın yayında`, `${liveCount} live job${liveCount > 1 ? 's' : ''}`) : L('Yayında ilanın yok', 'No live jobs');
  return <main className="in">
    {((failure && route.view !== 'form') || loadError) && <p role="alert" className="msg bad mb-4">{failure?.message || loadError}</p>}
    {message && <p role="status" className="msg ok mb-4">{message}</p>}
    {loading ? <PathoraLoader message={i18n.t('İlanların getiriliyor…')} />
      : !ready ? <div className="card stack empty"><h1 className="h3">{L('Bu ilan bulunamadı.', 'This job was not found.')}</h1><button type="button" onClick={() => open('list')} className="btn g">{i18n.t('İlanlara dön')}</button></div>
        : companies.length === 0 ? <section className="card kart0"><Scene name="office" eager state={{ done: 1, total: 5, ok: 0 }} /><div className="stack"><h1>{L('Önce şirketini tanıt', 'Start with your company')}</h1><p className="sub">{i18n.t('İlan oluşturmadan önce Şirketim ekranından bir şirket eklemelisin.')}</p><button type="button" onClick={onOpenCompany} className="btn a self">{i18n.t('Şirketini tanıt')} <Go /></button></div></section>
          : route.view === 'form' ? <JobForm key={job?.id ?? 'new'} companies={companies} initialJob={job} onSave={save} onCancel={() => open('list')} saving={busy} failure={failure} />
            : route.view === 'criteria' ? <section>
              <Back onClick={() => open('list')}>{i18n.t('İlanlara dön')}</Back>
              <div className="ph"><h1>{L('CV’lerde neye bakılsın?', 'What should we look for in CVs?')}</h1><p className="sub brk">{job.title}</p></div>
              <CriteriaPanel key={job.id} criteria={draft ?? criteria[job.id]} busy={busy} onDraft={suggest} onSave={storeCriteria} />
            </section>
              : jobs.length === 0 ? <section className="card kart0"><Scene name="match" eager state={{ links: [1, 1, 1, 0] }} /><div className="stack"><h1>{heading}</h1><p className="sub">{L('Ne aradığını yaz. Adaylar, becerilerinin ilanınla ne kadar örtüştüğünü görür.', 'Write what you are looking for. Candidates see how well their skills match your job.')}</p><button type="button" onClick={() => open('form')} className="btn a self"><Ic n="plus" s={20} />{i18n.t('Yeni ilan')}</button></div></section>
                : <>
                  <div className="ph row sp wrap"><h1>{heading}</h1><button type="button" onClick={() => open('form')} className="btn a"><Ic n="plus" s={20} />{i18n.t('Yeni ilan')}</button></div>
                  <div role="group" aria-label={L('Duruma göre filtrele', 'Filter by status')} className="row wrap chips">{filters.map(([key, text, count]) => <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className="chip">{text}<span className="cnt">{count}</span></button>)}</div>
                  {shown.length === 0 ? <p className="card sub sec1">{L('Bu durumda ilan yok.', 'No jobs with this status.')}</p>
                    : <ul className="stack g18 sec1">{shown.map((item) => {
                      const own = applications.filter((entry) => entry.jobId === item.id);
                      const counts = countStages(own);
                      const summary = stageSummary(counts) || L('Henüz aday yok', 'No candidates yet');
                      const missing = criteria[item.id] && !criteria[item.id].version;
                      const late = item.status === 'yayinda' && isExpired(item);
                      return <li key={item.id} className={`card ejob ${item.status === 'yayinda' ? '' : 'quiet'}`}>
                        <div className="ej">
                          <div className="stack tight2"><JobStatusTag status={item.status} /><h2 className="brk">{item.title}</h2><p className="sub">{companies.length > 1 ? `${item.companyName}, ` : ''}{jobTerms(item)}</p></div>
                          <div className="stack tight2"><StageLine counts={counts} label={summary} /><p className="sm">{summary}</p><p className={`sm ${late ? 'over' : 'dim'}`}>{deadlineText(item)}</p></div>
                          <button type="button" onClick={() => onOpenCandidates(item.id)} className={`btn ${own.length ? 'p' : 'g'}`}><span>{own.length} {L('başvuru', own.length === 1 ? 'application' : 'applications')}</span> <Go /></button>
                        </div>
                        <div className="foot row wrap"><button type="button" onClick={() => open('form', item.id)} className="lk sm"><Ic n="edit" s={18} />{i18n.t('Düzenle')}</button><button type="button" onClick={() => open('criteria', item.id)} className={`lk sm ${missing ? 'late' : ''}`}><Ic n="aim" s={18} />{missing ? L('Ölçüt belirle', 'Set criteria') : L('Ölçütler', 'Criteria')}</button><button type="button" disabled={busy} onClick={() => archive(item)} className="lk sm dim ml-auto"><Ic n="box" s={18} />{i18n.t('Arşivle')}</button></div>
                      </li>;
                    })}</ul>}
                </>}
    {confirmDialog}
  </main>;
}
