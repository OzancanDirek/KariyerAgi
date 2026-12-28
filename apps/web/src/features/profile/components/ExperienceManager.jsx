import i18n from '../../../i18n.js';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { fieldClass } from './profileFormStyles.js';
import { FieldError, FormFailure, ValidatedForm } from '../../../shared/forms/ValidatedForm.jsx';
import { fieldMessages } from '../../../shared/forms/validationMessages.js';
import { dateRangeProblems } from '../../../shared/forms/validationRules.js';
import { experienceApi } from '../api/experienceApi.js';
import { useCandidateRecords } from '../hooks/useCandidateRecords.js';
import { formatMonth, sortRecentFirst, visibleProfileRecords } from './profileRecordPreview.js';
import { useConfirm } from '../../../shared/ui/ConfirmDialog.jsx';

const empty = { position: '', company: '', employmentType: '', workModel: '', location: '', startDate: '', endDate: '', description: '' };
const employmentTypes = [['tam_zamanli', 'Tam zamanlı'], ['yari_zamanli', 'Yarı zamanlı'], ['staj', 'Staj'], ['serbest', 'Serbest'], ['gonullu', 'Gönüllü'], ['proje_bazli', 'Proje bazlı']];
const workModels = [['uzaktan', 'Uzaktan'], ['hibrit', 'Hibrit'], ['ofis', 'Ofis']];

export function ExperienceManager({ runAuthenticated, previewLimit, onShowAll, heading }) {
  const [confirm, confirmDialog] = useConfirm();
  const { items, loading, error, failure, editing, form, setForm, saving, deleting, open, close, save, remove } =
    useCandidateRecords(experienceApi, runAuthenticated, empty, (value) => ({
      ...value,
      employmentType: value.employmentType || null,
      workModel: value.workModel || null,
      endDate: value.endDate || null,
    }));

  function validate() {
    const { start, end } = dateRangeProblems(form.startDate, form.endDate);
    return fieldMessages({ startDate: start, endDate: end });
  }

  return <>
    <div className={heading ? 'flex items-center justify-between gap-4 border-t-2 border-ink pt-4' : 'flex justify-end'}>{heading && <h2 className="font-display text-xl font-semibold text-ink">{heading}</h2>}<button type="button" onClick={() => open()} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border border-line-strong px-3 text-sm font-semibold text-ink hover:bg-wash"><Plus size={16} />{i18n.t("Deneyim Ekle")}</button></div>
    {loading && <p role="status" className="text-sm text-muted">{i18n.t("Deneyimler yükleniyor...")}</p>}
    {error && !editing && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
    {!loading && !error && items.length === 0 && <p className="border-b border-line py-8 text-base text-muted">{i18n.t("Henüz deneyim eklenmedi.")}</p>}
    <div className="mt-2">{visibleProfileRecords(sortRecentFirst(items, 'startDate'), previewLimit).map((item) => <article key={item.id} className="grid gap-x-8 gap-y-2 border-b border-line py-6 sm:grid-cols-[170px_minmax(0,1fr)_auto]">
      <p className="text-sm leading-6 text-muted">{!item.endDate && <span aria-hidden="true" className="mr-2 inline-block h-2 w-2 bg-accent" />}{formatMonth(item.startDate)}<br />– {formatMonth(item.endDate)}</p>
      <div className="min-w-0"><h3 className="font-display text-xl font-semibold text-ink [overflow-wrap:anywhere]">{item.position}</h3><p className="mt-1 text-base text-link">{item.company}{item.location ? ` · ${item.location}` : ''}</p>
        {(item.employmentType || item.workModel) && <p className="mt-1 text-sm text-muted">{[employmentTypes.find(([value]) => value === item.employmentType)?.[1], workModels.find(([value]) => value === item.workModel)?.[1]].filter(Boolean).map((label) => i18n.t(label)).join(' · ')}</p>}
        {item.description && <p className="mt-3 max-w-[62ch] whitespace-pre-wrap text-base leading-7 text-ink">{item.description}</p>}</div>
      <div className="flex gap-1 sm:justify-end"><button type="button" onClick={() => open(item)} aria-label={i18n.t("Deneyimi düzenle")} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-wash hover:text-ink"><Pencil size={15} /></button><button type="button" disabled={deleting === item.id} onClick={async () => { if (await confirm(i18n.t('Bu deneyimi silmek istiyor musun?'))) { remove(item.id); } }} aria-label={i18n.t('Deneyimi sil')} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-danger-bg hover:text-danger"><Trash2 size={15} /></button></div>
    </article>)}</div>
    {onShowAll && items.length > 0 && <div className="mt-5"><button type="button" onClick={onShowAll} className="border-b-2 border-ink text-sm font-semibold text-ink hover:border-accent">{i18n.t("Tümünü gör (")}{items.length})</button></div>}
    <Modal isOpen={Boolean(editing)} onClose={close} title={editing === 'new' ? i18n.t('Deneyim ekle') : i18n.t("Deneyimi düzenle")} maxWidth="xl">
      <ValidatedForm onSubmit={save} validate={validate} failure={failure} className="space-y-4">
        <FormFailure failure={failure} />
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">{i18n.t("Pozisyon *")}<input name="position" className={fieldClass} required maxLength={150} value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} /><FieldError name="position" /></label><label className="text-sm font-medium">{i18n.t("Şirket *")}<input name="company" className={fieldClass} required maxLength={150} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /><FieldError name="company" /></label></div>
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">{i18n.t("Çalışma tipi")}<select name="employmentType" className={fieldClass} value={form.employmentType || ''} onChange={(e) => setForm({ ...form, employmentType: e.target.value })}><option value="">{i18n.t("Seçiniz")}</option>{employmentTypes.map(([value, label]) => <option key={value} value={value}>{i18n.t(label)}</option>)}</select><FieldError name="employmentType" /></label><label className="text-sm font-medium">{i18n.t("Çalışma modeli")}<select name="workModel" className={fieldClass} value={form.workModel || ''} onChange={(e) => setForm({ ...form, workModel: e.target.value })}><option value="">{i18n.t("Seçiniz")}</option>{workModels.map(([value, label]) => <option key={value} value={value}>{i18n.t(label)}</option>)}</select><FieldError name="workModel" /></label></div>
        <label className="block text-sm font-medium">{i18n.t("Konum")}<input name="location" className={fieldClass} maxLength={150} value={form.location || ''} onChange={(e) => setForm({ ...form, location: e.target.value })} /><FieldError name="location" /></label>
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">{i18n.t("Başlangıç tarihi *")}<input name="startDate" type="date" className={fieldClass} required value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /><FieldError name="startDate" /></label><label className="text-sm font-medium">{i18n.t("Bitiş tarihi")}<input name="endDate" type="date" className={fieldClass} value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /><FieldError name="endDate" /></label></div>
        <label className="block text-sm font-medium">{i18n.t("Açıklama")}<textarea name="description" className={`${fieldClass} min-h-28 resize-y`} maxLength={5000} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /><FieldError name="description" /></label>
        <div className="flex justify-end"><Button type="submit" isLoading={saving}>{i18n.t("Kaydet")}</Button></div>
      </ValidatedForm>
    </Modal>
  {confirmDialog}
  </>;
}
