import { useEffect, useRef, useState } from 'react';
import i18n from '../../../i18n.js';
import { routeLogoMarkup, startRouteLogo } from './routeLogo.js';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);
const drawing = { __html: routeLogoMarkup() };
const SHOW_AFTER = 250;
const SLOW_AFTER = 12_000;

function RouteLogo({ className }) {
  const svg = useRef(null);
  useEffect(() => startRouteLogo(svg.current), []);
  return <svg ref={svg} viewBox="47.3 76.2 239.3 239.3" aria-hidden="true" className={className} dangerouslySetInnerHTML={drawing} />;
}

/** Düğme içi gibi dar yerler için yalnız logo. */
export function PathoraSpinner({ className = 'size-6' }) {
  return <RouteLogo className={`pathora-spinner shrink-0 ${className}`} />;
}

/**
 * Pathora'nın yükleme göstergesi.
 * fullscreen: lacivert tam ekran (oturum açılırken); section: içerik alanının ortası; inline: satır içi küçük logo ve metin.
 * 250 ms'den kısa işlemlerde hiç görünmez. Süresi belli olmayan işlemlerde (yapay zekâ) `hint` ile bilgi verilir;
 * verilmezse 12 saniye sonra bağlantının yavaş olduğu yazılır.
 */
export function PathoraLoader({ variant = 'section', message, hint, className = '' }) {
  const [visible, setVisible] = useState(false);
  const [slow, setSlow] = useState(false);
  const root = useRef(null);
  useEffect(() => {
    const show = window.setTimeout(() => setVisible(true), SHOW_AFTER);
    const warn = window.setTimeout(() => setSlow(true), SLOW_AFTER);
    return () => { window.clearTimeout(show); window.clearTimeout(warn); };
  }, []);
  useEffect(() => {
    const element = root.current;
    // Tam ekran birden kaybolmaz: son hâli yeni sayfanın üstünde yumuşakça silinir.
    return () => {
      if (variant !== 'fullscreen' || element.dataset.visible !== 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const veil = element.cloneNode(true);
      veil.removeAttribute('role');
      veil.setAttribute('aria-hidden', 'true');
      veil.style.pointerEvents = 'none';
      document.body.append(veil);
      veil.animate([{ opacity: 1 }, { opacity: 0 }], 350).finished.finally(() => veil.remove());
    };
  }, [variant]);
  const text = message ?? L('Yükleniyor…', 'Loading…');
  const note = hint ?? (slow ? L('Beklenenden uzun sürüyor. Bağlantın yavaş olabilir.', 'This is taking longer than expected. Your connection may be slow.') : '');

  return <div ref={root} role="status" data-loader={variant} data-visible={visible} className={`pathora-loader pathora-loader-${variant} ${className}`}>
    {visible && <div className="pathora-loader-body">
      <RouteLogo />
      {variant === 'fullscreen' && <strong>Pathora</strong>}
      <p>{text}{note && <span>{note}</span>}</p>
    </div>}
  </div>;
}
