import { PathoraLoader } from '../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../i18n.js';
import { useEffect, useState } from 'react';
import { Scene } from '../../design/Scene.jsx';
import { Ic } from '../../design/icons.jsx';
import { CompanyLogo } from '../../design/ui.jsx';
import { useConfirm } from '../../shared/ui/ConfirmDialog.jsx';
import { companyApi } from './companyApi.js';
import { RetryNote } from './hireUi.jsx';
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
  const written = facts.filter(([, value]) => value).length;
  const many = companies.length > 1;
  return <main className="in">
    {error && (failed ? <RetryNote tone="bad" onRetry={() => setReloadKey((key) => key + 1)}>{error}</RetryNote> : <p role="alert" className="msg bad mb-4">{error}</p>)}
    {message && <p role="status" className="msg ok mb-4">{message}</p>}
    {loading ? <PathoraLoader />
      : !company ? !failed && <section className="card kart0"><Scene name="office" eager state={{ done: 5, total: 5, ok: 1 }} /><div className="stack"><h1>{L('Bekleyen şirket yok', 'No companies are waiting')}</h1><p className="sub">{L('Yeni bir şirket kaydolunca burada göreceksin.', 'New companies will show up here.')}</p></div></section>
        : <>
          <div className="ph"><h1>{L(`${companies.length} şirket onayını bekliyor`, `${companies.length} compan${many ? 'ies are' : 'y is'} waiting for approval`)}</h1></div>
          <div className={many ? 'revg' : ''}>
            {many && <nav aria-label={L('Bekleyen şirketler', 'Waiting companies')}><ul className="colist overflow-x-auto">{companies.map((item) => <li key={item.id}><button type="button" aria-current={item.id === company.id ? 'true' : undefined} onClick={() => { setActiveId(item.id); setMessage(''); setError(''); }} className="cobtn"><CompanyLogo name={item.name} /><span><b className="brk">{item.name}</b><span className={`sm ${daysSince(item.updatedAt ?? item.createdAt) >= 3 ? 'over' : 'dim'}`}>{waitText(item)}</span></span></button></li>)}</ul></nav>}
            <section key={company.id} aria-labelledby="company-name" className="card revc">
              <header className="on revh"><div className="stack"><CompanyLogo name={company.name} /><h2 id="company-name" className="h2x brk">{company.name}</h2><p className="sub">{waitText(company)}</p>
                <p className="sm dim">{written === facts.length ? L('Bütün bilgileri yazmış.', 'Every detail is filled in.') : L(`${facts.length} bilgiden ${facts.length - written} tanesi eksik; binada boş kat olarak görünür.`, `${facts.length - written} of ${facts.length} details missing, shown as empty floors.`)}</p></div>
                <Scene name="office" tone="dark" eager state={{ done: written + 1, total: facts.length + 1, ok: 0 }} label={L(`Şirket binası: ${facts.length + 1} kattan ${written + 1} tanesi hazır`, `Company building: ${written + 1} of ${facts.length + 1} floors ready`)} /></header>
              <div className="stack bd">
                <dl className="list facts">{facts.map(([text, value]) => <div key={text}><span className={`vi ${value ? 'v-ok' : 'v-am'}`}><Ic n={value ? 'ok' : 'warn'} s={18} /></span><dt>{text}</dt><dd className={`pre ${value ? '' : 'late'}`}>{value || L('Yazılmamış', 'Not provided')}</dd></div>)}</dl>
                <div className="row wrap">{website && <a href={website} target="_blank" rel="noopener noreferrer" className="btn g sm"><Ic n="globe" s={18} />{L('Web sitesine bak', 'Open website')}</a>}<a href={`https://www.google.com/search?q=${encodeURIComponent([company.name, company.location].filter(Boolean).join(' '))}`} target="_blank" rel="noopener noreferrer" className="btn g sm"><Ic n="find" s={18} />{L('Google’da ara', 'Search on Google')}</a></div>
              </div>
              <div className="verdict"><p className="h3 grow">{L('Bu şirket gerçek mi?', 'Is this company real?')}</p><button type="button" disabled={working} onClick={() => review(true)} className="btn a"><Ic n="ok" s={20} />{i18n.t('Onayla')}</button><button type="button" disabled={working} onClick={() => review(false)} className="btn g danger">{i18n.t('Reddet')}</button></div>
            </section>
          </div>
        </>}
    {confirmDialog}
  </main>;
}
