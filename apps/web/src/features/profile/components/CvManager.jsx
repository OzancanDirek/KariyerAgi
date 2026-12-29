import { PathoraLoader } from '../../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../../i18n.js';
import { useEffect, useRef, useState } from 'react';
import { Ic } from '../../../design/icons.jsx';
import { More } from '../../../design/ui.jsx';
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

  return <div className={heading ? undefined : 'cvfiles'}>
    {heading && <h2>{heading}</h2>}
    {loading && <PathoraLoader variant="inline" message={i18n.t('CV dosyaların yükleniyor…')} />}
    <input ref={inputRef} type="file" accept=".pdf,application/pdf" className="sr-only" onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ''; }} />
    <div onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files?.[0]); }} className={`card drop sec1 ${dragging ? 'over' : ''}`}>
      <Ic n="cv" s={44} />
      <div><h3>{i18n.t('CV dosyanı buraya bırak veya bilgisayarından seç.')}</h3><p className="sm dim">{i18n.t('Yalnızca PDF · En fazla 10 MB')}</p></div>
      {file && <p className="sm brk"><b>{i18n.t('Seçilen:')} {file.name} · {formatSize(file.size)}</b></p>}
      <div className="row wrap"><button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className={`btn sm ${file ? 'g' : 'p'}`}>{i18n.t('Dosya seç')}</button>{file && <button type="button" onClick={upload} disabled={busy} className="btn a sm">{i18n.t('CV’yi yükle')}</button>}</div>
    </div>
    {error && <p role="alert" className="msg bad sec1">{error}</p>}
    {!loading && items.length === 0 && <p className="sub sec1">{i18n.t('Henüz CV yüklenmedi.')}</p>}
    {items.length > 0 && <ul className="card list files sec1">{(previewLimit == null ? items : items.slice(0, previewLimit)).map((item) => <li key={item.id} className="row sp">
      <span className="row"><Ic n="cv" s={26} /><span><b className="brk">{item.fileName}</b><span className="sm dim">{formatSize(item.sizeBytes)}{item.isPrimary ? ` · ${i18n.t('Birincil CV')}` : ''}</span></span></span>
      <span className="row tight">
        {item.isPrimary ? <span className="ico sm star on3" title={i18n.t('Birincil CV')}><Ic n="star" s={20} /></span> : <button type="button" className="ico sm star" disabled={busy} onClick={() => setPrimary(item)} title={i18n.t('Birincil CV yap')} aria-label={i18n.t('Birincil CV yap')}><Ic n="star" s={20} /></button>}
        <button type="button" className="ico sm" disabled={busy} onClick={() => download(item)} title={i18n.t("CV'yi indir")} aria-label={i18n.t("CV'yi indir")}><Ic n="load" s={20} /></button>
        <button type="button" className="ico sm" disabled={busy} onClick={() => remove(item)} title={i18n.t("CV'yi sil")} aria-label={i18n.t("CV'yi sil")}><Ic n="bin" s={20} /></button>
      </span></li>)}</ul>}
    {onShowAll && !loading && items.length > 0 && <div className="sec1"><More onClick={onShowAll}>{i18n.t('Tümünü gör (')}{items.length})</More></div>}
    {confirmDialog}
  </div>;
}
