import { useEffect, useRef, useState } from 'react';
import i18n from '../i18n.js';
import { AccountClosureDialog } from '../features/auth/components/AccountClosureDialog.jsx';
import { LanguageSwitch } from '../shared/ui/LanguageSwitch.jsx';
import { Ic } from './icons.jsx';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);

export const Brand = ({ className = '', text = true }) => <span className={`brand ${className}`}><img src="/brand/pathora-icon.svg" alt="" width="46" height="46" />{text && <span className="w">Pathora<small>{i18n.t('Kariyer & Beceri Platformu')}</small></span>}</span>;

function AccountMenu({ links, displayName, initials, onNavigate, onLogout, onCloseAccount }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const trigger = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function onPointer(event) { if (!box.current?.contains(event.target)) setOpen(false); }
    function onKey(event) { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus(); } }
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onPointer); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const run = (action) => () => { setOpen(false); action(); };
  const item = (icon, label, action, className = '') => <button type="button" className={className} onClick={run(action)}><Ic n={icon} />{label}</button>;
  return <div ref={box} className="acct">
    <button ref={trigger} type="button" className="who" aria-expanded={open} aria-controls="account-menu" onClick={() => setOpen((value) => !value)}>
      <span className="av" aria-hidden="true">{initials}</span><span className="nm max-w-[12rem] truncate">{displayName}</span><span className="sr">{L('Hesap menüsü', 'Account menu')}</span><Ic n="down" s={18} />
    </button>
    {open && <div id="account-menu" className="menu">
      {links.map(([icon, label, screen]) => <button key={screen} type="button" onClick={run(() => onNavigate(screen))}><Ic n={icon} />{label}</button>)}
      {item('shield', L('Gizlilik Politikası', 'Privacy Policy'), () => onNavigate('legal/privacy'))}
      {item('book', L('Hesap silme bilgisi', 'About account deletion'), () => onNavigate('legal/account-deletion'))}
      {item('out', i18n.t('Çıkış yap'), onLogout)}
      <hr />
      {item('x', i18n.t('Hesabımı kapat'), onCloseAccount, 'danger')}
    </div>}
  </div>;
}

/** Aday ve işveren sayfalarının çerçevesi: rota çizgili yan menü, sekmeli üst çubuk, telefonda alt menü. */
export function AppShell({ sections, links = [], section, tabs, currentTab, title, displayName, initials, onNavigate, onLogout, runAuthenticated, children }) {
  const [showClosure, setShowClosure] = useState(false);
  const activeTab = useRef(null);
  const place = sections.findIndex((item) => item.id === section?.id);
  useEffect(() => { activeTab.current?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [currentTab]);

  return <div className="app">
    <aside className="side print:hidden">
      <Brand />
      <nav className="route" aria-label={i18n.t('Ana menü')}>
        <span className="bead" hidden={place < 0} style={{ transform: `translateY(${Math.max(0, place) * 62}px)` }} />
        {sections.map(({ id, icon, label, hint, screens }) => <button key={id} type="button" title={label} onClick={() => onNavigate(screens[0][0])} aria-current={section?.id === id ? 'page' : undefined}><Ic n={icon} /><span className="w">{label}<small>{hint}</small></span></button>)}
      </nav>
      <button type="button" className="signout" title={i18n.t('Çıkış yap')} onClick={onLogout}><Ic n="out" /><span className="w">{i18n.t('Çıkış yap')}</span></button>
    </aside>
    <div className="page">
      <header className="head print:hidden">
        <Brand className="mb" text={false} />
        {tabs ? <nav className="tabs overflow-x-auto" aria-label={title}>{tabs.map(([id, label]) => <button key={id} ref={currentTab === id ? activeTab : undefined} type="button" onClick={() => onNavigate(id)} aria-current={currentTab === id ? 'page' : undefined}>{label}</button>)}</nav>
          : <div className="tabs"><p className="tt">{title}</p></div>}
        <LanguageSwitch />
        <AccountMenu links={links} displayName={displayName} initials={initials} onNavigate={onNavigate} onLogout={onLogout} onCloseAccount={() => setShowClosure(true)} />
      </header>
      {children}
      {showClosure && <AccountClosureDialog runAuthenticated={runAuthenticated} onClosed={onLogout} onClose={() => setShowClosure(false)} />}
    </div>
    <nav className="tabbar print:hidden" style={{ '--tabs': sections.length }} aria-label={i18n.t('Mobil menü')}>{sections.map(({ id, icon, label, short, screens }) => <button key={id} type="button" onClick={() => onNavigate(screens[0][0])} aria-current={section?.id === id ? 'page' : undefined}><Ic n={icon} />{short ?? label}</button>)}</nav>
  </div>;
}
