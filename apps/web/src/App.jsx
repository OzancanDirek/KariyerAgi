import i18n from './i18n.js';
import { useCallback, useEffect, useRef, useState } from 'react';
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
import { ErrorBoundary } from './shared/ui/ErrorBoundary.jsx';
import { SkillMapScreen } from './features/skills/SkillMapScreen.jsx';
import { RoadmapScreen } from './features/roadmap/RoadmapScreen.jsx';
import { LearningResourcesScreen } from './features/resources/LearningResourcesScreen.jsx';
import { ResourceManagementScreen } from './features/resources/ResourceManagementScreen.jsx';
import { QuizManagementScreen } from './features/resources/QuizManagementScreen.jsx';
import { CompanyWorkspace } from './features/marketplace/CompanyWorkspace.jsx';
import { CompanyReviewScreen } from './features/marketplace/CompanyReviewScreen.jsx';
import { EmployerJobsScreen } from './features/marketplace/EmployerJobsScreen.jsx';
import { AdminHomeScreen } from './features/admin/AdminHomeScreen.jsx';
import { EmployerHomeScreen } from './features/marketplace/EmployerHomeScreen.jsx';
import { EmployerCandidatesScreen } from './features/marketplace/EmployerCandidatesScreen.jsx';
import { CandidateJobsScreen } from './features/marketplace/CandidateJobsScreen.jsx';
import { InterviewPracticeScreen } from './features/interview/InterviewPracticeScreen.jsx';
import { JobPrepScreen } from './features/marketplace/JobPrepScreen.jsx';
import { SkillScreen } from './features/learning/SkillScreen.jsx';
import { skillFromQuery, skillQuery } from './features/learning/learningModel.js';
import { SkillCardScreen } from './features/profile/components/SkillCardScreen.jsx';
import { LegalScreen } from './features/legal/LegalScreen.jsx';
import { LanguageSwitch } from './shared/ui/LanguageSwitch.jsx';
import { PathoraLoader } from './shared/ui/loader/PathoraLoader.jsx';
import { setCandidateDesign } from './design/mode.js';
import { Brand } from './design/CandidateShell.jsx';
import { bootVisible, closeBoot } from './shared/ui/loader/bootScreen.js';
import { useConfirm } from './shared/ui/ConfirmDialog.jsx';
import { forgetUnsavedChanges, hasUnsavedChanges, unsavedText } from './shared/forms/unsavedChanges.js';

const signedInScreens = new Set([
  'dashboard', 'profile-overview', 'profile-edit', 'career-goals',
  'cv-analysis', 'cv-builder', 'skill-map', 'skill', 'roadmap', 'learning-resources', 'resource-management', 'quiz-management', 'records-experiences',
  'records-educations', 'records-projects', 'records-cv', 'records-certificates', 'company', 'employer-home', 'employer-jobs', 'employer-candidates', 'admin-home', 'company-review', 'candidate-jobs', 'interview-practice', 'job-prep', 'skill-card', 'legal/privacy', 'legal/account-deletion'
]);

