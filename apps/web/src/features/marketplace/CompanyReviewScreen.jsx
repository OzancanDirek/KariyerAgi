import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { useEffect, useState } from 'react';
import { Check, CircleAlert, ExternalLink, Search } from 'lucide-react';
import { useConfirm } from '../../shared/ui/ConfirmDialog.jsx';
import { companyApi } from './companyApi.js';
import { CompanyMark, alertBox, btnOutline, btnPrimary, noticeBox } from './employerUi.jsx';
import { L, daysSince } from './recruitment.js';

function waitText(company) {
  const days = daysSince(company.updatedAt ?? company.createdAt);
  return days === 0 ? L('Bugün geldi', 'Arrived today') : L(`${days} gündür bekliyor`, `Waiting ${days} day${days > 1 ? 's' : ''}`);
}

export function CompanyReviewScreen({ runAuthenticated }) {
  const [companies, setCompanies] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [confirm, confirmDialog] = useConfirm();

  useEffect(() => {
    let active = true;
    setLoading(true);
    runAuthenticated((token) => companyApi.pending(token))
      .then((items) => { if (active) { setCompanies([...items].sort((left, right) => new Date(left.updatedAt ?? left.createdAt) - new Date(right.updatedAt ?? right.createdAt))); setFailed(false); setError(''); } })
      .catch((cause) => { if (active) { setFailed(true); setError(cause.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [runAuthenticated, reloadKey]);

  const company = companies.find((item) => item.id === activeId) ?? companies[0];

  async function review(approved) {
    const options = approved
      ? { title: L(`${company.name} onaylansın mı?`, `Approve ${company.name}?`), confirmLabel: i18n.t('Onayla'), danger: false }
      : { title: L(`${company.name} reddedilsin mi?`, `Reject ${company.name}?`), confirmLabel: i18n.t('Reddet') };
    if (!(await confirm(approved ? L('Şirket hemen ilan yayınlayabilecek.', 'The company can publish jobs right away.') : L('Şirket ilan yayınlayamaz. Bilgilerini düzeltip yeniden gönderebilir.', 'The company cannot publish jobs. It can fix its details and apply again.'), options))) return;
    setError('');
    setMessage('');
    setWorking(true);
    try {
      await runAuthenticated((token) => companyApi.review(token, company.id, approved));
      setCompanies((items) => items.filter((item) => item.id !== company.id));
      setActiveId(null);
      setMessage(approved ? L(`${company.name} onaylandı.`, `${company.name} was approved.`) : L(`${company.name} reddedildi.`, `${company.name} was rejected.`));
    } catch (cause) {
      setError(cause.message);
    } finally {
      setWorking(false);
    }
  }

  const website = /^https?:\/\//i.test(company?.website ?? '') ? company.website : null;
  const facts = company ? [[i18n.t('Sektör'), company.sector], [i18n.t('Konum'), company.location], [L('Web sitesi', 'Website'), website && website.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')], [i18n.t('Açıklama'), company.description]] : [];
  return <main className="mx-auto max-w-6xl px-5 py-7 sm:px-8">
    <h1 className="sr-only">{i18n.t('Şirket incelemeleri')}</h1>
    {error && <div role="alert" className={`${alertBox} mb-5 flex flex-wrap items-center justify-between gap-3`}><span>{error}</span>{failed && <button type="button" onClick={() => setReloadKey((key) => key + 1)} className={btnOutline}>{i18n.t('Yeniden dene')}</button>}</div>}
    {message && <p role="status" className={`${noticeBox} mb-5`}>{message}</p>}
    {loading ? <PathoraLoader />
      : !company ? !failed && <div className="rounded-md border border-line-strong bg-surface p-8 sm:p-10"><p className="font-display text-2xl font-semibold text-ink">{L('Bekleyen şirket yok', 'No companies are waiting')}</p><p className="mt-2 text-base text-muted">{L('Yeni bir şirket kaydolunca burada göreceksin.', 'New companies will show up here.')}</p></div>
        : <div className={`grid grid-cols-[minmax(0,1fr)] items-start gap-5 ${companies.length > 1 ? 'lg:grid-cols-[300px_minmax(0,1fr)]' : ''}`}>
          {companies.length > 1 && <nav className="min-w-0" aria-label={L('Bekleyen şirketler', 'Waiting companies')}><ul className="flex gap-2 overflow-x-auto lg:block lg:space-y-2">{companies.map((item) => {
            const on = item.id === company.id;
            return <li key={item.id} className="shrink-0 max-lg:w-64"><button type="button" aria-current={on ? 'true' : undefined} onClick={() => { setActiveId(item.id); setMessage(''); setError(''); }} className={`flex w-full items-center gap-3 rounded-md border bg-surface p-3 text-left ${on ? 'border-ink ring-1 ring-ink' : 'border-line-strong hover:bg-wash'}`}><CompanyMark name={item.name} /><span className="min-w-0"><span className="block truncate text-base font-semibold text-ink">{item.name}</span><span className={`block text-sm ${daysSince(item.updatedAt ?? item.createdAt) >= 3 ? 'font-semibold text-danger' : 'text-muted'}`}>{waitText(item)}</span></span></button></li>;
          })}</ul></nav>}
          <section key={company.id} aria-labelledby="company-name" className="min-w-0 rounded-md border border-line-strong bg-surface">
            <div className="flex flex-wrap items-center gap-4 p-5 sm:p-7"><CompanyMark name={company.name} large /><div className="min-w-0 flex-1"><h2 id="company-name" className="font-display text-3xl font-semibold leading-tight text-ink [overflow-wrap:anywhere]">{company.name}</h2><p className="mt-1 text-base text-muted">{waitText(company)}</p></div></div>
            <dl className="divide-y divide-line border-y border-line px-5 sm:px-7">{facts.map(([text, value]) => <div key={text} className="grid grid-cols-[24px_minmax(0,1fr)] gap-x-3 py-4 sm:grid-cols-[24px_130px_minmax(0,1fr)]">{value ? <Check size={20} className="mt-0.5 text-ok" aria-hidden="true" /> : <CircleAlert size={20} className="mt-0.5 text-accent-ink" aria-hidden="true" />}<dt className="text-base text-muted">{text}</dt><dd className={`whitespace-pre-wrap text-base leading-7 [overflow-wrap:anywhere] max-sm:col-start-2 ${value ? 'text-ink' : 'font-semibold text-accent-ink'}`}>{value || L('Yazılmamış', 'Not provided')}</dd></div>)}</dl>
            <div className="flex flex-wrap gap-2 px-5 pt-5 sm:px-7">{website && <a href={website} target="_blank" rel="noopener noreferrer" className={btnOutline}><ExternalLink size={17} aria-hidden="true" />{L('Web sitesine bak', 'Open website')}</a>}<a href={`https://www.google.com/search?q=${encodeURIComponent([company.name, company.location].filter(Boolean).join(' '))}`} target="_blank" rel="noopener noreferrer" className={btnOutline}><Search size={17} aria-hidden="true" />{L('Google’da ara', 'Search on Google')}</a></div>
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-line p-5 sm:p-7"><p className="w-full text-lg font-semibold text-ink sm:w-auto sm:flex-1">{L('Bu şirket gerçek mi?', 'Is this company real?')}</p><button type="button" disabled={working} onClick={() => review(true)} className={`${btnPrimary} min-h-12 max-sm:flex-1`}>{i18n.t('Onayla')}</button><button type="button" disabled={working} onClick={() => review(false)} className={`${btnOutline} min-h-12 text-danger max-sm:flex-1`}>{i18n.t('Reddet')}</button></div>
          </section>
        </div>}
    {confirmDialog}
  </main>;
}
