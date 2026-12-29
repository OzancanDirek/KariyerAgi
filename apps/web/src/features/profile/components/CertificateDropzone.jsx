import i18n from '../../../i18n.js';
import { useRef, useState } from 'react';
import { Ic } from '../../../design/icons.jsx';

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

  return <div className="sub-card stack">
    <div><h3>{i18n.t('Sertifika belgesi')} <span className="dim">{i18n.t('(isteğe bağlı)')}</span></h3><p className="hint">{i18n.t('Belgeni ekleyerek sertifikanı profilinde tamamlayabilirsin.')}</p></div>
    <input ref={inputRef} type="file" accept={accept} className="sr-only" aria-label={i18n.t("Sertifika belgesi seç")} disabled={disabled} onChange={(event) => { choose(event.target.files?.[0]); event.target.value = ''; }} />
    <div
      onDragEnter={(event) => { event.preventDefault(); dragDepth.current += 1; setDragging(true); }}
      onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = 'copy'; }}
      onDragLeave={(event) => { event.preventDefault(); dragDepth.current -= 1; if (dragDepth.current <= 0) { setDragging(false); dragDepth.current = 0; } }}
      onDrop={drop}
      className={`card drop ${dragging ? 'over' : ''}`}
    >
      <Ic n="cv" s={34} />
      <div><b>{i18n.t('Dosyanı buraya sürükleyip bırak')}</b><p className="sm dim">{i18n.t('PDF, JPG veya PNG · En fazla 10 MB')}</p></div>
      <button type="button" disabled={disabled} onClick={() => inputRef.current?.click()} className="btn g sm">{i18n.t('Dosya seç')}</button>
    </div>
    {selectedName && <div className="row sp"><span className="row"><Ic n="cv" s={26} /><span><b className="brk">{selectedName}</b><span className="sm dim block">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB · ${i18n.language === 'en' ? 'uploads when you save' : 'Kaydet dediğinde yüklenecek'}` : i18n.t('Yüklü belge')}</span></span></span>
      {file ? <button type="button" className="ico sm" onClick={() => onChange(null)} aria-label={i18n.t('Seçilen dosyayı kaldır')}><Ic n="x" s={18} /></button> : <Ic n="ok" s={20} />}</div>}
    {error && <p role="alert" className="err">{error}</p>}
    <p className="hint">{i18n.t('Belgene yalnızca kendi hesabından erişebilirsin.')}</p>
  </div>;
}
