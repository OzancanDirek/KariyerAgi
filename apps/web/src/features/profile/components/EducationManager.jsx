import i18n from '../../../i18n.js';
import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { fieldClass } from './profileFormStyles.js';
import { FieldError, FormFailure, ValidatedForm } from '../../../shared/forms/ValidatedForm.jsx';
import { fieldMessages } from '../../../shared/forms/validationMessages.js';
import { dateRangeProblems } from '../../../shared/forms/validationRules.js';
import { educationApi } from '../api/educationApi.js';
import { useCandidateRecords } from '../hooks/useCandidateRecords.js';
import { formatMonth, sortRecentFirst, visibleProfileRecords } from './profileRecordPreview.js';
import { useConfirm } from '../../../shared/ui/ConfirmDialog.jsx';
import { SearchableSelect } from './SearchableSelect.jsx';

const otherSchool = 'DİĞER KURUM / LİSE';
const otherDepartment = 'DİĞER BÖLÜM';
const empty = { institution: '', institutionOther: '', degree: '', fieldOfStudy: '', fieldOfStudyOther: '', startDate: '', endDate: '', gradeAverage: '', gradeScale: '', description: '' };
const degrees = [['lise', 'Lise'], ['onlisans', 'Ön lisans'], ['lisans', 'Lisans'], ['yuksek_lisans', 'Yüksek lisans'], ['doktora', 'Doktora'], ['diger', 'Diğer']];

function toPayload(value) {
  const gradeAverage = value.gradeAverage === '' || value.gradeAverage === null
    ? null
    : Number(String(value.gradeAverage).replace(',', '.'));
  if (gradeAverage !== null && !Number.isFinite(gradeAverage)) {
    throw new Error(i18n.t('Not ortalaması için geçerli bir sayı girin.'));
  }
  return {
    institution: value.institution === otherSchool ? value.institutionOther : value.institution,
    degree: value.degree || null,
    fieldOfStudy: value.fieldOfStudy === otherDepartment ? value.fieldOfStudyOther || null : value.fieldOfStudy || null,
    startDate: value.startDate || null,
    endDate: value.endDate || null,
    gradeAverage,
    gradeScale: value.gradeScale === '' || value.gradeScale === null ? null : Number(value.gradeScale),
    description: value.description || null,
  };
}

