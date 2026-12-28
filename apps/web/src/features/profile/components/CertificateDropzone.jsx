import i18n from '../../../i18n.js';
import { useRef, useState } from 'react';
import { CheckCircle2, FileImage, FileText, FileUp, X } from 'lucide-react';

const accept = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png';
const maxBytes = 10 * 1024 * 1024;

export function CertificateDropzone({ file, existingFileName, onChange, disabled }) {
  const inputRef = useRef(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  function choose(selected) {
    if (!selected || disabled) {
      return;
    }
    if (!/\.(pdf|jpe?g|png)$/i.test(selected.name) || selected.size > maxBytes || selected.size === 0) {
      setError(i18n.language === 'en' ? 'Choose a PDF, JPG or PNG file up to 10 MB.' : 'PDF, JPG veya PNG biçiminde, en fazla 10 MB boyutunda bir dosya seç.');
      return;
    }
    setError('');
    onChange(selected);
  }

  function drop(event) {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    choose(event.dataTransfer.files?.[0]);
  }

  const selectedName = file?.name || existingFileName;
  const isImage = /\.(jpe?g|png)$/i.test(selectedName || '');

  return <div className="space-y-3">
    <div>
      <p className="text-sm font-semibold text-ink">{i18n.t("Sertifika belgesi")} <span className="font-normal text-soft">{i18n.t("(isteğe bağlı)")}</span></p>
      <p className="mt-1 text-xs text-muted">{i18n.t("Belgeni ekleyerek sertifikanı profilinde tamamlayabilirsin.")}</p>
    </div>
    <input ref={inputRef} type="file" accept={accept} className="sr-only" aria-label={i18n.t("Sertifika belgesi seç")} disabled={disabled} onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ''; }} />
    <div
      onDragEnter={(event) => { event.preventDefault(); dragDepth.current += 1; setDragging(true); }}
      onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }}
      onDragLeave={(event) => { event.preventDefault(); dragDepth.current -= 1; if (dragDepth.current <= 0) { setDragging(false); dragDepth.current = 0; } }}
      onDrop={drop}
      className={`rounded-2xl border-2 border-dashed px-5 py-7 text-center transition ${dragging ? 'border-line-strong bg-wash' : 'border-line bg-surface hover:border-line-strong'}`}
    >
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-link "><FileUp size={23} /></div>
      <p className="mt-3 text-sm font-semibold text-ink">{i18n.t("Dosyanı buraya sürükleyip bırak")}</p>
      <p className="mt-1 text-xs text-soft">{i18n.t("veya bilgisayarından seç")}</p>
      <button type="button" disabled={disabled} onClick={() => inputRef.current?.click()} className="mt-4 rounded-xl border border-line-strong bg-surface px-4 py-2 text-sm font-semibold text-ink transition hover:border-line-strong hover:bg-wash disabled:opacity-50">{i18n.t("Dosya seç")}</button>
      <p className="mt-3 text-xs text-soft">{i18n.t("PDF, JPG veya PNG · En fazla 10 MB")}</p>
    </div>
    {selectedName && <div className="flex items-center gap-3 rounded-xl border border-line bg-wash px-4 py-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-surface text-link">{isImage ? <FileImage size={20} /> : <FileText size={20} />}</div>
      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink" title={selectedName}>{selectedName}</p><p className="text-xs text-link">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · ${i18n.language === 'en' ? 'uploads when you save' : 'Kaydet dediğinde yüklenecek'}` : i18n.t("Yüklü belge")}</p></div>
      {file ? <button type="button" onClick={() => onChange(null)} aria-label={i18n.t("Seçilen dosyayı kaldır")} className="rounded-lg p-1.5 text-muted hover:bg-surface"><X size={18} /></button> : <CheckCircle2 size={19} className="shrink-0 text-ok" />}
    </div>}
    {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
    <p className="text-xs text-soft">{i18n.t("Belgene yalnızca kendi hesabından erişebilirsin.")}</p>
  </div>;
}
