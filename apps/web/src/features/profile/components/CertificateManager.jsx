import { PathoraLoader } from '../../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../../i18n.js';
import { useState } from 'react';
import { Ic } from '../../../design/icons.jsx';
import { More } from '../../../design/ui.jsx';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { FieldError, FormFailure, ValidatedForm } from '../../../shared/forms/ValidatedForm.jsx';
import { fieldMessages } from '../../../shared/forms/validationMessages.js';
import { dateRangeProblems } from '../../../shared/forms/validationRules.js';
import { CertificateDropzone } from './CertificateDropzone.jsx';
import { CertificateThumbnail } from './CertificateThumbnail.jsx';
import { certificateApi } from '../api/certificateApi.js';
import { useCandidateRecords } from '../hooks/useCandidateRecords.js';
import { formatMonth, sortRecentFirst, visibleProfileRecords } from './profileRecordPreview.js';
import { useConfirm } from '../../../shared/ui/ConfirmDialog.jsx';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);
const empty = { name: '', issuer: '', issueDate: '', expiryDate: '', credentialId: '', verificationUrl: '', file: null };

function toPayload(form) {
  if (form.file && (form.file.size > 10 * 1024 * 1024 || !/\.(pdf|jpe?g|png)$/i.test(form.file.name))) {
    throw new Error(L('PDF, JPG veya PNG biçiminde en fazla 10 MB dosya seç.', 'Choose a PDF, JPG or PNG file up to 10 MB.'));
  }
  return {
    name: form.name,
    issuer: form.issuer,
    issueDate: form.issueDate || null,
    expiryDate: form.expiryDate || null,
    credentialId: form.credentialId || null,
    verificationUrl: form.verificationUrl || null,
  };
}

