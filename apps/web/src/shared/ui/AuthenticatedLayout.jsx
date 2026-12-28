import i18n from '../../i18n.js';
import { BadgeCheck, BriefcaseBusiness, Building2, ChevronDown, ClipboardList, FileText, GraduationCap, House, LibraryBig, LogOut, Route, ShieldCheck, Target, UserRound, UserRoundX, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AccountClosureDialog } from '../../features/auth/components/AccountClosureDialog.jsx';
import { Logo } from './Logo.jsx';
import { LanguageSwitch } from './LanguageSwitch.jsx';
import { useTranslation } from 'react-i18next';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);

/* Menü beş ana duraktan oluşur. Alt sayfalar menüyü uzatmak yerine
   sayfanın üstünde sekme olarak durur; telefon ve bilgisayarda düzen aynıdır. */
function candidateSections() {
  return [
    { id: 'home', icon: House, label: L('Ana Sayfa', 'Home'), hint: L('Bugün ne yapacağın', 'What to do today'), screens: [['dashboard']] },
    { id: 'jobs', icon: BriefcaseBusiness, label: L('İş Bul', 'Find a job'), short: L('İş Bul', 'Jobs'), hint: L('İlanlar ve mülakat', 'Jobs and interviews'), screens: [['candidate-jobs', L('İlanlar ve başvurularım', 'Jobs and applications')], ['interview-practice', L('Mülakat provası', 'Interview practice')]], also: ['job-prep'] },
    { id: 'path', icon: Route, label: L('Yol Haritam', 'My roadmap'), short: L('Yolum', 'Roadmap'), hint: L('Planın ve becerilerin', 'Your plan and skills'), screens: [['roadmap', L('Planım', 'My plan')], ['skill-map', L('Becerilerim', 'My skills')], ['learning-resources', L('Kaynaklar', 'Resources')]], also: ['skill'], tabFor: { skill: 'skill-map' } },
    { id: 'cv', icon: FileText, label: L('CV’m', 'My CV'), hint: L('Hazırla ve değerlendir', 'Build and review'), screens: [['cv-builder', L('CV hazırla', 'Build')], ['cv-analysis', L('Değerlendir', 'Review')], ['records-cv', L('Dosyalarım', 'My files')]] },
    { id: 'profile', icon: UserRound, label: L('Profilim', 'My profile'), short: L('Profil', 'Profile'), hint: L('Bilgilerin ve hedefin', 'Your details and goal'), screens: [['profile-overview', L('Bilgilerim', 'My details')], ['career-goals', L('Hedefim', 'My goal')], ['skill-card', L('Beceri kartım', 'Skill card')]], also: ['profile-edit', 'records-experiences', 'records-educations', 'records-projects', 'records-certificates'] },
  ];
}

function employerSections() {
  return [
    { id: 'employer-home', icon: House, label: L('Genel Bakış', 'Overview'), short: L('Bakış', 'Overview'), hint: L('Bugün seni bekleyenler', 'What needs you today'), screens: [['employer-home']] },
    { id: 'employer-candidates', icon: Users, label: L('Adaylar', 'Candidates'), hint: L('Başvurular ve kararlar', 'Applications and decisions'), screens: [['employer-candidates']] },
    { id: 'employer-jobs', icon: ClipboardList, label: L('İlanlar', 'Jobs'), hint: L('Oluştur ve yayınla', 'Create and publish'), screens: [['employer-jobs']] },
    { id: 'company', icon: Building2, label: i18n.t('Şirketim'), hint: L('Bilgiler ve ekip', 'Details and team'), screens: [['company']] },
  ];
}

function adminSections() {
  return [
    { id: 'admin-home', icon: House, label: L('Genel Bakış', 'Overview'), short: L('Bakış', 'Overview'), hint: L('Bekleyen işler', 'What is waiting'), screens: [['admin-home']] },
    { id: 'company-review', icon: BadgeCheck, label: L('Şirket onayı', 'Company approval'), short: L('Şirketler', 'Companies'), hint: L('İncele ve karar ver', 'Review and decide'), screens: [['company-review']] },
    { id: 'quiz-management', icon: GraduationCap, label: L('Dersler', 'Courses'), hint: L('Konu anlatımı ve sorular', 'Lessons and questions'), screens: [['quiz-management']] },
    { id: 'resource-management', icon: LibraryBig, label: L('Kaynaklar', 'Resources'), hint: L('Eğitim bağlantıları', 'Learning links'), screens: [['resource-management']] },
  ];
}

