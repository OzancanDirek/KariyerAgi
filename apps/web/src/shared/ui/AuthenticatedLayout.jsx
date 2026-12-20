import i18n from '../../i18n.js';
import { Award, BadgeCheck, BookOpen, BriefcaseBusiness, Building2, ClipboardList, Compass, FilePenLine, FileSearch, FileText, FolderGit2, GraduationCap, LayoutDashboard, LibraryBig, LogOut, MessageCircleQuestion, Network, ShieldCheck, Target, UserRound, UserRoundX, Users } from 'lucide-react';
import { useState } from 'react';
import { AccountClosureDialog } from '../../features/auth/components/AccountClosureDialog.jsx';
import { Logo } from './Logo.jsx';
import { LanguageSwitch } from './LanguageSwitch.jsx';
import { useTranslation } from 'react-i18next';

const recordTitles = {
  experiences: ['İş ve Staj Deneyimlerim', BriefcaseBusiness],
  educations: ['Eğitim Geçmişim', GraduationCap],
  projects: ['Projelerim', FolderGit2],
  certificates: ['Sertifikalarım', Award],
  cv: ['CV Dosyalarım', FileText],
};

function NavigationButton({ icon: Icon, label, active, onClick }) {
  const { t } = useTranslation();
  return <button type="button" onClick={onClick} aria-current={active ? 'page' : undefined} className={`nav-btn flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors ${active ? 'is-active' : ''}`}><Icon size={18} strokeWidth={active ? 2.2 : 1.8} />{t(label)}</button>;
}

