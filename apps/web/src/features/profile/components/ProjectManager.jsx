import { PathoraLoader } from '../../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../../i18n.js';
import { Ic } from '../../../design/icons.jsx';
import { More } from '../../../design/ui.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { FieldError, FormFailure, ValidatedForm } from '../../../shared/forms/ValidatedForm.jsx';
import { fieldMessages } from '../../../shared/forms/validationMessages.js';
import { dateRangeProblems } from '../../../shared/forms/validationRules.js';
import { sortRecentFirst, visibleProfileRecords } from './profileRecordPreview.js';
import { useConfirm } from '../../../shared/ui/ConfirmDialog.jsx';
import { useCandidateRecords } from '../hooks/useCandidateRecords.js';
import { projectApi } from '../api/projectApi.js';

const empty = { name: '', description: '', role: '', technologiesText: '', projectUrl: '', codeUrl: '', startDate: '', endDate: '' };

function toPayload(form) {
  return {
    name: form.name,
    description: form.description || null,
    role: form.role || null,
    technologies: form.technologiesText.split(',').map((value) => value.trim()).filter(Boolean),
    projectUrl: form.projectUrl || null,
    codeUrl: form.codeUrl || null,
    startDate: form.startDate || null,
    endDate: form.endDate || null,
  };
}

export function ProjectManager({ runAuthenticated, previewLimit, onShowAll, heading }) {
  const [confirm, confirmDialog] = useConfirm();
  const { items, loading, error, failure, editing, form, setForm, saving, deleting, open, close, save, remove } =
    useCandidateRecords(projectApi, runAuthenticated, empty, toPayload);

  function openProject(item) {
    open(item);
    if (item) {
      setForm((current) => ({ ...current, technologiesText: (item.technologies || []).join(', ') }));
    }
  }

  function validate() {
    const { start, end } = dateRangeProblems(form.startDate, form.endDate);
    return fieldMessages({ startDate: start, endDate: end });
  }

  return <>
    <div className="row sp top">{heading ? <h2>{heading}</h2> : <span />}<button type="button" onClick={() => openProject()} className="btn g sm"><Ic n="plus" s={18} />{i18n.t("Proje Ekle")}</button></div>
    {loading && <PathoraLoader variant="inline" message={i18n.t('Projelerin yükleniyor…')} />}
    {error && !editing && <p role="alert" className="msg bad sec1">{error}</p>}
    {!loading && !error && items.length === 0 && <p className="dim sec1">{i18n.t("Henüz proje eklenmedi.")}</p>}
    {items.length > 0 && <ul className="list sec1 recs">{visibleProfileRecords(sortRecentFirst(items, 'startDate'), previewLimit).map((item) => <li key={item.id}><article className="row sp top">
      <div className="stack tight2 grow"><b className="h3 brk">{item.name}</b>
        {item.role && <span className="sub">{item.role}</span>}
        {item.description && <p className="pre line-clamp-3">{item.description}</p>}
        {item.technologies?.length > 0 && <span className="row wrap chips">{item.technologies.map((technology) => <span key={technology} className="tag">{technology}</span>)}</span>}
        {(item.projectUrl || item.codeUrl) && <span className="row wrap">{item.projectUrl && <a href={item.projectUrl} target="_blank" rel="noreferrer" className="lk sm">{i18n.t('Projeyi aç')}<Ic n="link" s={16} /></a>}{item.codeUrl && <a href={item.codeUrl} target="_blank" rel="noreferrer" className="lk sm">{i18n.t('Kodu aç')}<Ic n="link" s={16} /></a>}</span>}</div>
      <span className="row tight"><button type="button" className="ico sm" onClick={() => openProject(item)} aria-label={i18n.t("Projeyi düzenle")} title={i18n.t("Projeyi düzenle")}><Ic n="edit" s={20} /></button><button type="button" className="ico sm" disabled={deleting === item.id} onClick={async () => { if (await confirm(i18n.t('Bu projeyi silmek istiyor musun?'))) { remove(item.id); } }} aria-label={i18n.t('Projeyi sil')} title={i18n.t('Projeyi sil')}><Ic n="bin" s={20} /></button></span>
    </article></li>)}</ul>}
    {onShowAll && items.length > 0 && <p className="sec1"><More onClick={onShowAll}>{i18n.t('Tümünü gör (')}{items.length})</More></p>}
    <Modal isOpen={Boolean(editing)} onClose={close} title={editing === 'new' ? i18n.t('Proje ekle') : i18n.t("Projeyi düzenle")} maxWidth="xl">
      <ValidatedForm onSubmit={save} validate={validate} failure={failure} className="stack g18">
        <FormFailure failure={failure} />
        <label className="f">{i18n.t("Proje adı *")}<input name="name" required maxLength={200} value={form.name || ''} onChange={(event) => setForm({ ...form, name: event.target.value })} /><FieldError name="name" /></label>
        <label className="f">{i18n.t("Açıklama")}<textarea name="description" maxLength={5000} value={form.description || ''} onChange={(event) => setForm({ ...form, description: event.target.value })} /><FieldError name="description" /></label>
        <label className="f">{i18n.t("Projede rolün")}<input name="role" maxLength={150} value={form.role || ''} onChange={(event) => setForm({ ...form, role: event.target.value })} /><FieldError name="role" /></label>
        <label className="f">{i18n.t("Teknolojiler")}<input name="technologiesText" value={form.technologiesText || ''} onChange={(event) => setForm({ ...form, technologiesText: event.target.value })} placeholder="React, .NET, PostgreSQL" /><FieldError name="technologiesText" /><span className="hint">{i18n.t("Virgülle ayır; en fazla 20 teknoloji.")}</span></label>
        <div className="two"><label className="f">{i18n.t("Başlangıç tarihi")}<input name="startDate" type="date" value={form.startDate || ''} onChange={(event) => setForm({ ...form, startDate: event.target.value })} /><FieldError name="startDate" /></label><label className="f">{i18n.t("Bitiş tarihi")}<input name="endDate" type="date" value={form.endDate || ''} onChange={(event) => setForm({ ...form, endDate: event.target.value })} /><FieldError name="endDate" /></label></div>
        <div className="two"><label className="f">{i18n.t("Proje bağlantısı")}<input name="projectUrl" type="url" maxLength={300} value={form.projectUrl || ''} onChange={(event) => setForm({ ...form, projectUrl: event.target.value })} placeholder="https://..." /><FieldError name="projectUrl" /></label><label className="f">{i18n.t("Kod bağlantısı")}<input name="codeUrl" type="url" maxLength={300} value={form.codeUrl || ''} onChange={(event) => setForm({ ...form, codeUrl: event.target.value })} placeholder="https://..." /><FieldError name="codeUrl" /></label></div>
        <div><Button type="submit" variant="accent" isLoading={saving}>{i18n.t("Kaydet")}</Button></div>
      </ValidatedForm>
    </Modal>
  {confirmDialog}
  </>;
}
