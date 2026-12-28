import i18n from '../../../i18n.js';
import { ExternalLink, Github, Pencil, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { fieldClass } from './profileFormStyles.js';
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
    <div className={heading ? 'flex items-center justify-between gap-4 border-t-2 border-ink pt-4' : 'flex justify-end'}>{heading && <h2 className="font-display text-xl font-semibold text-ink">{heading}</h2>}<button type="button" onClick={() => openProject()} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border border-line-strong px-3 text-sm font-semibold text-ink hover:bg-wash"><Plus size={16} />{i18n.t("Proje Ekle")}</button></div>
    {loading && <p role="status" className="text-sm text-muted">{i18n.t("Projeler yükleniyor...")}</p>}
    {error && !editing && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
    {!loading && !error && items.length === 0 && <p className="border-b border-line py-8 text-base text-muted">{i18n.t("Henüz proje eklenmedi.")}</p>}
    <div className="mt-2">{visibleProfileRecords(sortRecentFirst(items, 'startDate'), previewLimit).map((item) => <article key={item.id} className="grid gap-x-8 gap-y-2 border-b border-line py-6 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0"><h3 className="font-display text-xl font-semibold text-ink [overflow-wrap:anywhere]">{item.name}</h3>{item.role && <p className="mt-1 text-base text-link">{item.role}</p>}
      {item.description && <p className="mt-3 line-clamp-3 max-w-[62ch] whitespace-pre-wrap text-base leading-7 text-ink">{item.description}</p>}
      {item.technologies?.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{item.technologies.map((technology) => <span key={technology} className="rounded-md border border-line-strong px-2 py-1 text-sm text-ink">{technology}</span>)}</div>}
      {(item.projectUrl || item.codeUrl) && <div className="mt-3 flex flex-wrap gap-4 text-sm font-semibold text-ink">{item.projectUrl && <a href={item.projectUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 border-b-2 border-ink hover:border-accent"><ExternalLink size={14} />{i18n.t("Projeyi aç")}</a>}{item.codeUrl && <a href={item.codeUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 border-b-2 border-ink hover:border-accent"><Github size={14} />{i18n.t("Kodu aç")}</a>}</div>}</div>
      <div className="flex gap-1 sm:justify-end"><button type="button" onClick={() => openProject(item)} aria-label={i18n.t("Projeyi düzenle")} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-wash hover:text-ink"><Pencil size={15} /></button><button type="button" disabled={deleting === item.id} onClick={async () => { if (await confirm(i18n.t('Bu projeyi silmek istiyor musun?'))) { remove(item.id); } }} aria-label={i18n.t('Projeyi sil')} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-danger-bg hover:text-danger"><Trash2 size={15} /></button></div>
    </article>)}</div>
    {onShowAll && items.length > 0 && <div className="mt-5"><button type="button" onClick={onShowAll} className="border-b-2 border-ink text-sm font-semibold text-ink hover:border-accent">{i18n.t("Tümünü gör (")}{items.length})</button></div>}
    <Modal isOpen={Boolean(editing)} onClose={close} title={editing === 'new' ? i18n.t('Proje ekle') : i18n.t("Projeyi düzenle")} maxWidth="xl">
      <ValidatedForm onSubmit={save} validate={validate} failure={failure} className="space-y-4">
        <FormFailure failure={failure} />
        <label className="block text-sm font-medium">{i18n.t("Proje adı *")}<input name="name" className={fieldClass} required maxLength={200} value={form.name || ''} onChange={(event) => setForm({ ...form, name: event.target.value })} /><FieldError name="name" /></label>
        <label className="block text-sm font-medium">{i18n.t("Açıklama")}<textarea name="description" className={`${fieldClass} min-h-24 resize-y`} maxLength={5000} value={form.description || ''} onChange={(event) => setForm({ ...form, description: event.target.value })} /><FieldError name="description" /></label>
        <label className="block text-sm font-medium">{i18n.t("Projede rolün")}<input name="role" className={fieldClass} maxLength={150} value={form.role || ''} onChange={(event) => setForm({ ...form, role: event.target.value })} /><FieldError name="role" /></label>
        <label className="block text-sm font-medium">{i18n.t("Teknolojiler")}<input name="technologiesText" className={fieldClass} value={form.technologiesText || ''} onChange={(event) => setForm({ ...form, technologiesText: event.target.value })} placeholder="React, .NET, PostgreSQL" /><FieldError name="technologiesText" /><span className="mt-1 block text-xs text-soft">{i18n.t("Virgülle ayır; en fazla 20 teknoloji.")}</span></label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">{i18n.t("Başlangıç tarihi")}<input name="startDate" type="date" className={fieldClass} value={form.startDate || ''} onChange={(event) => setForm({ ...form, startDate: event.target.value })} /><FieldError name="startDate" /></label><label className="text-sm font-medium">{i18n.t("Bitiş tarihi")}<input name="endDate" type="date" className={fieldClass} value={form.endDate || ''} onChange={(event) => setForm({ ...form, endDate: event.target.value })} /><FieldError name="endDate" /></label></div>
        <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium">{i18n.t("Proje bağlantısı")}<input name="projectUrl" type="url" className={fieldClass} maxLength={300} value={form.projectUrl || ''} onChange={(event) => setForm({ ...form, projectUrl: event.target.value })} placeholder="https://..." /><FieldError name="projectUrl" /></label><label className="block text-sm font-medium">{i18n.t("Kod bağlantısı")}<input name="codeUrl" type="url" className={fieldClass} maxLength={300} value={form.codeUrl || ''} onChange={(event) => setForm({ ...form, codeUrl: event.target.value })} placeholder="https://..." /><FieldError name="codeUrl" /></label></div>
        <div className="flex justify-end"><Button type="submit" isLoading={saving}>{i18n.t("Kaydet")}</Button></div>
      </ValidatedForm>
    </Modal>
  {confirmDialog}
  </>;
}