function AccountMenu({ displayName, initials, role, onNavigate, onLogout, onCloseAccount }) {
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

  const item = 'flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-left text-base text-ink hover:bg-wash';
  const run = (action) => () => { setOpen(false); action(); };
  return <div ref={box} className="relative">
    <button ref={trigger} type="button" aria-expanded={open} aria-controls="account-menu" onClick={() => setOpen((value) => !value)} className="flex min-h-11 items-center gap-2.5 rounded-md border border-line-strong bg-surface py-1 pl-1 pr-2.5 text-ink hover:bg-wash">
      <span className="flex size-9 items-center justify-center rounded-[5px] bg-ink text-sm font-semibold text-white" aria-hidden="true">{initials}</span>
      <span className="hidden max-w-[12rem] truncate text-sm font-semibold sm:block">{displayName}</span>
      <span className="sr-only">{L('Hesap menüsü', 'Account menu')}</span>
      <ChevronDown size={17} className={`transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
    </button>
    {open && <div id="account-menu" className="absolute right-0 top-full z-40 mt-2 w-72 rounded-md border border-line-strong bg-surface p-2 shadow-md">
      <p className="truncate border-b border-line px-3 pb-3 pt-1 text-base font-semibold text-ink">{displayName}</p>
      <div className="pt-2">
        {role === 'aday' && <><button type="button" onClick={run(() => onNavigate('profile-overview'))} className={item}><UserRound size={18} aria-hidden="true" />{L('Bilgilerim', 'My details')}</button>
          <button type="button" onClick={run(() => onNavigate('career-goals'))} className={item}><Target size={18} aria-hidden="true" />{L('Kariyer hedefim', 'Career goal')}</button></>}
        <button type="button" onClick={run(() => onNavigate('legal/privacy'))} className={item}><ShieldCheck size={18} aria-hidden="true" />{L('Gizlilik Politikası', 'Privacy Policy')}</button>
        <button type="button" onClick={run(() => onNavigate('legal/account-deletion'))} className={item}><UserRoundX size={18} aria-hidden="true" />{L('Hesap silme bilgisi', 'About account deletion')}</button>
        <button type="button" onClick={run(onLogout)} className={item}><LogOut size={18} aria-hidden="true" />{i18n.t('Çıkış yap')}</button>
      </div>
      <div className="mt-2 border-t border-line pt-2"><button type="button" onClick={run(onCloseAccount)} className="flex min-h-11 w-full items-center rounded-md px-3 text-left text-base font-semibold text-danger hover:bg-danger-bg">{i18n.t('Hesabımı kapat')}</button></div>
    </div>}
  </div>;
}

export function AuthenticatedLayout({ screen, role, user, onNavigate, onLogout, runAuthenticated, children }) {
  useTranslation();
  const [showClosure, setShowClosure] = useState(false);
  const activeTab = useRef(null);
  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() || user?.email || i18n.t('Hesabım');
  const initials = `${user?.firstName?.[0] ?? displayName[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toLocaleUpperCase('tr-TR');
  const sections = role === 'isveren' ? employerSections() : role === 'yonetici' ? adminSections() : candidateSections();
  const section = sections.find((item) => item.screens.some(([id]) => id === screen) || item.also?.includes(screen));
  const tabs = section && section.screens.length > 1 ? section.screens : null;
  const currentTab = section?.tabFor?.[screen] ?? (section?.also?.includes(screen) ? section.screens[0][0] : screen);
  const title = section?.label ?? (screen === 'legal/privacy' ? L('Gizlilik Politikası', 'Privacy Policy') : L('Hesap Silme', 'Account Deletion'));

  useEffect(() => { activeTab.current?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [currentTab]);

  return <div className="min-h-screen bg-paper text-ink lg:flex">
    <aside className="hidden w-64 shrink-0 bg-ink text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
      <div className="px-5 pb-5 pt-6"><Logo size="md" variant="light" showSubtitle /></div>
      <nav className="min-h-0 flex-1 space-y-1.5 overflow-y-auto px-3 py-3" aria-label={i18n.t('Ana menü')}>
        {sections.map(({ id, icon: Icon, label, hint, screens }) => {
          const active = section?.id === id;
          return <button key={id} type="button" onClick={() => onNavigate(screens[0][0])} aria-current={active ? 'page' : undefined} className={`nav-btn flex min-h-[60px] w-full items-center gap-3.5 rounded-md px-3.5 py-2 text-left transition-colors ${active ? 'is-active' : ''}`}>
            <Icon size={22} strokeWidth={active ? 2.3 : 1.8} className="shrink-0" aria-hidden="true" />
            <span className="min-w-0"><span className="block text-base font-semibold leading-6">{label}</span>{hint && <span className="block text-[13px] font-normal leading-[18px] text-white/70">{hint}</span>}</span>
          </button>;
        })}
      </nav>
      <div className="mx-3 mb-4 border-t border-white/15 pt-3"><button type="button" onClick={onLogout} className="nav-btn flex min-h-11 w-full items-center gap-3.5 rounded-md px-3.5 text-left text-base"><LogOut size={20} aria-hidden="true" />{i18n.t('Çıkış yap')}</button></div>
    </aside>

    <div className="min-w-0 flex-1 max-lg:pb-20 print:pb-0">
      <header className="border-b border-line bg-paper print:hidden">
        <div className="mx-auto flex min-h-[68px] max-w-7xl items-center justify-between gap-4 px-5 py-2.5 sm:px-8">
          <div className="lg:hidden"><Logo size="sm" /></div>
          <p className="hidden font-display text-xl font-semibold text-ink lg:block">{title}</p>
          <div className="flex items-center gap-2"><LanguageSwitch /><AccountMenu displayName={displayName} initials={initials} role={role} onNavigate={onNavigate} onLogout={onLogout} onCloseAccount={() => setShowClosure(true)} /></div>
        </div>
        {tabs && <nav aria-label={title} className="mx-auto max-w-7xl px-5 sm:px-8"><div className="-mb-px flex gap-4 overflow-x-auto [scrollbar-width:none] sm:gap-8">
          {tabs.map(([id, label]) => {
            const active = currentTab === id;
            return <button key={id} ref={active ? activeTab : undefined} type="button" onClick={() => onNavigate(id)} aria-current={active ? 'page' : undefined} className={`min-h-12 shrink-0 border-b-[3px] text-base font-semibold transition-colors ${active ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'}`}>{label}</button>;
          })}
        </div></nav>}
      </header>
      {children}
      {showClosure && <AccountClosureDialog runAuthenticated={runAuthenticated} onClosed={onLogout} onClose={() => setShowClosure(false)} />}
    </div>

    <nav aria-label={i18n.t('Mobil menü')} className="fixed inset-x-0 bottom-0 z-30 border-t border-line-strong bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden">
      <div className="mx-auto grid max-w-xl" style={{ gridTemplateColumns: `repeat(${sections.length}, minmax(0, 1fr))` }}>
        {sections.map(({ id, icon: Icon, label, short, screens }) => {
          const active = section?.id === id;
          return <button key={id} type="button" onClick={() => onNavigate(screens[0][0])} aria-current={active ? 'page' : undefined} className={`relative flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-[13px] leading-4 ${active ? 'font-semibold text-ink' : 'text-muted'}`}>
            {active && <span className="absolute top-0 h-[3px] w-10 bg-ink" aria-hidden="true" />}
            <Icon size={23} strokeWidth={active ? 2.3 : 1.8} aria-hidden="true" /><span className="max-w-full truncate">{short ?? label}</span>
          </button>;
        })}
      </div>
    </nav>
  </div>;
}
