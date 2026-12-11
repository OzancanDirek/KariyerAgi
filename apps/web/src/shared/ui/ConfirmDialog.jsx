import { useCallback, useRef, useState } from 'react';
import i18n from '../../i18n.js';
import { Modal } from './Modal.jsx';

// window.confirm yerine uygulama içi onay penceresi.
// Kullanım: const [confirm, confirmDialog] = useConfirm();  if (await confirm('Mesaj')) { ... }  ve JSX'te {confirmDialog}
export function useConfirm() {
  const [state, setState] = useState(null);
  const resolver = useRef(null);

  const settle = useCallback((value) => {
    resolver.current?.(value);
    resolver.current = null;
    setState(null);
  }, []);

  const confirm = useCallback((message, { title, confirmLabel, danger = true } = {}) => new Promise((resolve) => {
    resolver.current?.(false);
    resolver.current = resolve;
    setState({ message, title, confirmLabel, danger });
  }), []);

  const dialog = <Modal isOpen={Boolean(state)} onClose={() => settle(false)} title={state?.title ?? i18n.t('Onay gerekli')} maxWidth="sm">
    <p className="text-sm leading-6 text-muted">{state?.message}</p>
    <div className="mt-6 flex justify-end gap-2">
      <button type="button" autoFocus onClick={() => settle(false)} className="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted hover:bg-wash">{i18n.t('Vazgeç')}</button>
      <button type="button" onClick={() => settle(true)} className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${state?.danger === false ? 'bg-ink hover:bg-ink-hover' : 'bg-danger hover:bg-danger'}`}>{state?.confirmLabel ?? i18n.t('Evet, sil')}</button>
    </div>
  </Modal>;

  return [confirm, dialog];
}
