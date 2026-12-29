import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { candidateDesign } from '../../design/mode.js';
import { Ic } from '../../design/icons.jsx';
import i18n from '../../i18n.js';
import { hasUnsavedChanges, unsavedText } from '../forms/unsavedChanges.js';

const widths = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-2xl', '2xl': 'max-w-4xl' };
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
// Üst üste açılan pencerelerde yalnız en üstteki klavyeye yanıt verir.
const openModals = [];

function ModalWindow({ onClose, title, subtitle, children, maxWidth }) {
  const titleId = useId();
  const panel = useRef(null);
  const [asking, setAsking] = useState(false);

  // Kaydedilmemiş bir form varken pencere yanlışlıkla kapanıp yazılanları silmez.
  const requestClose = useCallback(() => {
    if (hasUnsavedChanges(panel.current)) setAsking(true);
    else onClose();
  }, [onClose]);
  const latestClose = useRef(requestClose);
  latestClose.current = requestClose;

  useEffect(() => {
    const entry = {};
    const opener = document.activeElement;
    openModals.push(entry);
    document.body.style.overflow = 'hidden';
    if (!panel.current.contains(document.activeElement)) (panel.current.querySelector('[data-modal-body] input:not([type="hidden"]):not([type="file"]), [data-modal-body] select, [data-modal-body] textarea') ?? panel.current).focus({ preventScroll: true });

    function onKeyDown(event) {
      if (openModals.at(-1) !== entry) return;
      if (event.key === 'Escape') { latestClose.current(); return; }
      if (event.key !== 'Tab') return;
      const items = [...panel.current.querySelectorAll(FOCUSABLE)].filter((item) => item.offsetParent);
      if (items.length === 0) { event.preventDefault(); return; }
      const inside = panel.current.contains(document.activeElement) && document.activeElement !== panel.current;
      const edge = event.shiftKey ? items[0] : items.at(-1);
      if (inside && document.activeElement !== edge) return;
      event.preventDefault();
      (event.shiftKey ? items.at(-1) : items[0]).focus();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      openModals.splice(openModals.indexOf(entry), 1);
      if (openModals.length === 0) document.body.style.overflow = '';
      if (opener?.isConnected) opener.focus?.({ preventScroll: true });
    };
  }, []);

  const discard = asking && <ModalWindow onClose={() => setAsking(false)} title={unsavedText().title} maxWidth="sm">
    <p className="text-base leading-7 text-muted">{unsavedText().message}</p>
    <div className="mt-6 flex flex-wrap justify-end gap-2">
      <button type="button" autoFocus onClick={() => setAsking(false)} className="min-h-11 rounded-md bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-hover">{unsavedText().stay}</button>
      <button type="button" onClick={() => { setAsking(false); onClose(); }} className="min-h-11 rounded-md border border-line-strong px-4 text-sm font-semibold text-danger hover:bg-danger-bg">{unsavedText().leave}</button>
    </div>
  </ModalWindow>;

  if (candidateDesign()) return <div className="mveil" role="dialog" aria-modal="true" aria-labelledby={titleId}>
    <div className="fixed inset-0" onClick={requestClose} aria-hidden="true" />
    <div ref={panel} tabIndex={-1} className={`mbox ${maxWidth === 'sm' ? 'ask' : maxWidth === '2xl' ? 'sheet wide' : 'sheet'}`}>
      <div className="mhead"><div className="stack tight2"><h3 id={titleId} className="brk">{title}</h3>{subtitle && <p className="sub sm">{subtitle}</p>}</div>
        <button type="button" onClick={requestClose} className="ico" aria-label={i18n.t('Kapat')}><Ic n="x" /></button></div>
      <div data-modal-body="" className="mbody">{children}</div>
    </div>
    {discard}
  </div>;

  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-labelledby={titleId}>
    <div className="fixed inset-0" onClick={requestClose} aria-hidden="true" />
    <div ref={panel} tabIndex={-1} className={`relative z-10 w-full ${widths[maxWidth]} overflow-hidden rounded-md border border-line-strong bg-surface focus:outline-none`}>
      <div className="flex items-start justify-between gap-3 border-b border-line p-6">
        <div className="min-w-0"><h3 id={titleId} className="font-display text-xl font-semibold text-ink [overflow-wrap:anywhere]">{title}</h3>{subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}</div>
        <button type="button" onClick={requestClose} className="-m-1.5 flex size-10 shrink-0 items-center justify-center rounded-md text-muted transition-colors hover:bg-wash hover:text-ink" aria-label={i18n.t('Kapat')}><X className="size-5" aria-hidden="true" /></button>
      </div>
      <div data-modal-body="" className="max-h-[75vh] overflow-y-auto p-6">{children}</div>
    </div>
    {discard}
  </div>;
}

export function Modal({ isOpen, maxWidth = 'md', ...props }) {
  return isOpen ? <ModalWindow maxWidth={maxWidth} {...props} /> : null;
}