export function AuthenticatedLayout({ screen, role, user, onNavigate, onLogout, runAuthenticated, children }) {
  const { t } = useTranslation();
  const [showClosure, setShowClosure] = useState(false);
  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() || user?.email || t('Hesabım');
  const recordKind = screen.startsWith('records-') ? screen.slice('records-'.length) : null;
  const title = screen === 'legal/privacy' ? (i18n.language === 'en' ? 'Privacy Policy' : 'Gizlilik Politikası') : screen === 'legal/account-deletion' ? (i18n.language === 'en' ? 'Account Deletion' : 'Hesap Silme') : screen === 'company' ? 'Şirketim' : screen === 'employer-jobs' ? 'İş İlanlarım' : screen === 'employer-candidates' ? 'Aday Yönetimi' : screen === 'company-review' ? 'Şirket İncelemeleri' : screen === 'resource-management' ? 'Eğitim Kaynakları' : screen === 'quiz-management' ? 'Ders ve Soru Yönetimi' : screen === 'dashboard' ? 'Ana Sayfa'
    : screen === 'career-goals' ? 'Kariyer Hedeflerim'
      : screen === 'cv-analysis' ? 'CV Analiz Raporu'
      : screen === 'cv-builder' ? 'CV Oluşturucu'
      : screen === 'skill-map' ? 'Beceri Haritam'
      : screen === 'roadmap' ? 'Kariyer Yol Haritam'
      : screen === 'learning-resources' ? 'Eğitim ve Kaynaklar'
      : screen === 'candidate-jobs' ? 'İş İlanları'
      : screen === 'interview-practice' ? 'Mülakat Provası'
      : screen === 'profile-edit' ? 'Profil Bilgilerimi Düzenle'
        : recordTitles[recordKind]?.[0] || 'Kariyer Profilim';

  return <div className="min-h-screen bg-paper text-ink lg:flex">
    <aside className="hidden w-72 shrink-0 bg-ink text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:overflow-hidden">
      <div className="border-b border-white/15 px-6 py-6"><Logo size="md" variant="light" showSubtitle /></div>
      <nav className="min-h-0 flex-1 space-y-8 overflow-y-auto px-4 py-7" aria-label={i18n.t("Ana menü")}>
        {role === 'isveren' || role === 'yonetici' ? <div><p className="px-3 text-xs font-semibold text-white/60">{t(role === 'isveren' ? i18n.t("İşveren alanı") : i18n.t("Yönetim alanı"))}</p><div className="mt-4 space-y-1">{role === 'isveren' ? <><NavigationButton icon={Building2} label={i18n.t("Şirketim")} active={screen === 'company'} onClick={() => onNavigate('company')} /><NavigationButton icon={ClipboardList} label={i18n.t("İş İlanlarım")} active={screen === 'employer-jobs'} onClick={() => onNavigate('employer-jobs')} /><NavigationButton icon={Users} label={i18n.t("Aday Yönetimi")} active={screen === 'employer-candidates'} onClick={() => onNavigate('employer-candidates')} /></> : <><NavigationButton icon={BadgeCheck} label={i18n.t("Şirket İncelemeleri")} active={screen === 'company-review'} onClick={() => onNavigate('company-review')} /><NavigationButton icon={LibraryBig} label={i18n.t("Eğitim Kaynakları")} active={screen === 'resource-management'} onClick={() => onNavigate('resource-management')} /><NavigationButton icon={GraduationCap} label={i18n.language === 'en' ? 'Courses and Questions' : 'Ders ve Soru Yönetimi'} active={screen === 'quiz-management'} onClick={() => onNavigate('quiz-management')} /></>}</div></div> : <>
        <div>
          <p className="px-3 text-xs font-semibold text-white/60">{t('Kariyer ve Profil')}</p>
          <div className="mt-4 space-y-1">
            <NavigationButton icon={LayoutDashboard} label="Ana Sayfa" active={screen === 'dashboard'} onClick={() => onNavigate('dashboard')} />
            <NavigationButton icon={UserRound} label="Kariyer Profilim" active={screen === 'profile-overview' || screen === 'profile-edit' || Boolean(recordKind)} onClick={() => onNavigate('profile-overview')} />
            <NavigationButton icon={Target} label="Kariyer Hedeflerim" active={screen === 'career-goals'} onClick={() => onNavigate('career-goals')} />
          </div>
        </div>
        <div><p className="px-3 text-xs font-semibold text-white/60">{t('CV Merkezi')}</p><div className="mt-4 space-y-1"><NavigationButton icon={FileSearch} label="CV Analiz Raporu" active={screen === 'cv-analysis'} onClick={() => onNavigate('cv-analysis')} /><NavigationButton icon={FilePenLine} label={i18n.t("CV Oluşturucu")} active={screen === 'cv-builder'} onClick={() => onNavigate('cv-builder')} /></div></div>
        <div><p className="px-3 text-xs font-semibold text-white/60">{t("Beceri Haritası")}</p><div className="mt-4"><NavigationButton icon={Network} label="Beceri Haritam" active={screen === 'skill-map'} onClick={() => onNavigate('skill-map')} /></div></div>
        <div><p className="px-3 text-xs font-semibold text-white/60">{t("Yol Haritası")}</p><div className="mt-4"><NavigationButton icon={Compass} label="Kariyer Yol Haritam" active={screen === 'roadmap'} onClick={() => onNavigate('roadmap')} /><NavigationButton icon={BookOpen} label={i18n.t("Eğitim ve Kaynaklar")} active={screen === 'learning-resources'} onClick={() => onNavigate('learning-resources')} /></div></div>
        <div><p className="px-3 text-xs font-semibold text-white/60">{t("İş İlanları")}</p><div className="mt-4 space-y-1"><NavigationButton icon={BriefcaseBusiness} label={i18n.t("İş İlanları ve Başvurularım")} active={screen === 'candidate-jobs'} onClick={() => onNavigate('candidate-jobs')} /><NavigationButton icon={MessageCircleQuestion} label={i18n.t("Mülakat Provası")} active={screen === 'interview-practice'} onClick={() => onNavigate('interview-practice')} /></div></div>
        </>}
      </nav>
      <div className="mx-4 mb-5 shrink-0 space-y-1 border-t border-white/15 pt-3">
        <NavigationButton icon={ShieldCheck} label={i18n.language === 'en' ? 'Privacy Policy' : 'Gizlilik Politikası'} active={screen === 'legal/privacy'} onClick={() => onNavigate('legal/privacy')} />
        <NavigationButton icon={UserRoundX} label={i18n.language === 'en' ? 'Account Deletion' : 'Hesap Silme'} active={screen === 'legal/account-deletion'} onClick={() => onNavigate('legal/account-deletion')} />
        <button type="button" onClick={() => setShowClosure(true)} className="w-full rounded-md px-3 py-2 text-left text-xs text-white/60 hover:bg-white/10 hover:text-white">{t("Hesabımı kapat")}</button>
        <button type="button" onClick={onLogout} className="nav-btn flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm"><LogOut size={18} />{t("Çıkış yap")}</button>
      </div>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="border-b border-line bg-paper"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8"><div className="lg:hidden"><Logo size="sm" /></div><div className="hidden lg:block"><h1 className="font-display text-xl font-semibold text-ink">{t(title)}</h1></div><div className="flex items-center gap-2"><LanguageSwitch /><span className="hidden items-center px-2 text-sm font-medium text-ink sm:inline-flex">{displayName}</span><button type="button" onClick={onLogout} className="inline-flex items-center gap-2 rounded-md border border-line-strong px-3 py-2 text-sm font-semibold text-muted hover:bg-wash hover:text-ink" aria-label={i18n.t("Çıkış yap")}><LogOut size={17} /><span className="hidden sm:inline">{t("Çıkış yap")}</span></button></div></div>
        {role === 'isveren' || role === 'yonetici' ? <nav className="flex gap-2 overflow-x-auto px-5 pb-3 lg:hidden sm:px-8" aria-label={i18n.t("Mobil menü")}>{role === 'isveren' ? <><NavigationButton icon={Building2} label={i18n.t("Şirketim")} active={screen === 'company'} onClick={() => onNavigate('company')} /><NavigationButton icon={ClipboardList} label={i18n.t("İş İlanlarım")} active={screen === 'employer-jobs'} onClick={() => onNavigate('employer-jobs')} /><NavigationButton icon={Users} label={i18n.t("Aday Yönetimi")} active={screen === 'employer-candidates'} onClick={() => onNavigate('employer-candidates')} /></> : <><NavigationButton icon={BadgeCheck} label={i18n.t("Şirket İncelemeleri")} active={screen === 'company-review'} onClick={() => onNavigate('company-review')} /><NavigationButton icon={LibraryBig} label={i18n.t("Eğitim Kaynakları")} active={screen === 'resource-management'} onClick={() => onNavigate('resource-management')} /><NavigationButton icon={GraduationCap} label={i18n.language === 'en' ? 'Courses and Questions' : 'Ders ve Soru Yönetimi'} active={screen === 'quiz-management'} onClick={() => onNavigate('quiz-management')} /></>}</nav> : <nav className="flex gap-2 overflow-x-auto px-5 pb-3 lg:hidden sm:px-8" aria-label={i18n.t("Mobil menü")}><NavigationButton icon={LayoutDashboard} label={i18n.t("Ana sayfa")} active={screen === 'dashboard'} onClick={() => onNavigate('dashboard')} /><NavigationButton icon={UserRound} label={i18n.t("Profilim")} active={screen === 'profile-overview' || screen === 'profile-edit' || Boolean(recordKind)} onClick={() => onNavigate('profile-overview')} /><NavigationButton icon={Target} label={i18n.t("Hedeflerim")} active={screen === 'career-goals'} onClick={() => onNavigate('career-goals')} /><NavigationButton icon={FileSearch} label={i18n.t("CV analizi")} active={screen === 'cv-analysis'} onClick={() => onNavigate('cv-analysis')} /><NavigationButton icon={FilePenLine} label={i18n.t("CV oluştur")} active={screen === 'cv-builder'} onClick={() => onNavigate('cv-builder')} /><NavigationButton icon={Network} label={i18n.t("Becerilerim")} active={screen === 'skill-map'} onClick={() => onNavigate('skill-map')} /><NavigationButton icon={Compass} label={i18n.t("Yol haritam")} active={screen === 'roadmap'} onClick={() => onNavigate('roadmap')} /><NavigationButton icon={BookOpen} label={i18n.t("Kaynaklar")} active={screen === 'learning-resources'} onClick={() => onNavigate('learning-resources')} /><NavigationButton icon={BriefcaseBusiness} label={i18n.t("İş ilanları")} active={screen === 'candidate-jobs'} onClick={() => onNavigate('candidate-jobs')} /><NavigationButton icon={MessageCircleQuestion} label={i18n.t("Mülakat Provası")} active={screen === 'interview-practice'} onClick={() => onNavigate('interview-practice')} /></nav>}
      </header>
      {children}
      <footer className="flex flex-wrap gap-4 border-t border-line bg-paper px-5 py-4 text-xs text-muted lg:hidden">
        <button type="button" onClick={() => onNavigate('legal/privacy')} className="underline">{i18n.language === 'en' ? 'Privacy Policy' : 'Gizlilik Politikası'}</button>
        <button type="button" onClick={() => onNavigate('legal/account-deletion')} className="underline">{i18n.language === 'en' ? 'Account Deletion' : 'Hesap Silme'}</button>
        <div className="basis-full border-t border-line pt-3"><button type="button" onClick={() => setShowClosure(true)} className="font-semibold text-danger underline">{t("Hesabımı kapat")}</button></div>
      </footer>
      {showClosure && <AccountClosureDialog runAuthenticated={runAuthenticated} onClosed={onLogout} onClose={() => setShowClosure(false)} />}
    </div>
  </div>;
}
