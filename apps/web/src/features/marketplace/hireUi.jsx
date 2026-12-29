import { Ic } from '../../design/icons.jsx';
import i18n from '../../i18n.js';
import { L, isClosed, stageName, stages } from './recruitment.js';

// İşveren ekranlarının ortak parçaları. Aday bir boncuktur: kehribar yanıt bekler, yeşil teklif almıştır.

/** Kişinin baş harfleri; rengi addan gelir, her ekranda aynıdır. */
export function Person({ name, className = '' }) {
  const text = (name || '?').trim() || '?';
  const words = text.split(/\s+/);
  const tone = [...text].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 4;
  return <span aria-hidden="true" className={`av p${tone} ${className}`}>{`${words[0][0]}${words.length > 1 ? words.at(-1)[0] : ''}`.toLocaleUpperCase('tr-TR')}</span>;
}

const stageTones = { gonderildi: 'am', inceleniyor: 'bl', mulakat: 'nv', teklif: 'ok', reddedildi: 'no' };
export const StageTag = ({ status }) => <span className={`tag ${stageTones[status] ?? ''}`}>{stageName(status)}</span>;

/** CV puanı: sayı ve kısa çubuk. 70 ve üstü yeşil; anlamı sayı taşır. */
export function Fit({ score, wide = false }) {
  const value = Math.min(100, Math.max(0, Number(score) || 0));
  return <span className={`fit ${value >= 70 ? 'hi' : ''} ${wide ? 'wide' : ''}`}><span aria-hidden="true" className="bar"><i style={{ '--v': `${value}%` }} /></span><b>%{value}</b></span>;
}

/** Bir ilanın adayları hangi aşamada: oranlı tek çubuk. */
export function StageLine({ counts, label }) {
  const total = stages.reduce((sum, key) => sum + (counts[key] ?? 0), 0);
  return <div role="img" aria-label={label} className="stline">{total > 0 && stages.filter((key) => counts[key]).map((key) => <i key={key} className={`s-${key}`} style={{ flexGrow: counts[key] }} />)}</div>;
}

/** Adayın ekranındaki takip çizgisinin aynısı: iki taraf aynı dört aşamayı görür. */
export function StageTrack({ status }) {
  const current = stages.indexOf(status);
  return <ol className="track" aria-label={i18n.t('Başvuru durumu')}>{stages.map((key, index) => <li key={key} className={index < current ? 'd' : index === current ? 'n' : ''} aria-current={index === current ? 'step' : undefined}><i />{stageName(key)}</li>)}</ol>;
}

/** Koyu alandaki durak çizgisi. Seçilebilen duraklar düğmedir; `count` verilirse boncuğun içinde sayı yazar. */
export function RouteStrip({ stops, label, goal }) {
  return <ol className={`stops ${stops.some((stop) => stop.count !== undefined) ? 'hs' : ''}`} aria-label={label} style={{ '--n': stops.length + (goal ? 1 : 0) }}>
    {stops.map((stop) => {
      const body = <><span className="dot">{stop.count ?? (stop.state === 'done' && <Ic n="ok" />)}</span><span>{stop.label}</span><span className="sm dim">{stop.detail}</span></>;
      return <li key={stop.id} className={stop.state === 'done' ? 'd' : stop.state === 'current' ? 'n' : stop.state === 'bad' ? 'n bad' : stop.state === 'offer' ? 'of' : ''}>{stop.onSelect ? <button type="button" onClick={stop.onSelect}>{body}</button> : <div className="st" aria-current={stop.state === 'current' ? 'step' : undefined}>{body}</div>}</li>;
    })}
    {goal && <li className="end7"><span className="dot" /><span><b className="brk">{goal}</b></span><span className="sm dim">{L('Hedefin', 'Your goal')}</span></li>}
  </ol>;
}

export const Note = ({ tone = '', role = 'status', action, onAction, children }) => <div role={role} className={`msg row sp wrap mb-4 ${tone}`}><span className="grow">{children}</span>{action && <button type="button" onClick={onAction} className="btn g sm">{action}</button>}</div>;
export const RetryNote = ({ children, onRetry, tone = '' }) => <Note role="alert" tone={tone} action={i18n.t('Yeniden dene')} onAction={onRetry}>{children}</Note>;

export const jobStatus = (status) => ({ taslak: L('Taslak', 'Draft'), yayinda: L('Yayında', 'Live'), kapali: L('Kapalı', 'Closed') })[status] ?? status;
export const JobStatusTag = ({ status }) => <span className={`tag ${status === 'yayinda' ? 'ok' : status === 'taslak' ? 'am' : ''}`}>{jobStatus(status)}</span>;
export const openCount = (applications) => applications.filter((item) => !isClosed(item.status)).length;
