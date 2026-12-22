import i18n from './i18n.js';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoginScreen } from './features/auth/components/LoginScreen.jsx';
import { PasswordResetScreen } from './features/auth/components/PasswordResetScreen.jsx';
import { takePasswordRecoveryToken } from './features/auth/authRedirect.js';
import { RegisterScreen } from './features/auth/components/RegisterScreen.jsx';
import { useAuthentication } from './features/auth/hooks/useAuthentication.js';
import { CandidateStartScreen } from './features/onboarding/CandidateStartScreen.jsx';
import { WelcomeDashboard } from './features/dashboard/components/WelcomeDashboard.jsx';
import { careerProfileApi } from './features/profile/api/careerProfileApi.js';
import { PersonalProfileScreen } from './features/profile/components/PersonalProfileScreen.jsx';
import { ProfileOverviewScreen } from './features/profile/components/ProfileOverviewScreen.jsx';
import { CareerGoalsScreen } from './features/profile/components/CareerGoalsScreen.jsx';
import { ProfileRecordsScreen } from './features/profile/components/ProfileRecordsScreen.jsx';
import { CvAnalysisScreen } from './features/cv/components/CvAnalysisScreen.jsx';
import { CvBuilderScreen } from './features/cv/builder/CvBuilderScreen.jsx';
import { AuthenticatedLayout } from './shared/ui/AuthenticatedLayout.jsx';
import { SkillMapScreen } from './features/skills/SkillMapScreen.jsx';
import { RoadmapScreen } from './features/roadmap/RoadmapScreen.jsx';
import { LearningResourcesScreen } from './features/resources/LearningResourcesScreen.jsx';
import { ResourceManagementScreen } from './features/resources/ResourceManagementScreen.jsx';
import { QuizManagementScreen } from './features/resources/QuizManagementScreen.jsx';
import { CompanyWorkspace } from './features/marketplace/CompanyWorkspace.jsx';
import { CompanyReviewScreen } from './features/marketplace/CompanyReviewScreen.jsx';
import { EmployerJobsScreen } from './features/marketplace/EmployerJobsScreen.jsx';
import { EmployerCandidatesScreen } from './features/marketplace/EmployerCandidatesScreen.jsx';
import { CandidateJobsScreen } from './features/marketplace/CandidateJobsScreen.jsx';
import { InterviewPracticeScreen } from './features/interview/InterviewPracticeScreen.jsx';
import { LegalScreen } from './features/legal/LegalScreen.jsx';
import { LanguageSwitch } from './shared/ui/LanguageSwitch.jsx';
import { Logo } from './shared/ui/Logo.jsx';

const signedInScreens = new Set([
  'dashboard', 'profile-overview', 'profile-edit', 'career-goals',
  'cv-analysis', 'cv-builder', 'skill-map', 'roadmap', 'learning-resources', 'resource-management', 'quiz-management', 'records-experiences',
  'records-educations', 'records-projects', 'records-cv', 'records-certificates', 'company', 'employer-jobs', 'employer-candidates', 'company-review', 'candidate-jobs', 'interview-practice', 'legal/privacy', 'legal/account-deletion'
]);