export function EducationManager({ runAuthenticated, previewLimit, onShowAll, heading }) {
  const [confirm, confirmDialog] = useConfirm();
  const { items, loading, error, failure, editing, form, setForm, saving, deleting, open, close, save, remove } =
    useCandidateRecords(educationApi, runAuthenticated, empty, toPayload);
  const [universityPrograms, setUniversityPrograms] = useState(null);
  const [catalogError, setCatalogError] = useState('');

  useEffect(() => {
    if (editing && !universityPrograms) {
      import('../data/universityPrograms.json').then((module) => {
        setUniversityPrograms(module.default);
      }).catch(() => {
        setCatalogError(i18n.t('Okul ve bölüm listesi yüklenemedi. Sayfayı yenileyip tekrar deneyin.'));
      });
    }
  }, [editing, universityPrograms]);

  const universities = Object.keys(universityPrograms || {});
  const schoolKey = universities.find((name) => name.localeCompare(form.institution, 'tr', { sensitivity: 'base' }) === 0);
  const schoolKnown = Boolean(schoolKey);
  const departments = universityPrograms?.[schoolKey] || [];
  const departmentKnown = departments.some((name) => name.localeCompare(form.fieldOfStudy || '', 'tr', { sensitivity: 'base' }) === 0);

  function selectSchool(value) {
    setForm({ ...form, institution: value, institutionOther: '', fieldOfStudy: '', fieldOfStudyOther: '' });
  }

  function validate() {
    const { start, end } = dateRangeProblems(form.startDate, form.endDate, { endYearsAhead: 10 });
    return fieldMessages({ startDate: start, endDate: end });
  }

  return <>
    <div className={heading ? 'flex items-center justify-between gap-4 border-t-2 border-ink pt-4' : 'flex justify-end'}>{heading && <h2 className="font-display text-xl font-semibold text-ink">{heading}</h2>}<button type="button" onClick={() => open()} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border border-line-strong px-3 text-sm font-semibold text-ink hover:bg-wash"><Plus size={16} />{i18n.t("Eğitim Ekle")}</button></div>
    {loading && <p role="status" className="text-sm text-muted">{i18n.t("Eğitimler yükleniyor...")}</p>}
    {error && !editing && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
    {!loading && !error && items.length === 0 && <p className="border-b border-line py-8 text-base text-muted">{i18n.t("Henüz eğitim eklenmedi.")}</p>}
    <div className="mt-2">{visibleProfileRecords(sortRecentFirst(items, 'startDate'), previewLimit).map((item) => <article key={item.id} className="grid gap-x-8 gap-y-2 border-b border-line py-6 sm:grid-cols-[170px_minmax(0,1fr)_auto]">
      <p className="text-sm leading-6 text-muted">{(item.startDate || item.endDate) && <>{item.startDate ? formatMonth(item.startDate) : i18n.t("Başlangıç belirtilmedi")}<br />– {formatMonth(item.endDate)}</>}</p>
      <div className="min-w-0"><h3 className="font-display text-xl font-semibold text-ink [overflow-wrap:anywhere]">{item.institution}</h3><p className="mt-1 text-base text-link">{[i18n.t(degrees.find(([value]) => value === item.degree)?.[1] ?? ''), item.fieldOfStudy].filter(Boolean).join(' · ')}</p>
        {item.gradeAverage != null && <p className="mt-1 text-sm text-muted">{i18n.t("Not ortalaması:")} {item.gradeAverage} / {item.gradeScale}</p>}
        {item.description && <p className="mt-3 max-w-[62ch] whitespace-pre-wrap text-base leading-7 text-ink">{item.description}</p>}</div>
      <div className="flex gap-1 sm:justify-end"><button type="button" onClick={() => open(item)} aria-label={i18n.t("Eğitimi düzenle")} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-wash hover:text-ink"><Pencil size={15} /></button><button type="button" disabled={deleting === item.id} onClick={async () => { if (await confirm(i18n.t("Bu eğitim kaydını silmek istiyor musun?"))) { remove(item.id); } }} aria-label={i18n.t("Eğitimi sil")} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-danger-bg hover:text-danger"><Trash2 size={15} /></button></div>
    </article>)}</div>
    {onShowAll && items.length > 0 && <div className="mt-5"><button type="button" onClick={onShowAll} className="border-b-2 border-ink text-sm font-semibold text-ink hover:border-accent">{i18n.t("Tümünü gör (")}{items.length})</button></div>}
    <Modal isOpen={Boolean(editing)} onClose={close} title={editing === 'new' ? i18n.t("Eğitim ekle") : i18n.t("Eğitimi düzenle")} maxWidth="xl">
      <ValidatedForm onSubmit={save} validate={validate} failure={failure} className="space-y-4">
        <FormFailure failure={failure} />
        {catalogError && <p role="alert" className="text-sm text-danger">{catalogError}</p>}
        <SearchableSelect name="institution" label={i18n.t('Kurum')} required value={form.institution} options={[...universities, otherSchool]} onChange={selectSchool} disabled={!universityPrograms} placeholder={universityPrograms ? i18n.t("Üniversite seçiniz") : i18n.t("Üniversiteler yükleniyor...")} />
        {(form.institution === otherSchool || (form.institution && !schoolKnown)) && <label className="block text-sm font-medium">{i18n.t("Kurum adı")}<input name="institutionOther" className={fieldClass} required maxLength={200} value={form.institution === otherSchool ? form.institutionOther : form.institution} onChange={(e) => setForm({ ...form, [form.institution === otherSchool ? 'institutionOther' : 'institution']: e.target.value })} placeholder={i18n.t('Lise veya listede olmayan kurum')} /><FieldError name="institutionOther" /></label>}
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">{i18n.t("Derece")}<select name="degree" className={fieldClass} value={form.degree || ''} onChange={(e) => setForm({ ...form, degree: e.target.value })}><option value="">{i18n.t("Seçiniz")}</option>{degrees.map(([value, label]) => <option key={value} value={value}>{i18n.t(label)}</option>)}</select><FieldError name="degree" /></label><div><SearchableSelect label={i18n.t("Bölüm")} value={form.fieldOfStudy} options={departments.length ? [...departments, otherDepartment] : [otherDepartment]} onChange={(value) => setForm({ ...form, fieldOfStudy: value, fieldOfStudyOther: '' })} disabled={!form.institution} placeholder={form.institution ? i18n.t("Bölüm seçiniz") : i18n.t("Önce kurum seçiniz")} /></div></div>
        {(form.fieldOfStudy === otherDepartment || (form.fieldOfStudy && !departmentKnown)) && <label className="block text-sm font-medium">{i18n.t("Bölüm adı")}<input name="fieldOfStudy" className={fieldClass} maxLength={200} value={form.fieldOfStudy === otherDepartment ? form.fieldOfStudyOther : form.fieldOfStudy} onChange={(e) => setForm({ ...form, [form.fieldOfStudy === otherDepartment ? 'fieldOfStudyOther' : 'fieldOfStudy']: e.target.value })} placeholder={i18n.t("Listede olmayan bölüm")} /><FieldError name="fieldOfStudy" /></label>}
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">{i18n.t("Başlangıç tarihi")}<input name="startDate" type="date" className={fieldClass} value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /><FieldError name="startDate" /></label><label className="text-sm font-medium">{i18n.t("Bitiş tarihi")}<input name="endDate" type="date" className={fieldClass} value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /><FieldError name="endDate" /></label></div>
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">{i18n.t("Not ölçeği")}<select name="gradeScale" className={fieldClass} value={form.gradeScale ?? ''} onChange={(e) => setForm({ ...form, gradeScale: e.target.value, gradeAverage: e.target.value ? form.gradeAverage : '' })}><option value="">{i18n.t("Seçiniz")}</option><option value="4">4</option><option value="5">5</option><option value="100">100</option></select><FieldError name="gradeScale" /></label><label className="text-sm font-medium">{i18n.t("Not ortalaması")}<input name="gradeAverage" type="number" step="0.01" min="0" max={form.gradeScale || undefined} disabled={!form.gradeScale} className={fieldClass} value={form.gradeAverage ?? ''} onChange={(e) => setForm({ ...form, gradeAverage: e.target.value })} /><FieldError name="gradeAverage" /></label></div>
        <label className="block text-sm font-medium">{i18n.t("Açıklama")}<textarea name="description" className={`${fieldClass} min-h-28 resize-y`} maxLength={2000} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /><FieldError name="description" /></label>
        <div className="flex justify-end"><Button type="submit" isLoading={saving}>{i18n.t("Kaydet")}</Button></div>
      </ValidatedForm>
    </Modal>
  {confirmDialog}
  </>;
}
