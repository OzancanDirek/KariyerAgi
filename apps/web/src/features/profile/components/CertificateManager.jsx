import i18n from '../../../i18n.js';
import { useState } from 'react';
import { Download, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { Modal } from '../../../shared/ui/Modal.jsx';
import { Button } from '../../../shared/ui/Button.jsx';
import { fieldClass } from './profileFormStyles.js';
import { CertificateDropzone } from './CertificateDropzone.jsx';
import { CertificateThumbnail } from './CertificateThumbnail.jsx';
import { certificateApi } from '../api/certificateApi.js';
import { useCandidateRecords } from '../hooks/useCandidateRecords.js';
import { sortRecentFirst, visibleProfileRecords } from './profileRecordPreview.js';
import { useConfirm } from '../../../shared/ui/ConfirmDialog.jsx';

const empty = { name: '', issuer: '', issueDate: '', expiryDate: '', credentialId: '', verificationUrl: '', file: null };

function toPayload(form) {
  if (form.file && (form.file.size > 10 * 1024 * 1024 || !/\.(pdf|jpe?g|png)$/i.test(form.file.name))) {
    throw new Error('PDF, JPG veya PNG biçiminde en fazla 10 MB dosya seçin.');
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

function showDate(value) {
  if (!value) {
    return null;
  }
  return new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
}

export function CertificateManager({ runAuthenticated, previewLimit, onShowAll, heading }) {
  const [confirm, confirmDialog] = useConfirm();
  const afterSave = async (record, form) => {
    if (!form.file) {
      return record;
    }
    return runAuthenticated((token) => certificateApi.uploadDocument(token, record.id, form.file));
  };
  const { items, loading, error, editing, form, setForm, saving, deleting, open, close, save, remove } =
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

  return <>
    <div className={heading ? 'flex items-center justify-between gap-4 border-t-2 border-ink pt-4' : 'flex justify-end'}>{heading && <h2 className="font-display text-xl font-semibold text-ink">{heading}</h2>}<button type="button" onClick={() => open()} className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-md border border-line-strong px-3 text-sm font-semibold text-ink hover:bg-wash"><Plus size={16} />{i18n.t("Sertifika Ekle")}</button></div>
    {loading && <p role="status" className="text-sm text-muted">{i18n.t("Sertifikalar yükleniyor...")}</p>}
    {error && !editing && <p role="alert" className="mb-3 text-sm text-danger">{error}</p>}
    {documentError && <p role="alert" className="mb-3 text-sm text-danger">{documentError}</p>}
    {!loading && !error && items.length === 0 && <p className="border-b border-line py-8 text-base text-muted">{i18n.t("Henüz sertifika eklenmedi.")}</p>}
    <div className="mt-2">{visibleProfileRecords(sortRecentFirst(items, 'issueDate'), previewLimit).map((item) => <article key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-x-5 gap-y-2 border-b border-line py-6">
      <CertificateThumbnail certificate={item} runAuthenticated={runAuthenticated} />
      <div className="min-w-0"><h3 className="font-display text-xl font-semibold text-ink [overflow-wrap:anywhere]">{item.name}</h3><p className="mt-1 text-base text-link">{item.issuer}</p>
        {(item.issueDate || item.expiryDate || item.credentialId) && <p className="mt-2 text-sm leading-6 text-muted">{[item.issueDate && `Veriliş: ${showDate(item.issueDate)}`, item.expiryDate && `Geçerlilik: ${showDate(item.expiryDate)}`, item.credentialId && `No: ${item.credentialId}`].filter(Boolean).join(' · ')}</p>}
        {(item.verificationUrl || item.hasDocument) && <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
          {item.verificationUrl && <a href={item.verificationUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 border-b-2 border-ink text-sm font-semibold text-ink hover:border-accent"><ExternalLink size={14} />{i18n.t("Doğrula")}</a>}
          {item.hasDocument && <button type="button" disabled={downloading === item.id} onClick={() => download(item)} title={item.documentFileName || 'Belgeyi indir'} className="inline-flex max-w-full items-center gap-1.5 border-b-2 border-ink text-sm font-semibold text-ink hover:border-accent disabled:opacity-50"><Download size={14} /><span className="max-w-40 truncate">{i18n.t("Belgeyi indir")}</span></button>}
        </div>}</div>
      <div className="flex shrink-0 gap-1"><button type="button" onClick={() => open(item)} aria-label={i18n.t("Sertifikayı düzenle")} title={i18n.t("Düzenle")} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-wash hover:text-ink"><Pencil size={16} /></button><button type="button" disabled={deleting === item.id} onClick={async () => { if (await confirm(i18n.t("Bu sertifikayı ve yüklenen belgesini silmek istiyor musun?"))) { remove(item.id); } }} aria-label={i18n.t("Sertifikayı sil")} title={i18n.t("Sertifikayı sil")} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-danger-bg hover:text-danger"><Trash2 size={16} /></button></div>
    </article>)}</div>
    {onShowAll && items.length > 0 && <div className="mt-5"><button type="button" onClick={onShowAll} className="border-b-2 border-ink text-sm font-semibold text-ink hover:border-accent">{i18n.t("Tümünü gör (")}{items.length})</button></div>}
    <Modal isOpen={Boolean(editing)} onClose={close} title={editing === 'new' ? i18n.t('Sertifika ekle') : i18n.t("Sertifikayı düzenle")} subtitle={i18n.t("Sertifika bilgilerini ve varsa belgeni profilinde paylaş.")} maxWidth="xl">
      <form onSubmit={save} className="space-y-5">
        {error && <p role="alert" className="rounded-lg bg-danger-bg px-3 py-2 text-sm text-danger">{error}</p>}
        <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium">{i18n.t("Sertifika adı *")}<input className={fieldClass} required maxLength={200} value={form.name || ''} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder={i18n.t("Örn. AWS Cloud Practitioner")} /></label><label className="block text-sm font-medium">{i18n.t("Veren kurum *")}<input className={fieldClass} required maxLength={200} value={form.issuer || ''} onChange={(event) => setForm({ ...form, issuer: event.target.value })} placeholder={i18n.t("Örn. Amazon Web Services")} /></label></div>
        <div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">{i18n.t("Veriliş tarihi")}<input type="date" className={fieldClass} value={form.issueDate || ''} onChange={(event) => setForm({ ...form, issueDate: event.target.value })} /></label><label className="text-sm font-medium">{i18n.t("Geçerlilik bitiş tarihi")}<input type="date" className={fieldClass} min={form.issueDate || undefined} value={form.expiryDate || ''} onChange={(event) => setForm({ ...form, expiryDate: event.target.value })} /></label></div>
        <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium">{i18n.t("Sertifika numarası")}<input className={fieldClass} maxLength={100} value={form.credentialId || ''} onChange={(event) => setForm({ ...form, credentialId: event.target.value })} /></label><label className="block text-sm font-medium">{i18n.t("Doğrulama bağlantısı")}<input type="url" className={fieldClass} maxLength={300} value={form.verificationUrl || ''} onChange={(event) => setForm({ ...form, verificationUrl: event.target.value })} placeholder="https://..." /></label></div>
        <CertificateDropzone file={form.file} existingFileName={form.documentFileName} disabled={saving} onChange={(file) => setForm((current) => ({ ...current, file }))} />
        <div className="flex justify-end border-t border-line pt-4"><Button type="submit" isLoading={saving}>{i18n.t("Kaydet")}</Button></div>
      </form>
    </Modal>
  {confirmDialog}
  </>;
}
