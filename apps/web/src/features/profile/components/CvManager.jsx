import i18n from '../../../i18n.js';
import { useEffect, useRef, useState } from 'react';
import { Download, FileText, Plus, Star, Trash2, UploadCloud } from 'lucide-react';
import { cvApi } from '../api/cvApi.js';
import { useConfirm } from '../../../shared/ui/ConfirmDialog.jsx';

const maxBytes = 10 * 1024 * 1024;

function formatSize(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export function CvManager({ runAuthenticated, previewLimit, onShowAll, heading }) {
  const [confirm, confirmDialog] = useConfirm();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    let active = true;
    runAuthenticated(cvApi.list)
      .then((files) => {
        if (active) {
          setItems(files);
        }
      })
      .catch((failure) => { if (active) { setError(failure.message); } })
      .finally(() => { if (active) { setLoading(false); } });
    return () => { active = false; };
  }, []);

  function choose(selected) {
    if (!selected) {
      return;
    }
    if (!/\.pdf$/i.test(selected.name) || selected.size === 0 || selected.size > maxBytes) {
      setError(i18n.language === 'en' ? 'Choose a PDF file up to 10 MB.' : 'En fazla 10 MB boyutunda bir PDF seç.');
      return;
    }
    setError('');
    setFile(selected);
  }

  async function upload() {
    if (!file) {
      inputRef.current?.click();
      return;
    }
    setBusy(true);
    setError('');
    try {
      const created = await runAuthenticated((token) => cvApi.upload(token, file));
      setItems((current) => [created, ...current.map((item) => ({ ...item, isPrimary: created.isPrimary ? false : item.isPrimary }))]);
      setFile(null);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function download(item) {
    setBusy(true);
    setError('');
    try {
      const blob = await runAuthenticated((token) => cvApi.download(token, item.id));
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = item.fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function setPrimary(item) {
    setBusy(true);
    setError('');
    try {
      setItems(await runAuthenticated((token) => cvApi.setPrimary(token, item.id)));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(item) {
    if (!(await confirm(i18n.t("Bu CV dosyasını silmek istiyor musun?")))) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      await runAuthenticated((token) => cvApi.remove(token, item.id));
      setItems(await runAuthenticated(cvApi.list));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return <>
    {heading && <h2 className="border-t-2 border-ink pt-4 font-display text-xl font-semibold text-ink">{heading}</h2>}
    {loading && <p className="text-sm text-muted">{i18n.t("CV dosyaları yükleniyor...")}</p>}
    <input ref={inputRef} type="file" accept=".pdf,application/pdf" className="sr-only" onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ''; }} />
    <div onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files?.[0]); }} className={`mt-4 rounded-md border border-dashed p-5 text-center ${dragging ? 'border-ink bg-wash' : 'border-line-strong bg-surface'}`}>
      <UploadCloud className="mx-auto text-link" size={23} aria-hidden="true" />
      <p className="mt-2 text-xs text-muted">{i18n.t("CV dosyanı buraya bırak veya bilgisayarından seç.")}</p>
      <p className="mt-1 text-[13px] text-soft">{i18n.t("Yalnızca PDF · En fazla 10 MB")}</p>
      <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="mt-3 min-h-10 rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-wash disabled:opacity-50">{i18n.t("Dosya seç")}</button>
      {file && <p className="mt-2 break-all text-xs font-semibold text-ink">{i18n.t("Seçilen:")} {file.name} · {formatSize(file.size)}</p>}
      {file && <button type="button" onClick={upload} disabled={busy} className="ml-2 mt-3 inline-flex min-h-10 items-center gap-1 rounded-md bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-hover disabled:opacity-50"><Plus size={13} />{i18n.t("CV’yi yükle")}</button>}
    </div>
    {error && <p role="alert" className="mt-3 rounded-md border border-danger/40 bg-danger-bg p-3 text-base text-danger">{error}</p>}
    {!loading && items.length === 0 && <p className="mt-4 text-base text-muted">{i18n.t("Henüz CV yüklenmedi.")}</p>}
    <div className="mt-2">{(previewLimit == null ? items : items.slice(0, previewLimit)).map((item) => <div key={item.id} className="flex items-center gap-3 border-b border-line py-4">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center text-link"><FileText size={18} /></div>
      <div className="min-w-0 flex-1"><p className="truncate text-base font-semibold text-ink" title={item.fileName}>{item.fileName}</p><p className="mt-0.5 text-sm text-muted">{formatSize(item.sizeBytes)}{item.isPrimary ? ` · ${i18n.t('Birincil CV')}` : ''}</p></div>
      {!item.isPrimary && <button type="button" disabled={busy} onClick={() => setPrimary(item)} title={i18n.t("Birincil CV yap")} aria-label={i18n.t("Birincil CV yap")} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-wash hover:text-ink"><Star size={15} /></button>}
      <button type="button" disabled={busy} onClick={() => download(item)} title={i18n.t("CV'yi indir")} aria-label={i18n.t("CV'yi indir")} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-wash hover:text-ink"><Download size={15} /></button>
      <button type="button" disabled={busy} onClick={() => remove(item)} title={i18n.t("CV'yi sil")} aria-label={i18n.t("CV'yi sil")} className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted hover:bg-danger-bg hover:text-danger"><Trash2 size={15} /></button>
    </div>)}</div>
    {onShowAll && !loading && <div className="mt-5"><button type="button" onClick={onShowAll} className="border-b-2 border-ink text-sm font-semibold text-ink hover:border-accent">{i18n.t("Tümünü gör (")}{items.length})</button></div>}
    {confirmDialog}
  </>;
}