export function CertificateManager({ runAuthenticated, previewLimit, onShowAll, heading }) {
  const [confirm, confirmDialog] = useConfirm();
  const afterSave = async (record, form) => {
    if (!form.file) {
      return record;
    }
    return runAuthenticated((token) => certificateApi.uploadDocument(token, record.id, form.file));
  };
  const { items, loading, error, failure, editing, form, setForm, saving, deleting, open, close, save, remove } =
    useCandidateRecords(certificateApi, runAuthenticated, empty, toPayload, afterSave);
  const [documentError, setDocumentError] = useState('');
  const [downloading, setDownloading] = useState(null);

  async function download(item) {
    setDownloading(item.id);
    setDocumentError('');
    try {
      const blob = await runAuthenticated((token) => certificateApi.downloadDocument(token, item.id));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = item.documentFileName || 'sertifika';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) {
      setDocumentError(failure.message);
    } finally {
      setDownloading(null);
    }
  }

  function validate() {
    const { start, end } = dateRangeProblems(form.issueDate, form.expiryDate, { endYearsAhead: 50 });
    return {
      ...fieldMessages({ issueDate: start === 'startInFuture' ? 'issueInFuture' : start, expiryDate: end }),
      ...(form.expiryDate && !form.issueDate ? { issueDate: L('Geçerlilik tarihi girdiysen veriliş tarihini de gir.', 'If you enter an expiry date, enter the issue date too.') } : {}),
    };
  }

  return <>
    <div className="row sp top">{heading ? <h2>{heading}</h2> : <span />}<button type="button" onClick={() => open()} className="btn g sm"><Ic n="plus" s={18} />{i18n.t("Sertifika Ekle")}</button></div>
    {loading && <PathoraLoader variant="inline" message={i18n.t('Sertifikaların yükleniyor…')} />}
    {error && !editing && <p role="alert" className="msg bad sec1">{error}</p>}
    {documentError && <p role="alert" className="msg bad sec1">{documentError}</p>}
    {!loading && !error && items.length === 0 && <p className="dim sec1">{i18n.t("Henüz sertifika eklenmedi.")}</p>}
    {items.length > 0 && <ul className="list sec1 recs">{visibleProfileRecords(sortRecentFirst(items, 'issueDate'), previewLimit).map((item) => <li key={item.id}><article className="row sp top">
      <CertificateThumbnail certificate={item} runAuthenticated={runAuthenticated} />
      <div className="stack tight2 grow"><b className="h3 brk">{item.name}</b>
        <span className="sub">{item.issuer}</span>
        {(item.issueDate || item.expiryDate || item.credentialId) && <span className="sm dim brk">{[item.issueDate && `${L('Veriliş', 'Issued')}: ${formatMonth(item.issueDate)}`, item.expiryDate && `${L('Geçerlilik', 'Valid until')}: ${formatMonth(item.expiryDate)}`, item.credentialId && `${L('No', 'ID')}: ${item.credentialId}`].filter(Boolean).join(' · ')}</span>}
        {(item.verificationUrl || item.hasDocument) && <span className="row wrap">
          {item.verificationUrl && <a href={item.verificationUrl} target="_blank" rel="noreferrer" className="lk sm">{L('Sertifika bağlantısı', 'Certificate link')}<Ic n="link" s={16} /></a>}
          {item.hasDocument && <button type="button" disabled={downloading === item.id} onClick={() => download(item)} title={item.documentFileName || i18n.t('Belgeyi indir')} className="lk sm">{i18n.t('Belgeyi indir')}<Ic n="load" s={16} /></button>}</span>}
        {item.verificationUrl && <span className="hint">{L('Adayın eklediği bağlantı; Pathora doğrulamadı', 'Added by the candidate; not verified by Pathora')}</span>}</div>
      <span className="row tight"><button type="button" className="ico sm" onClick={() => open(item)} aria-label={i18n.t("Sertifikayı düzenle")} title={i18n.t("Sertifikayı düzenle")}><Ic n="edit" s={20} /></button><button type="button" className="ico sm" disabled={deleting === item.id} onClick={async () => { if (await confirm(i18n.t("Bu sertifikayı ve yüklenen belgesini silmek istiyor musun?"))) { remove(item.id); } }} aria-label={i18n.t("Sertifikayı sil")} title={i18n.t("Sertifikayı sil")}><Ic n="bin" s={20} /></button></span>
    </article></li>)}</ul>}
    {onShowAll && items.length > 0 && <p className="sec1"><More onClick={onShowAll}>{i18n.t('Tümünü gör (')}{items.length})</More></p>}
    <Modal isOpen={Boolean(editing)} onClose={close} title={editing === 'new' ? i18n.t('Sertifika ekle') : i18n.t("Sertifikayı düzenle")} subtitle={i18n.t("Sertifika bilgilerini ve varsa belgeni profilinde paylaş.")} maxWidth="xl">
      <ValidatedForm onSubmit={save} validate={validate} failure={failure} className="stack g18">
        <FormFailure failure={failure} />
        <div className="two"><label className="f">{i18n.t("Sertifika adı *")}<input name="name" required maxLength={200} value={form.name || ''} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder={i18n.t("Örn. AWS Cloud Practitioner")} /><FieldError name="name" /></label><label className="f">{i18n.t("Veren kurum *")}<input name="issuer" required maxLength={200} value={form.issuer || ''} onChange={(event) => setForm({ ...form, issuer: event.target.value })} placeholder={i18n.t("Örn. Amazon Web Services")} /><FieldError name="issuer" /></label></div>
        <div className="two"><label className="f">{i18n.t("Veriliş tarihi")}<input name="issueDate" type="date" value={form.issueDate || ''} onChange={(event) => setForm({ ...form, issueDate: event.target.value })} /><FieldError name="issueDate" /></label><label className="f">{i18n.t("Geçerlilik bitiş tarihi")}<input name="expiryDate" type="date" value={form.expiryDate || ''} onChange={(event) => setForm({ ...form, expiryDate: event.target.value })} /><FieldError name="expiryDate" /></label></div>
        <div className="two"><label className="f">{i18n.t("Sertifika numarası")}<input name="credentialId" maxLength={100} value={form.credentialId || ''} onChange={(event) => setForm({ ...form, credentialId: event.target.value })} /><FieldError name="credentialId" /></label><label className="f">{L('Sertifika bağlantısı', 'Certificate link')}<input name="verificationUrl" type="url" maxLength={300} value={form.verificationUrl || ''} onChange={(event) => setForm({ ...form, verificationUrl: event.target.value })} placeholder="https://..." /><FieldError name="verificationUrl" /><span className="hint">{L('Sertifikayı gösteren sayfa. Pathora bu bağlantıyı doğrulamaz.', 'The page that shows your certificate. Pathora does not verify this link.')}</span></label></div>
        <CertificateDropzone file={form.file} existingFileName={form.documentFileName} disabled={saving} onChange={(file) => setForm((current) => ({ ...current, file }))} />
        <div><Button type="submit" variant="accent" isLoading={saving}>{i18n.t("Kaydet")}</Button></div>
      </ValidatedForm>
    </Modal>
  {confirmDialog}
  </>;
}