function screenFromUrl() {
  const screen = decodeURIComponent(window.location.pathname.replace(/^\//, ''));
  if (screen === 'privacy' || screen === 'account-deletion') return `legal/${screen}`;
  // Eski “Eksiklerim” adresi Becerilerim sayfasına taşındı.
  if (screen === 'skill-radar') return 'skill-map';
  return signedInScreens.has(screen) ? screen : 'dashboard';
}

function screenForRole(screen, role) {
  if (screen === 'legal/privacy' || screen === 'legal/account-deletion') return screen;
  if (role === 'isveren') return ['company', 'employer-home', 'employer-jobs', 'employer-candidates'].includes(screen) ? screen : 'employer-home';
  if (role === 'yonetici') return ['admin-home', 'company-review', 'resource-management', 'quiz-management'].includes(screen) ? screen : 'admin-home';
  return ['company', 'employer-home', 'employer-jobs', 'employer-candidates', 'admin-home', 'company-review', 'resource-management', 'quiz-management'].includes(screen) ? 'dashboard' : screen;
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
  const [visit, setVisit] = useState(0);
  const [selectedRoleId, setSelectedRoleId] = useState(() => window.sessionStorage.getItem('careerpath:selectedRoleId') || null);
  const [setupStatus, setSetupStatus] = useState(null);
  const [confirm, confirmDialog] = useConfirm();
  const shownUrl = useRef(window.location.href);

  /** Kaydedilmemiş değişiklik varsa sorar; çıkılabilirse true döner. */
  const mayLeave = useCallback(async () => {
    if (!hasUnsavedChanges()) return true;
    const { title, message, leave } = unsavedText();
    if (!await confirm(message, { title, confirmLabel: leave })) return false;
    forgetUnsavedChanges();
    return true;
  }, [confirm]);

  useEffect(() => {
    function warn(event) { if (hasUnsavedChanges()) event.preventDefault(); }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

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
      if (hasUnsavedChanges()) {
        // Tarayıcının geri düğmesi: önce aynı sayfada kalınır, onaylanırsa geri gidilir.
        window.history.pushState(null, '', shownUrl.current);
        mayLeave().then((leave) => { if (leave) window.history.back(); });
        return;
      }
      setSignedInScreen(screenFromUrl());
      setVisit((count) => count + 1);
      if (!session) {
        setScreen(window.location.pathname === '/privacy' ? 'legal/privacy' : window.location.pathname === '/account-deletion' ? 'legal/account-deletion' : 'login');
      }
    }

    window.addEventListener('popstate', syncScreen);
    return () => window.removeEventListener('popstate', syncScreen);
  }, [session, mayLeave]);

  useEffect(() => { shownUrl.current = window.location.href; });

  useEffect(() => {
    if (!session?.user?.role) return;
    const allowed = screenForRole(signedInScreen, session.user.role);
    if (allowed !== signedInScreen || window.location.pathname !== pathForScreen(allowed)) {
      window.history.replaceState(null, '', pathForScreen(allowed));
      setSignedInScreen(allowed);
    }
  }, [session?.user?.role, signedInScreen]);

  async function navigateSignedIn(nextScreen, query = '') {
    if (!signedInScreens.has(nextScreen) || !await mayLeave()) {
      return;
    }

    window.history.pushState(null, '', `${pathForScreen(nextScreen)}${query}`);
    setSignedInScreen(nextScreen);
    setVisit((count) => count + 1);
    window.scrollTo(0, 0);
  }

  const openCustomCareer = () => navigateSignedIn('skill-map', '?custom=1');
  const openSkill = (skill) => navigateSignedIn('skill', skillQuery(skill));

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
    if (!await mayLeave()) return;
    await logout();
    selectRole(null);
    window.history.replaceState(null, '', '/');
    setSignedInScreen('dashboard');
  }

  useEffect(() => {
    if (!ready || !session || window.location.pathname !== '/') return;
    const home = session.user?.role === 'isveren' ? 'employer-home' : session.user?.role === 'yonetici' ? 'admin-home' : 'dashboard';
    window.history.replaceState(null, '', `/${home}`);
    setSignedInScreen(home);
  }, [ready, session]);

  // Oturum ve adayın başlangıç bilgileri hazır olmadan hiçbir ekran çizilmez.
  const starting = !ready || (!recoveryToken && session?.user?.role === 'aday' && signedInScreen === 'dashboard' && setupStatus?.userId !== session.user.id);
  useEffect(() => { if (!starting) closeBoot(); }, [starting]);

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
    // Sayfa doğrudan /privacy adresinden açıldıysa ekran adı aynı kalır; adres değişince yine çizilmeli.
    setVisit((count) => count + 1);
  }

  // Giriş ekranları ve aday sayfaları yeni tasarımı kullanır; işveren ve yönetici ekranları aynı kalır.
  setCandidateDesign(!session || recoveryToken != null || (session.user?.role ?? 'aday') === 'aday');

  if (starting) {
    // İlk açılışta index.html içindeki açılış ekranı zaten görünür; girişten sonra aynı ekran buradan gösterilir.
    return bootVisible() ? null : <PathoraLoader variant="fullscreen" />;
  }

  if (recoveryToken) {
    return <PasswordResetScreen recoveryToken={recoveryToken} onBack={() => { setRecoveryToken(null); setScreen('login'); }} onDone={async () => { await logout(); setRecoveryToken(null); setNotice(i18n.t("Şifren güncellendi. Yeni şifrenle giriş yapabilirsin.")); setScreen('login'); }} />;
  }

  // The same legal screen serves signed-in and public visitors.
  const publicLegalPage = window.location.pathname === '/privacy' || window.location.pathname === '/account-deletion';
  if (!session && publicLegalPage) {
    return <div className="outer">
      <header className="head"><button type="button" onClick={() => handleNavigate('login')} aria-label="Pathora" className="mr-auto"><Brand /></button><LanguageSwitch /></header>
      <LegalScreen candidate kind={window.location.pathname === '/privacy' ? 'privacy' : 'deletion'} onNavigate={handleNavigate} />
    </div>;
  }

  if (session) {
    let page;
    const role = session.user?.role;
    if (role === 'aday' && signedInScreen === 'dashboard') {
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
      page = <LegalScreen candidate={role === 'aday'} kind={signedInScreen === 'legal/privacy' ? 'privacy' : 'deletion'} onNavigate={navigateSignedIn} />;
    } else if (role === 'isveren') {
      // Anahtar her gezinmede değişir: menüye yeniden basmak ekranı baştan ve güncel açar.
      page = activeScreen === 'employer-jobs'
        ? <EmployerJobsScreen key={visit} runAuthenticated={runAuthenticated} onOpenCompany={() => navigateSignedIn('company')} onOpenCandidates={(jobId) => navigateSignedIn('employer-candidates', `?job=${encodeURIComponent(jobId)}`)} />
        : activeScreen === 'employer-candidates'
          ? <EmployerCandidatesScreen key={visit} runAuthenticated={runAuthenticated} onOpenCriteria={(jobId) => navigateSignedIn('employer-jobs', `?criteria=${encodeURIComponent(jobId)}`)} />
          : activeScreen === 'company'
            ? <CompanyWorkspace runAuthenticated={runAuthenticated} />
            : <EmployerHomeScreen key={visit} runAuthenticated={runAuthenticated} onOpen={navigateSignedIn} />;
    } else if (role === 'yonetici') {
      page = activeScreen === 'resource-management'
        ? <ResourceManagementScreen key={visit} runAuthenticated={runAuthenticated} />
        : activeScreen === 'quiz-management'
          ? <QuizManagementScreen runAuthenticated={runAuthenticated} />
          : activeScreen === 'company-review'
            ? <CompanyReviewScreen key={visit} runAuthenticated={runAuthenticated} />
            : <AdminHomeScreen key={visit} runAuthenticated={runAuthenticated} onOpen={navigateSignedIn} />;
    } else if (signedInScreen === 'profile-edit') {
      page = <PersonalProfileScreen runAuthenticated={runAuthenticated} onBack={() => navigateSignedIn('profile-overview')} />;
    } else if (signedInScreen === 'career-goals') {
      page = <CareerGoalsScreen runAuthenticated={runAuthenticated} onTargetChanged={() => selectRole(null)} onProfile={() => navigateSignedIn('profile-overview')} />;
    } else if (signedInScreen.startsWith('records-')) {
      page = <ProfileRecordsScreen kind={signedInScreen.slice('records-'.length)} runAuthenticated={runAuthenticated} onBack={() => navigateSignedIn('profile-overview')} />;
    } else if (signedInScreen === 'cv-analysis') {
      page = <CvAnalysisScreen runAuthenticated={runAuthenticated} onOpenCvs={() => navigateSignedIn('records-cv')} />;
    } else if (signedInScreen === 'cv-builder') {
      page = <CvBuilderScreen runAuthenticated={runAuthenticated} onBack={() => navigateSignedIn('profile-overview')} />;
    } else if (signedInScreen === 'skill-map') {
      page = <SkillMapScreen key={window.location.search} runAuthenticated={runAuthenticated} roleId={selectedRoleId} onSelectRole={selectRole} onOpenSkill={openSkill} onOpenPlan={() => navigateSignedIn('roadmap', '#gorevler')} startCustom={new URLSearchParams(window.location.search).get('custom') === '1'} />;
    } else if (signedInScreen === 'skill') {
      page = <SkillScreen key={window.location.search} target={skillFromQuery(window.location.search)} runAuthenticated={runAuthenticated} selectedRoleId={selectedRoleId} onOpenSkill={openSkill} onOpenSkills={() => navigateSignedIn('skill-map')} onOpenPlan={() => navigateSignedIn('roadmap', '#gorevler')} onPrepare={(jobId) => navigateSignedIn('job-prep', `?job=${encodeURIComponent(jobId)}`)} />;
    } else if (signedInScreen === 'roadmap') {
      page = <RoadmapScreen runAuthenticated={runAuthenticated} selectedRoleId={selectedRoleId} onSelectRole={selectRole} onOpenSkills={() => navigateSignedIn('skill-map')} onOpenGoals={() => navigateSignedIn('career-goals')} onOpenSkill={openSkill} onOpenCustomCareer={openCustomCareer} />;
    } else if (signedInScreen === 'learning-resources') {
      page = <LearningResourcesScreen runAuthenticated={runAuthenticated} selectedRoleId={selectedRoleId} onOpenSkill={openSkill} onOpenSkills={() => navigateSignedIn('skill-map')} />;
    } else if (signedInScreen === 'candidate-jobs') {
      page = <CandidateJobsScreen runAuthenticated={runAuthenticated} onOpenCvs={() => navigateSignedIn('records-cv')} onOpenRoadmap={() => navigateSignedIn('roadmap')} onOpenResources={() => navigateSignedIn('learning-resources')} onPrepare={(jobId) => navigateSignedIn('job-prep', `?job=${encodeURIComponent(jobId)}`)} />;
    } else if (signedInScreen === 'job-prep') {
      page = <JobPrepScreen runAuthenticated={runAuthenticated} onOpenJobs={() => navigateSignedIn('candidate-jobs')} onOpenJob={(jobId) => navigateSignedIn('candidate-jobs', `?job=${encodeURIComponent(jobId)}`)} onPractice={(jobId) => navigateSignedIn('interview-practice', `?job=${encodeURIComponent(jobId)}`)} onOpenCvBuilder={() => navigateSignedIn('cv-builder')} onOpenCvAnalysis={() => navigateSignedIn('cv-analysis')} onOpenSkill={openSkill} />;
    } else if (signedInScreen === 'skill-card') {
      page = <SkillCardScreen runAuthenticated={runAuthenticated} onOpenRadar={() => navigateSignedIn('skill-map')} />;
    } else if (signedInScreen === 'interview-practice') {
      page = <InterviewPracticeScreen runAuthenticated={runAuthenticated} onOpenJobs={() => navigateSignedIn('candidate-jobs')} onOpenPrep={(jobId) => navigateSignedIn('job-prep', `?job=${encodeURIComponent(jobId)}`)} />;
    } else if (signedInScreen === 'profile-overview') {
      page = <ProfileOverviewScreen runAuthenticated={runAuthenticated} onEdit={() => navigateSignedIn('profile-edit')} onOpenGoals={() => navigateSignedIn('career-goals')} onOpenRecords={(kind) => navigateSignedIn(`records-${kind}`)} onOpenInterview={() => navigateSignedIn('interview-practice')} />;
    } else {
      page = <WelcomeDashboard user={session.user} runAuthenticated={runAuthenticated} selectedRoleId={selectedRoleId} onNavigate={navigateSignedIn} />;
    }

    return <AuthenticatedLayout screen={activeScreen} role={role} user={session.user} onNavigate={navigateSignedIn} onLogout={handleLogout} runAuthenticated={runAuthenticated}><ErrorBoundary key={activeScreen === 'skill' ? window.location.search : activeScreen}>{page}</ErrorBoundary>{confirmDialog}</AuthenticatedLayout>;
  }

  if (screen === 'register') {
    return <RegisterScreen onNavigate={handleNavigate} onRegister={handleRegister} isEmployer={isEmployer} onToggleEmployer={() => setIsEmployer((value) => !value)} />;
  }

  if (screen === 'forgot-password') {
    return <PasswordResetScreen onBack={() => setScreen('login')} />;
  }

  return <LoginScreen onNavigate={handleNavigate} onLogin={login} notice={notice} />;
}
