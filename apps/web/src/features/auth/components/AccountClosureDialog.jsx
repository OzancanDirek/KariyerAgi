import i18n from '../../../i18n.js';
import { useState } from 'react';
import { request } from '../../../shared/api/request.js';
import { candidateDesign } from '../../../design/mode.js';
import { Modal } from '../../../shared/ui/Modal.jsx';

const PHRASE = 'HESABIMI KAPAT';

export function AccountClosureDialog({ runAuthenticated, onClosed, onClose }) {
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function closeAccount(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await runAuthenticated((token) => request('account', 'closure', {
        method: 'POST', token, body: { confirmation: PHRASE },
      }));
      await onClosed();
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  }

  const px = candidateDesign();
  const ready = confirmation.trim().toLocaleUpperCase('tr-TR') === PHRASE;
  return <Modal isOpen onClose={() => { if (!busy) onClose(); }} title={i18n.t("Hesabımı kapat")} maxWidth="lg">
    <p className={px ? 'sub' : 'text-base leading-7 text-muted'}>{i18n.t("Hesabın hemen kullanıma kapanır. Başvuruların işveren ekranından kaldırılır. Kişisel verilerin ve dosyaların iki ay sonra kalıcı olarak silinir. Şirket sahibiysen önce şirket sahipliğini devretmen gerekir.")}</p>
    <form onSubmit={closeAccount} className={px ? 'stack g18 sec1' : 'mt-6 space-y-4'}>
      <label className={px ? 'f' : 'block text-base font-semibold text-ink'} htmlFor="close-account-confirmation">{i18n.t("Onaylamak için HESABIMI KAPAT yaz")}</label>
      <input id="close-account-confirmation" autoComplete="off" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className={px ? 'w-full' : 'min-h-12 w-full rounded-md border border-line-strong px-4 text-base'} />
      {error && <p role="alert" className={px ? 'err' : 'text-base font-semibold text-danger'}>{error}</p>}
      <div className={px ? 'row wrap' : 'flex flex-wrap justify-end gap-3'}><button type="button" onClick={onClose} disabled={busy} className={px ? 'btn g' : 'min-h-11 rounded-md border border-line-strong px-4 font-semibold text-ink hover:bg-wash'}>{i18n.t("Vazgeç")}</button><button type="submit" disabled={busy || !ready} className={px ? 'btn del' : 'min-h-11 rounded-md bg-danger px-4 font-semibold text-white disabled:opacity-50'}>{busy ? i18n.t("Kapatılıyor...") : i18n.t("Hesabımı kapat")}</button></div>
    </form>
  </Modal>;
}
