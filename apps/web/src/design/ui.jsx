import i18n from '../i18n.js';
import { Go, Ic } from './icons.jsx';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);

/** Şirketin baş harfi; rengi addan gelir, her ekranda aynıdır. */
export function CompanyLogo({ name }) {
  const label = (name || '?').trim();
  return <span className={`logo l${name ? [...label].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4 : 4}`} aria-hidden="true">{label.charAt(0).toLocaleUpperCase('tr-TR')}</span>;
}
export const MatchTag = ({ count }) => (count > 0 ? <span className="tag ok"><Ic n="ok" s={14} />{L(`${count} eşleşme`, `${count} matching`)}</span> : null);
export const More = ({ onClick, children }) => <button type="button" className="lk sm" onClick={onClick}>{children} <Go /></button>;
export const Back = ({ onClick, children }) => <button type="button" className="lk sm backlk" onClick={onClick}><Ic n="back" s={20} />{children}</button>;
export const Segments = ({ done, total, tone = '' }) => <div className={`segs ${tone}`} role="img" aria-label={`${done} / ${total}`}>{Array.from({ length: Math.min(total, 20) }, (_, index) => <i key={index} className={index < Math.round(done * Math.min(total, 20) / total) ? 'x' : ''} />)}</div>;
export const Head = ({ title, text, id }) => <div className="ph"><h1 id={id}>{title}</h1>{text && <p className="sub">{text}</p>}</div>;
export const Empty = ({ title, text, children, as: Title = 'h3' }) => <div className="card stack empty"><Title className="h3">{title}</Title>{text && <p className="sub">{text}</p>}{children}</div>;
export const statusTagTone = (status) => (status === 'teklif' || status === 'mulakat' ? 'ok' : status === 'reddedildi' ? 'no' : status === 'geri_cekildi' ? '' : 'am');

/** Rota durakları: tamamlanan, bulunulan ve sıradaki. */
export function Stops({ stops, goal, label }) {
  return <ol className="stops" aria-label={label} style={{ '--n': stops.length + 1 }}>
    {stops.map((stop) => <li key={stop.id} className={stop.state === 'done' ? 'd' : stop.state === 'current' ? 'n' : ''}>
      <button type="button" onClick={stop.onSelect} aria-current={stop.state === 'current' ? 'step' : undefined}><span className="dot">{stop.state === 'done' && <Ic n="ok" />}</span><span>{stop.label}</span><span className="sm dim">{stop.state === 'current' ? <b className="here">{L('Buradasın', 'You are here')}</b> : stop.detail}</span></button>
    </li>)}
    <li className="end7"><span className="dot" /><span><b className="brk">{goal}</b></span><span className="sm dim">{L('Hedefin', 'Your goal')}</span></li>
  </ol>;
}
