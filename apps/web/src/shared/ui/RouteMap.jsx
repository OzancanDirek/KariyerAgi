import i18n from '../../i18n.js';
import { Check, Flag } from 'lucide-react';

/* Pathora'nın imza öğesi: kullanıcının hedefe giden rotası.
   Geçilen yol düz çizgi, kalan yol kesik çizgi; safran kare "buradasın" işaretidir.
   Koyu mürekkep zemin üzerinde kullanılır. Geniş ekranda soldan sağa yükselir,
   telefonda yukarıdan aşağı iner. */

const L = (tr, en) => (i18n.language === 'en' ? en : tr);
const ROW = 72;

function horizontalPoints(count) {
  return Array.from({ length: count }, (_, index) => {
    const ratio = count === 1 ? 1 : index / (count - 1);
    const wobble = index === count - 1 ? 0 : index % 2 === 0 ? 6 : -6;
    return { x: 8 + ratio * 83, y: 72 - ratio * 42 + wobble, above: index % 2 === 1 || index === count - 1 };
  });
}

function horizontalPath(points) {
  return points.map((point, index) => {
    if (index === 0) return `M${point.x} ${point.y}`;
    const previous = points[index - 1];
    const middle = (previous.x + point.x) / 2;
    return `C${middle} ${previous.y} ${middle} ${point.y} ${point.x} ${point.y}`;
  }).join(' ');
}

function verticalPoints(count) {
  return Array.from({ length: count }, (_, index) => ({ x: index % 2 === 0 ? 20 : 44, y: ROW / 2 + index * ROW }));
}

function verticalPath(points) {
  return points.map((point, index) => {
    if (index === 0) return `M${point.x} ${point.y}`;
    const previous = points[index - 1];
    const middle = (previous.y + point.y) / 2;
    return `C${previous.x} ${middle} ${point.x} ${middle} ${point.x} ${point.y}`;
  }).join(' ');
}

function Marker({ stop, selected }) {
  if (stop.state === 'goal') return <span className="flex size-9 items-center justify-center rounded-full border-2 border-accent bg-ink text-accent"><Flag size={16} strokeWidth={2.4} /></span>;
  if (stop.state === 'current') return <span className="route-here flex size-7 items-center justify-center bg-accent ring-4 ring-ink" />;
  if (stop.state === 'done') return <span className={`flex size-7 items-center justify-center rounded-full bg-white text-ink ring-4 ${selected ? 'ring-white/40' : 'ring-ink'}`}><Check size={16} strokeWidth={3} /></span>;
  return <span className={`size-6 rounded-full border-2 border-white/60 bg-ink ring-4 ${selected ? 'ring-white/40' : 'ring-ink'}`} />;
}

function StopText({ stop, selected }) {
  return <>
    {stop.state === 'current' && <span className="block text-sm font-semibold text-accent">{L('Buradasın', 'You are here')}</span>}
    <span className={`block text-base font-semibold leading-snug text-white [overflow-wrap:anywhere] ${selected ? 'underline decoration-2 underline-offset-4' : ''}`}>{stop.label}</span>
    {stop.detail && <span className="block text-sm text-white/75">{stop.detail}</span>}
  </>;
}

function stateText(state) {
  return state === 'done' ? L('tamamlandı', 'completed') : state === 'current' ? L('şu anki durak', 'current stop') : state === 'goal' ? L('hedef', 'goal') : L('sırada', 'upcoming');
}

function Stop({ stop, selected, className, style, children }) {
  const shared = { className, style };
  return stop.onSelect
    ? <button type="button" onClick={stop.onSelect} aria-pressed={selected} {...shared}>{children}<span className="sr-only">, {stateText(stop.state)}</span></button>
    : <div {...shared}>{children}<span className="sr-only">, {stateText(stop.state)}</span></div>;
}

export function RouteMap({ stops, goal, selectedId, label, compactOnPhone = false }) {
  const all = [...stops, { id: 'route-goal', label: goal, detail: L('Hedefin', 'Your goal'), state: 'goal' }];
  // Yürünen yol son bitmiş ya da şu anki durakta durur; hedefe varıldığını biz iddia etmeyiz.
  const current = stops.findIndex((stop) => stop.state === 'current');
  const here = current >= 0 ? current : Math.max(0, stops.length - 1);

  const wide = horizontalPoints(all.length);
  const phone = compactOnPhone && all.length > 4
    ? all.filter((stop, index) => stop.state === 'goal' || (index >= here - 1 && index <= here + 1))
    : all;
  const phoneHere = Math.max(0, phone.findIndex((stop) => stop.id === all[here].id));
  const tall = verticalPoints(phone.length);

  return <div role="group" aria-label={label}>
    <div className="relative hidden h-[300px] md:block">
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
        <path d={horizontalPath(wide)} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        {here > 0 && <path key={here} className="route-walked" d={horizontalPath(wide.slice(0, here + 1))} fill="none" stroke="#F9FAF8" strokeWidth="3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />}
      </svg>
      {all.map((stop, index) => {
        const point = wide[index];
        const selected = selectedId != null && stop.id === selectedId;
        return <Stop key={stop.id} stop={stop} selected={selected} className={`absolute flex w-[8.5rem] -translate-x-1/2 items-center text-center ${point.above ? 'flex-col-reverse' : 'flex-col'} ${stop.onSelect ? 'rounded-md focus-visible:outline-white' : ''}`} style={{ left: `${point.x}%`, ...(point.above ? { bottom: `calc(${100 - point.y}% - 18px)` } : { top: `calc(${point.y}% - 18px)` }) }}>
          <span className="flex size-9 shrink-0 items-center justify-center" aria-hidden="true"><Marker stop={stop} selected={selected} /></span>
          <span className={point.above ? 'mb-1.5' : 'mt-1.5'}><StopText stop={stop} selected={selected} /></span>
        </Stop>;
      })}
    </div>

    <div className="relative md:hidden" style={{ height: phone.length * ROW }}>
      <svg aria-hidden="true" width="64" height={phone.length * ROW} className="absolute left-0 top-0">
        <path d={verticalPath(tall)} fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="2" strokeDasharray="2 8" strokeLinecap="round" />
        {phoneHere > 0 && <path d={verticalPath(tall.slice(0, phoneHere + 1))} fill="none" stroke="#F9FAF8" strokeWidth="3" strokeLinecap="round" />}
      </svg>
      {phone.map((stop, index) => {
        const selected = selectedId != null && stop.id === selectedId;
        return <Stop key={stop.id} stop={stop} selected={selected} className="absolute left-0 flex w-full items-center text-left focus-visible:outline-white" style={{ top: index * ROW, height: ROW }}>
          <span className="absolute flex size-9 items-center justify-center" style={{ left: tall[index].x - 18 }} aria-hidden="true"><Marker stop={stop} selected={selected} /></span>
          <span className="ml-[76px] min-w-0"><StopText stop={stop} selected={selected} /></span>
        </Stop>;
      })}
    </div>
  </div>;
}

/* Rotanın durduğu koyu, kareli harita zemini */
export function MapPanel({ className = '', children, ...props }) {
  return <section className={`route-panel relative overflow-hidden rounded-xl bg-ink text-white ${className}`} {...props}>{children}</section>;
}