function screenFromUrl() {
  const screen = decodeURIComponent(window.location.pathname.replace(/^\//, ''));
  if (screen === 'privacy' || screen === 'account-deletion') return `legal/${screen}`;
  return signedInScreens.has(screen) ? screen : 'dashboard';
}

function screenForRole(screen, role) {
  if (screen === 'legal/privacy' || screen === 'legal/account-deletion') return screen;
  if (role === 'isveren') return ['company', 'employer-jobs', 'employer-candidates'].includes(screen) ? screen : 'company';
  if (role === 'yonetici') return ['company-review', 'resource-management', 'quiz-management'].includes(screen) ? screen : 'company-review';
  return ['company', 'employer-jobs', 'employer-candidates', 'company-review', 'resource-management', 'quiz-management'].includes(screen) ? 'dashboard' : screen;
}

function pathForScreen(screen) {
  return screen === 'legal/privacy' ? '/privacy' : screen === 'legal/account-deletion' ? '/account-deletion' : `/${screen}`;
}

export default function App() {
  useTranslation();
  const [recoveryToken, setRecoveryToken] = useState(takePasswordRecoveryToken);
  const { session, ready, login, register, logout, runAuthenticated } = useAuthentication();
  const [screen, setScreen] = useState('login');
  const [isEmployer, setIsEmployer] = useState(false);
  const [notice, setNotice] = useState('');
  const [signedInScreen, setSignedInScreen] = useState(screenFromUrl);
  const [selectedRoleId, setSelectedRoleId] = useState(() => window.sessionStorage.getItem('careerpath:selectedRoleId') || null);
  const [setupStatus, setSetupStatus] = useState(null);

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    const storedUserId = window.sessionStorage.getItem('careerpath:selectedRoleUserId');
    if (storedUserId && storedUserId !== userId) {
      setSelectedRoleId(null);
      window.sessionStorage.removeItem('careerpath:selectedRoleId');
    }
    window.sessionStorage.setItem('careerpath:selectedRoleUserId', userId);
  }, [session?.user?.id]);

  useEffect(() => {
    if (session?.user?.role !== 'aday' || !session.user.id) { return; }
    let active = true;
    runAuthenticated(careerProfileApi.getCareerProfile).then((profile) => {
      if (active) { setSetupStatus({ userId: session.user.id, completed: profile.initialSetupCompleted }); }
    }).catch(() => {
      if (active) { setSetupStatus({ userId: session.user.id, error: true }); }
    });
    return () => { active = false; };
  }, [session?.user?.id, session?.user?.role, runAuthenticated]);

  useEffect(() => {
    function syncScreen() {
      setSignedInScreen(screenFromUrl());
      if (!session) {
        setScreen(window.location.pathname === '/privacy' ? 'legal/privacy' : window.location.pathname === '/account-deletion' ? 'legal/account-deletion' : 'login');
      }
    }

    window.addEventListener('popstate', syncScreen);
    return () => window.removeEventListener('popstate', syncScreen);
  }, [session]);

  useEffect(() => {
    if (!session?.user?.role) return;
    const allowed = screenForRole(signedInScreen, session.user.role);
    if (allowed !== signedInScreen || window.location.pathname !== pathForScreen(allowed)) {
      window.history.replaceState(null, '', pathForScreen(allowed));
      setSignedInScreen(allowed);
    }
  }, [session?.user?.role, signedInScreen]);

  function navigateSignedIn(nextScreen, query = '') {
    if (!signedInScreens.has(nextScreen)) {
      return;
    }

    window.history.pushState(null, '', `${pathForScreen(nextScreen)}${query}`);
    setSignedInScreen(nextScreen);
    window.scrollTo(0, 0);
  }

  function selectRole(roleId) {
    setSelectedRoleId(roleId);
    if (roleId) {
      window.sessionStorage.setItem('careerpath:selectedRoleId', roleId);
      if (session?.user?.id) window.sessionStorage.setItem('careerpath:selectedRoleUserId', session.user.id);
    } else {
      window.sessionStorage.removeItem('careerpath:selectedRoleId');
    }
  }

  async function handleLogout() {
    await logout();
    selectRole(null);
    window.history.replaceState(null, '', '/');
    setSignedInScreen('dashboard');
  }

  useEffect(() => {
    if (!ready || !session || window.location.pathname !== '/') return;
    const home = session.user?.role === 'isveren' ? 'company' : session.user?.role === 'yonetici' ? 'company-review' : 'dashboard';
    window.history.replaceState(null, '', `/${home}`);
    setSignedInScreen(home);
  }, [ready, session]);

  async function handleRegister(details) {
    const result = await register(details);
    if (result.emailConfirmationRequired || !result.session) {
      setNotice(details.rol === 'isveren'
        ? 'İşveren hesabın oluşturuldu. Önce e-postandaki doğrulama bağlantısını aç, ardından kurumsal giriş yap. Şirket bilgileri formu girişten sonra açılacak.'
        : 'Hesabın oluşturuldu. E-postandaki doğrulama bağlantısını açtıktan sonra giriş yap.');
      setScreen('login');
    }
  }

  function handleNavigate(nextScreen) {
    setNotice('');
    if (nextScreen === 'legal/privacy' || nextScreen === 'legal/account-deletion') {
      window.history.pushState(null, '', nextScreen === 'legal/privacy' ? '/privacy' : '/account-deletion');
    } else if (window.location.pathname === '/privacy' || window.location.pathname === '/account-deletion') {
      window.history.pushState(null, '', '/');
    }
    setScreen(nextScreen);
  }

  if (!ready) {
    return <p className="p-8">{i18n.t("Oturum kontrol ediliyor...")}</p>;
  }

  if (recoveryToken) {
    return <PasswordResetScreen recoveryToken={recoveryToken} onBack={() => { setRecoveryToken(null); setScreen('login'); }} onDone={async () => { await logout(); setRecoveryToken(null); setNotice(i18n.t("Şifren güncellendi. Yeni şifrenle giriş yapabilirsin.")); setScreen('login'); }} />;
  }

  // The same legal screen serves signed-in and public visitors.
  const publicLegalPage = window.location.pathname === '/privacy' || window.location.pathname === '/account-deletion';
  if (!session && publicLegalPage) {
    return <div className="min-h-screen bg-paper">
      <header className="flex items-center justify-between border-b border-line bg-surface px-5 py-3 sm:px-8">
        <button type="button" onClick={() => handleNavigate('login')} aria-label="Pathora" className="rounded-md"><Logo size="sm" /></button>
        <LanguageSwitch />
      </header>
      <LegalScreen kind={window.location.pathname === '/privacy' ? 'privacy' : 'deletion'} onNavigate={handleNavigate} />
    </div>;
  }

  if (session) {
    let page;
    const role = session.user?.role;
    if (role === 'aday' && signedInScreen === 'dashboard') {
      if (setupStatus?.userId !== session.user.id) {
        return <p className="p-8">{i18n.t("Başlangıç ekranı yükleniyor...")}</p>;
      }
      if (setupStatus.error) {
        return <main className="p-8"><p>{i18n.t("Başlangıç bilgileri yüklenemedi.")}</p><button type="button" onClick={() => window.location.reload()} className="mt-3 underline">{i18n.t('Tekrar dene')}</button></main>;
      }
      if (!setupStatus.completed) {
        return <CandidateStartScreen runAuthenticated={runAuthenticated} onNavigate={navigateSignedIn} onLogout={handleLogout} onComplete={() => setSetupStatus({ userId: session.user.id, completed: true })} />;
      }
    }
    const legalScreen = signedInScreen === 'legal/privacy' || signedInScreen === 'legal/account-deletion';
    const activeScreen = screenForRole(signedInScreen, role);
    if (legalScreen) {
      page = <LegalScreen kind={signedInScreen === 'legal/privacy' ? 'privacy' : 'deletion'} onNavigate={navigateSignedIn} />;
    } else if (role === 'isveren') {
      page = activeScreen === 'employer-jobs'
        ? <EmployerJobsScreen runAuthenticated={runAuthenticated} onOpenCandidates={(jobId) => { window.history.pushState(null, '', `/employer-candidates?job=${encodeURIComponent(jobId)}`); setSignedInScreen('employer-candidates'); }} />
        : activeScreen === 'employer-candidates'
          ? <EmployerCandidatesScreen runAuthenticated={runAuthenticated} />
          : <CompanyWorkspace runAuthenticated={runAuthenticated} />;
    } else if (role === 'yonetici') {
      page = activeScreen === 'resource-management' ? <ResourceManagementScreen runAuthenticated={runAuthenticated} /> : activeScreen === 'quiz-management' ? <QuizManagementScreen runAuthenticated={runAuthenticated} /> : <CompanyReviewScreen runAuthenticated={runAuthenticated} />;
    } else if (signedInScreen === 'profile-edit') {
      page = <PersonalProfileScreen runAuthenticated={runAuthenticated} onBack={() => navigateSignedIn('profile-overview')} />;
    } else if (signedInScreen === 'career-goals') {
      page = <CareerGoalsScreen runAuthenticated={runAuthenticated} onProfile={() => navigateSignedIn('profile-overview')} />;
    } else if (signedInScreen.startsWith('records-')) {
      page = <ProfileRecordsScreen kind={signedInScreen.slice('records-'.length)} runAuthenticated={runAuthenticated} onBack={() => navigateSignedIn('profile-overview')} />;
    } else if (signedInScreen === 'cv-analysis') {
      page = <CvAnalysisScreen runAuthenticated={runAuthenticated} onOpenCvs={() => navigateSignedIn('records-cv')} />;
    } else if (signedInScreen === 'cv-builder') {
      page = <CvBuilderScreen runAuthenticated={runAuthenticated} onBack={() => navigateSignedIn('profile-overview')} />;
    } else if (signedInScreen === 'skill-map') {
      page = <SkillMapScreen runAuthenticated={runAuthenticated} roleId={selectedRoleId} onSelectRole={selectRole} />;
    } else if (signedInScreen === 'roadmap') {
      page = <RoadmapScreen runAuthenticated={runAuthenticated} selectedRoleId={selectedRoleId} onSelectRole={selectRole} onOpenSkills={() => navigateSignedIn('skill-map')} onOpenGoals={() => navigateSignedIn('career-goals')} onOpenResources={() => navigateSignedIn('learning-resources')} onOpenCustomCareer={() => { window.history.pushState(null, '', '/learning-resources?custom=1'); setSignedInScreen('learning-resources'); }} />;
    } else if (signedInScreen === 'learning-resources') {
      page = <LearningResourcesScreen runAuthenticated={runAuthenticated} selectedRoleId={selectedRoleId} onSelectRole={selectRole} onOpenRoadmap={() => navigateSignedIn('roadmap')} />;
    } else if (signedInScreen === 'candidate-jobs') {
      page = <CandidateJobsScreen runAuthenticated={runAuthenticated} onOpenCvs={() => navigateSignedIn('records-cv')} onOpenRoadmap={() => navigateSignedIn('roadmap')} onOpenResources={() => navigateSignedIn('learning-resources')} onPractice={(jobId) => navigateSignedIn('interview-practice', `?job=${encodeURIComponent(jobId)}`)} />;
    } else if (signedInScreen === 'interview-practice') {
      page = <InterviewPracticeScreen runAuthenticated={runAuthenticated} onOpenJobs={() => navigateSignedIn('candidate-jobs')} />;
    } else if (signedInScreen === 'profile-overview') {
      page = <ProfileOverviewScreen runAuthenticated={runAuthenticated} onEdit={() => navigateSignedIn('profile-edit')} onOpenGoals={() => navigateSignedIn('career-goals')} onOpenRecords={(kind) => navigateSignedIn(`records-${kind}`)} onOpenInterview={() => navigateSignedIn('interview-practice')} />;
    } else {
      page = <WelcomeDashboard user={session.user} runAuthenticated={runAuthenticated} selectedRoleId={selectedRoleId} onNavigate={navigateSignedIn} />;
    }

    return <AuthenticatedLayout screen={activeScreen} role={role} user={session.user} onNavigate={navigateSignedIn} onLogout={handleLogout} runAuthenticated={runAuthenticated}>{page}</AuthenticatedLayout>;
  }

  if (screen === 'register') {
    return <RegisterScreen onNavigate={handleNavigate} onRegister={handleRegister} isEmployer={isEmployer} onToggleEmployer={() => setIsEmployer((value) => !value)} />;
  }

  if (screen === 'forgot-password') {
    return <PasswordResetScreen onBack={() => setScreen('login')} />;
  }

  return <LoginScreen onNavigate={handleNavigate} onLogin={login} notice={notice} />;
}
