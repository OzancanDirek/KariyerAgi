import { useEffect, useRef } from 'react';

let stage = null;
// 3D kodu ayrı dosyadadır ve yalnız sahnesi olan sayfada, sayfa çizildikten sonra iner. WebGL yoksa resim kalır.
const without3D = () => { document.documentElement.classList.add('no3d'); return null; };
function has3D() {
  try { const gl = document.createElement('canvas').getContext('webgl2'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return Boolean(gl); } catch { return false; }
}
const loadStage = () => (stage ??= !has3D() ? Promise.resolve(without3D()) : import('./scenes.js').then((module) => module.Stage).catch(without3D));

/**
 * Tasarım paketindeki 3D sahne: hero, stairs, road, match, cv, compass, skills;
 * şirket tarafında hire, tower, office, team; yönetici tarafında city, shelf, chain.
 * Önce hazır resim görünür, sonra canlı sahne yerine geçer. `state` sahneye gerçek veriyi verir; sahne veri üretmez.
 * İçine konan `data-pin` öğelerini sahne kendi noktalarına yerleştirir.
 */
export function Scene({ name, tone = 'light', n, state, label, className = '', eager = false, onPick, children }) {
  const box = useRef(null);
  const key = JSON.stringify(state ?? null);

  useEffect(() => {
    let active = true;
    const start = () => loadStage().then((ready) => {
      if (!active || !ready) return;
      if (key !== 'null') ready.set(name, JSON.parse(key));
      try { ready.mount(box.current.parentElement); } catch { without3D(); }
    });
    const idle = window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 1200 }) : window.setTimeout(start, 200);
    return () => { active = false; (window.cancelIdleCallback ?? window.clearTimeout)(idle); };
  }, [name, key]);

  useEffect(() => {
    const element = box.current;
    if (!onPick) return undefined;
    const pick = (event) => onPick(event.detail);
    element.addEventListener('pick', pick);
    return () => element.removeEventListener('pick', pick);
  }, [onPick]);

  const file = name === 'stairs' && n > 6 ? 'stairs-10' : name;
  const portrait = name === 'hero' || name === 'road';
  return <div ref={box} className={`scene ${className}`} data-scene={name} data-tone={tone} data-n={n || undefined}>
    {label && <span className="sr">{label}</span>}
    <picture>{portrait && <source media={name === 'hero' ? '(min-width: 901px) and (max-aspect-ratio: 5/4)' : '(max-width: 640px)'} srcSet={`/illustrations/${file}-portrait-${tone}.webp`} />}<img className="po" src={`/illustrations/${file}-${tone}.webp`} alt="" loading={eager ? 'eager' : 'lazy'} /></picture>
    {children}
  </div>;
}
