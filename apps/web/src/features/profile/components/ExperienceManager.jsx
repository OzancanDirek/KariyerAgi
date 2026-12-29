import { PathoraLoader } from '../../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../../i18n.js';
import { Ic } from '../../../design/icons.jsx';
import { More } from '../../../design/ui.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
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
    <div className="row sp top">{heading ? <h2>{heading}</h2> : <span />}<button type="button" onClick={() => open()} className="btn g sm"><Ic n="plus" s={18} />{i18n.t("Deneyim Ekle")}</button></div>
    {loading && <PathoraLoader variant="inline" message={i18n.t('Deneyimlerin yükleniyor…')} />}
    {error && !editing && <p role="alert" className="msg bad sec1">{error}</p>}
    {!loading && !error && items.length === 0 && <p className="dim sec1">{i18n.t("Henüz deneyim eklenmedi.")}</p>}
    {items.length > 0 && <ul className="list sec1 recs">{visibleProfileRecords(sortRecentFirst(items, 'startDate'), previewLimit).map((item) => <li key={item.id}><article className="row sp top">
      <div className="stack tight2 grow"><b className="h3 brk">{item.position}</b>
        <span className="sub">{item.company}{item.location ? ` · ${item.location}` : ''}</span>
        <span className="sm dim">{formatMonth(item.startDate)} – {formatMonth(item.endDate)}{(item.employmentType || item.workModel) && ` · ${[employmentTypes.find(([value]) => value === item.employmentType)?.[1], workModels.find(([value]) => value === item.workModel)?.[1]].filter(Boolean).map((label) => i18n.t(label)).join(' · ')}`}</span>
        {item.description && <p className="pre">{item.description}</p>}</div>
      <span className="row tight"><button type="button" className="ico sm" onClick={() => open(item)} aria-label={i18n.t("Deneyimi düzenle")} title={i18n.t("Deneyimi düzenle")}><Ic n="edit" s={20} /></button><button type="button" className="ico sm" disabled={deleting === item.id} onClick={async () => { if (await confirm(i18n.t('Bu deneyimi silmek istiyor musun?'))) { remove(item.id); } }} aria-label={i18n.t('Deneyimi sil')} title={i18n.t('Deneyimi sil')}><Ic n="bin" s={20} /></button></span>
    </article></li>)}</ul>}
    {onShowAll && items.length > 0 && <p className="sec1"><More onClick={onShowAll}>{i18n.t('Tümünü gör (')}{items.length})</More></p>}
    <Modal isOpen={Boolean(editing)} onClose={close} title={editing === 'new' ? i18n.t('Deneyim ekle') : i18n.t("Deneyimi düzenle")} maxWidth="xl">
      <ValidatedForm onSubmit={save} validate={validate} failure={failure} className="stack g18">
        <FormFailure failure={failure} />
        <div className="two"><label className="f">{i18n.t("Pozisyon *")}<input name="position" required maxLength={150} value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} /><FieldError name="position" /></label><label className="f">{i18n.t("Şirket *")}<input name="company" required maxLength={150} value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /><FieldError name="company" /></label></div>
        <div className="two"><label className="f">{i18n.t("Çalışma tipi")}<select name="employmentType" value={form.employmentType || ''} onChange={(e) => setForm({ ...form, employmentType: e.target.value })}><option value="">{i18n.t("Seçiniz")}</option>{employmentTypes.map(([value, label]) => <option key={value} value={value}>{i18n.t(label)}</option>)}</select><FieldError name="employmentType" /></label><label className="f">{i18n.t("Çalışma modeli")}<select name="workModel" value={form.workModel || ''} onChange={(e) => setForm({ ...form, workModel: e.target.value })}><option value="">{i18n.t("Seçiniz")}</option>{workModels.map(([value, label]) => <option key={value} value={value}>{i18n.t(label)}</option>)}</select><FieldError name="workModel" /></label></div>
        <label className="f">{i18n.t("Konum")}<input name="location" maxLength={150} value={form.location || ''} onChange={(e) => setForm({ ...form, location: e.target.value })} /><FieldError name="location" /></label>
        <div className="two"><label className="f">{i18n.t("Başlangıç tarihi *")}<input name="startDate" type="date" required value={form.startDate || ''} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /><FieldError name="startDate" /></label><label className="f">{i18n.t("Bitiş tarihi")}<input name="endDate" type="date" value={form.endDate || ''} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /><FieldError name="endDate" /></label></div>
        <label className="f">{i18n.t("Açıklama")}<textarea name="description" maxLength={5000} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} /><FieldError name="description" /></label>
        <div><Button type="submit" variant="accent" isLoading={saving}>{i18n.t("Kaydet")}</Button></div>
      </ValidatedForm>
    </Modal>
  {confirmDialog}
  </>;
}
