import i18n from '../../i18n.js';
import { AppShell } from '../../design/AppShell.jsx';
import { useTranslation } from 'react-i18next';

const L = (tr, en) => (i18n.language === 'en' ? en : tr);

/* Menü beş ana duraktan oluşur. Alt sayfalar menüyü uzatmak yerine
   sayfanın üstünde sekme olarak durur; telefon ve bilgisayarda düzen aynıdır. */
function candidateSections() {
  return [
    { id: 'home', icon: 'home', label: L('Ana Sayfa', 'Home'), hint: L('Bugün ne yapacağın', 'What to do today'), screens: [['dashboard']] },
    { id: 'jobs', icon: 'jobs', label: L('İş Bul', 'Find a job'), short: L('İş Bul', 'Jobs'), hint: L('İlanlar ve mülakat', 'Jobs and interviews'), screens: [['candidate-jobs', L('İlanlar ve başvurularım', 'Jobs and applications')], ['interview-practice', L('Mülakat provası', 'Interview practice')]], also: ['job-prep'] },
    { id: 'path', icon: 'road', label: L('Yol Haritam', 'My roadmap'), short: L('Yolum', 'Roadmap'), hint: L('Planın ve becerilerin', 'Your plan and skills'), screens: [['roadmap', L('Planım', 'My plan')], ['skill-map', L('Becerilerim', 'My skills')], ['learning-resources', L('Kaynaklar', 'Resources')]], also: ['skill'], tabFor: { skill: 'skill-map' } },
    { id: 'cv', icon: 'cv', label: L('CV’m', 'My CV'), hint: L('Hazırla ve değerlendir', 'Build and review'), screens: [['cv-builder', L('CV hazırla', 'Build')], ['cv-analysis', L('Değerlendir', 'Review')], ['records-cv', L('Dosyalarım', 'My files')]] },
    { id: 'profile', icon: 'me', label: L('Profilim', 'My profile'), short: L('Profil', 'Profile'), hint: L('Bilgilerin ve hedefin', 'Your details and goal'), screens: [['profile-overview', L('Bilgilerim', 'My details')], ['career-goals', L('Hedefim', 'My goal')], ['skill-card', L('Beceri kartım', 'Skill card')]], also: ['profile-edit', 'records-experiences', 'records-educations', 'records-projects', 'records-certificates'] },
  ];
}

function employerSections() {
  return [
    { id: 'employer-home', icon: 'home', label: L('Genel Bakış', 'Overview'), short: L('Bakış', 'Overview'), hint: L('Bugün seni bekleyenler', 'What needs you today'), screens: [['employer-home']] },
    { id: 'employer-candidates', icon: 'people', label: L('Adaylar', 'Candidates'), hint: L('Başvurular ve kararlar', 'Applications and decisions'), screens: [['employer-candidates']] },
    { id: 'employer-jobs', icon: 'post', label: L('İlanlar', 'Jobs'), hint: L('Oluştur ve yayınla', 'Create and publish'), screens: [['employer-jobs']] },
    { id: 'company', icon: 'office', label: i18n.t('Şirketim'), hint: L('Bilgiler ve ekip', 'Details and team'), screens: [['company']] },
  ];
}

function adminSections() {
  return [
    { id: 'admin-home', icon: 'home', label: L('Genel Bakış', 'Overview'), short: L('Bakış', 'Overview'), hint: L('Bekleyen işler', 'What is waiting'), screens: [['admin-home']] },
    { id: 'company-review', icon: 'shield', label: L('Şirket onayı', 'Company approval'), short: L('Şirketler', 'Companies'), hint: L('İncele ve karar ver', 'Review and decide'), screens: [['company-review']] },
    { id: 'quiz-management', icon: 'course', label: L('Dersler', 'Courses'), hint: L('Konu anlatımı ve sorular', 'Lessons and questions'), screens: [['quiz-management']] },
    { id: 'resource-management', icon: 'links', label: L('Kaynaklar', 'Resources'), hint: L('Eğitim bağlantıları', 'Learning links'), screens: [['resource-management']] },
  ];
}

export function AuthenticatedLayout({ screen, role, user, onNavigate, onLogout, runAuthenticated, children }) {
  useTranslation();
  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() || user?.email || i18n.t('Hesabım');
  const initials = `${user?.firstName?.[0] ?? displayName[0] ?? ''}${user?.lastName?.[0] ?? ''}`.toLocaleUpperCase('tr-TR');
  const sections = role === 'isveren' ? employerSections() : role === 'yonetici' ? adminSections() : candidateSections();
  const section = sections.find((item) => item.screens.some(([id]) => id === screen) || item.also?.includes(screen));
  const tabs = section && section.screens.length > 1 ? section.screens : null;
  const currentTab = section?.tabFor?.[screen] ?? (section?.also?.includes(screen) ? section.screens[0][0] : screen);
  const title = section?.label ?? (screen === 'legal/privacy' ? L('Gizlilik Politikası', 'Privacy Policy') : L('Hesap Silme', 'Account Deletion'));

  const links = role === 'aday' ? [['me', L('Bilgilerim', 'My details'), 'profile-overview'], ['aim', L('Kariyer hedefim', 'Career goal'), 'career-goals']] : role === 'isveren' ? [['office', i18n.t('Şirketim'), 'company']] : [];
  return <AppShell sections={sections} links={links} section={section} tabs={tabs} currentTab={currentTab} title={title} displayName={displayName} initials={initials} onNavigate={onNavigate} onLogout={onLogout} runAuthenticated={runAuthenticated}>{children}</AppShell>;
}
