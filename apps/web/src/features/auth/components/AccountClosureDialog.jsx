import i18n from '../../../i18n.js';
import { useState } from 'react';
import { request } from '../../../shared/api/request.js';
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

  const ready = confirmation.trim().toLocaleUpperCase('tr-TR') === PHRASE;
  return <Modal isOpen onClose={() => { if (!busy) onClose(); }} title={i18n.t("Hesabımı kapat")} maxWidth="lg">
    <p className="sub">{i18n.t("Hesabın hemen kullanıma kapanır. Başvuruların işveren ekranından kaldırılır. Kişisel verilerin ve dosyaların iki ay sonra kalıcı olarak silinir. Şirket sahibiysen önce şirket sahipliğini devretmen gerekir.")}</p>
    <form onSubmit={closeAccount} className="stack g18 sec1">
      <label className="f" htmlFor="close-account-confirmation">{i18n.t("Onaylamak için HESABIMI KAPAT yaz")}</label>
      <input id="close-account-confirmation" autoComplete="off" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="w-full" />
      {error && <p role="alert" className="err">{error}</p>}
      <div className="row wrap"><button type="button" onClick={onClose} disabled={busy} className="btn g">{i18n.t("Vazgeç")}</button><button type="submit" disabled={busy || !ready} className="btn del">{busy ? i18n.t("Kapatılıyor...") : i18n.t("Hesabımı kapat")}</button></div>
    </form>
  </Modal>;
}
