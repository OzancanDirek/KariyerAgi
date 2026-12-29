import { PathoraLoader } from '../../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../../i18n.js';
import { useEffect, useState } from 'react';
import { Ic } from '../../../design/icons.jsx';
import { More } from '../../../design/ui.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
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
    <div className="row sp top">{heading ? <h2>{heading}</h2> : <span />}<button type="button" onClick={() => open()} className="btn g sm"><Ic n="plus" s={18} />{i18n.t("Eğitim Ekle")}</button></div>
    {loading && <PathoraLoader variant="inline" message={i18n.t('Eğitim bilgilerin yükleniyor…')} />}
    {error && !editing && <p role="alert" className="msg bad sec1">{error}</p>}
    {!loading && !error && items.length === 0 && <p className="dim sec1">{i18n.t("Henüz eğitim eklenmedi.")}</p>}
    {items.length > 0 && <ul className="list sec1 recs">{visibleProfileRecords(sortRecentFirst(items, 'startDate'), previewLimit).map((item) => <li key={item.id}><article className="row sp top">
      <div className="stack tight2 grow"><b className="h3 brk">{item.institution}</b>
        <span className="sub">{[i18n.t(degrees.find(([value]) => value === item.degree)?.[1] ?? ''), item.fieldOfStudy].filter(Boolean).join(' · ')}</span>
        {(item.startDate || item.endDate) && <span className="sm dim">{item.startDate ? formatMonth(item.startDate) : i18n.t('Başlangıç belirtilmedi')} – {formatMonth(item.endDate)}</span>}
        {item.gradeAverage != null && <span className="sm dim">{i18n.t('Not ortalaması:')} {item.gradeAverage} / {item.gradeScale}</span>}
        {item.description && <p className="pre">{item.description}</p>}</div>
      <span className="row tight"><button type="button" className="ico sm" onClick={() => open(item)} aria-label={i18n.t("Eğitimi düzenle")} title={i18n.t("Eğitimi düzenle")}><Ic n="edit" s={20} /></button><button type="button" className="ico sm" disabled={deleting === item.id} onClick={async () => { if (await confirm(i18n.t("Bu eğitim kaydını silmek istiyor musun?"))) { remove(item.id); } }} aria-label={i18n.t("Eğitimi sil")} title={i18n.t("Eğitimi sil")}><Ic n="bin" s={20} /></button></span>
    </article></li>)}</ul>}
    {onShowAll && items.length > 0 && <p className="sec1"><More onClick={onShowAll}>{i18n.t('Tümünü gör (')}{items.length})</More></p>}
    <Modal isOpen={Boolean(editing)} onClose={close} title={editing === 'new' ? i18n.t("Eğitim ekle") : i18n.t("Eğitimi düzenle")} maxWidth="xl">
      <ValidatedForm onSubmit={save} validate={validate} failure={failure} className="stack g18">
        <FormFailure failure={failure} />
        {catalogError && <p role="alert" className="msg bad">{catalogError}</p>}
        <SearchableSelect name="institution" label={i18n.t('Kurum')} required value={form.institution} options={[...universities, otherSchool]} onChange={selectSchool} disabled={!universityPrograms} placeholder={universityPrograms ? i18n.t("Üniversite seçiniz") : i18n.t("Üniversiteler yükleniyor...")} />
        {(form.institution === otherSchool || (form.institution && !schoolKnown)) && <label className="f">{i18n.t("Kurum adı")}<input name="institutionOther" required maxLength={200} value={form.institution === otherSchool ? form.institutionOther : form.institution} onChange={(e) => setForm({ ...form, [form.institution === otherSchool ? 'institutionOther' : 'institution']: e.target.value })} placeholder={i18n.t('Lise veya listede olmayan kurum')} /><FieldError name="institutionOther" /></label>}
        <div className="two"><label className="f">{i18n.t("Derece")}<select name="degree" value={form.degree || ''} onChange={(e) => setForm({ ...form, degree: e.target.value })}><option value="">{i18n.t("Seçiniz")}</option>{degrees.map(([value, label]) => <option key={value} value={value}>{i18n.t(label)}</option>)}</select><FieldError name="degree" /></label><div><SearchableSelect label={i18n.t("Bölüm")} value={form.fieldOfStudy} options={departments.length ? [...departments, otherDepartment] : [otherDepartment]} onChange={(value) => setForm({ ...form, fieldOfStudy: value, fieldOfStudyOther: '' })} disabled={!form.institution} placeholder={form.institution ? i18n.t("Bölüm seçiniz") : i18n.t("Önce kurum seçiniz")} /></div></div>
        {(form.fieldOfStudy === otherDepartment || (form.fieldOfStudy && !departmentKnown)) && <label className="f">{i18n.t("Bölüm adı")}<input name="fieldOfStudy" maxLength={200} value={form.fieldOfStudy === otherDepartment ? form.fieldOfStudyOther : form.fieldOfStudy} onChange={(e) => setForm({ ...form, [form.fieldOfStudy === otherDepartment ? 'fieldOfStudyOther' : 'fieldOfStudy']: e.target.value })} placeholder={i18n.t("Listede olmayan bölüm")} /><FieldError name="fieldOfStudy" /></label>}
        <div className="two"><label className="f">{i18n.t("Başlangıç tarihi")}<input name="startDate" type="date" value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /><FieldError name="startDate" /></label><label className="f">{i18n.t("Bitiş tarihi")}<input name="endDate" type="date" value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /><FieldError name="endDate" /></label></div>
        <div className="two"><label className="f">{i18n.t("Not ölçeği")}<select name="gradeScale" value={form.gradeScale ?? ''} onChange={(e) => setForm({ ...form, gradeScale: e.target.value, gradeAverage: e.target.value ? form.gradeAverage : '' })}><option value="">{i18n.t("Seçiniz")}</option><option value="4">4</option><option value="5">5</option><option value="100">100</option></select><FieldError name="gradeScale" /></label><label className="f">{i18n.t("Not ortalaması")}<input name="gradeAverage" type="number" step="0.01" min="0" max={form.gradeScale || undefined} disabled={!form.gradeScale} value={form.gradeAverage ?? ''} onChange={(e) => setForm({ ...form, gradeAverage: e.target.value })} /><FieldError name="gradeAverage" /></label></div>
        <label className="f">{i18n.t("Açıklama")}<textarea name="description" maxLength={2000} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /><FieldError name="description" /></label>
        <div><Button type="submit" variant="accent" isLoading={saving}>{i18n.t("Kaydet")}</Button></div>
      </ValidatedForm>
    </Modal>
  {confirmDialog}
  </>;
}
