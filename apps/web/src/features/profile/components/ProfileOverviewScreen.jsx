import { roleTitle } from '../../../shared/i18n/catalogName.js';
import i18n from '../../../i18n.js';
import { useEffect, useState } from 'react';
import { ArrowRight, Mail, MapPin, Pencil, Phone } from 'lucide-react';
import { profileApi } from '../api/profileApi.js';
import { careerProfileApi } from '../api/careerProfileApi.js';
import { ExperienceManager } from './ExperienceManager.jsx';
import { EducationManager } from './EducationManager.jsx';
import { CertificateManager } from './CertificateManager.jsx';
import { ProjectManager } from './ProjectManager.jsx';
import { CvManager } from './CvManager.jsx';
import { PROFILE_OVERVIEW_LIMIT } from './profileRecordPreview.js';
import { useProfilePhoto } from '../hooks/useProfilePhoto.js';
import { skillsApi } from '../../skills/skillsApi.js';

function Contact({ icon: Icon, children }) {
  if (!children) {
    return null;
  }

  return <span className="inline-flex items-center gap-1.5"><Icon size={15} aria-hidden="true" />{children}</span>;
}

export function ProfileOverviewScreen({ runAuthenticated, onEdit, onOpenGoals, onOpenRecords, onOpenInterview }) {
  const [personal, setPersonal] = useState(null);
  const [career, setCareer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [verifiedTests, setVerifiedTests] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadProfiles() {
      try {
        const person = await runAuthenticated(profileApi.getProfile);
        if (active) {
          setPersonal(person);
        }
        try {
          const candidate = await runAuthenticated(careerProfileApi.getCareerProfile);
          if (active) {
            setCareer(candidate);
          }
        } catch (failure) {
          if (active && failure.code !== 'CAR-001') {
            setError(failure.message);
          }
        }
      } catch (failure) {
        if (active) {
          setError(failure.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfiles();
    runAuthenticated((token) => skillsApi.quizAttempts(token)).then((items) => {
      if (active) setVerifiedTests(items.filter((item) => item.gecti_mi && item.sinav_turu === 'skill_gate').length);
    }).catch((failure) => { if (active) setError(failure.message); });
    return () => {
      active = false;
    };
  }, []);

  const firstName = personal?.firstName || '';
  const lastName = personal?.lastName || '';
  const initials = `${firstName[0] || ''}${lastName[0] || ''}`.toLocaleUpperCase('tr-TR') || 'CP';
  const photoSource = useProfilePhoto(personal, runAuthenticated);

  const toc = [
    ['ozet', i18n.t("Kariyer Özeti")],
    ['deneyim', i18n.t("İş & Staj Deneyimleri")],
    ['egitim', i18n.t("Eğitim Geçmişi")],
    ['projeler', i18n.t("Projeler & Portfolyo")],
    ['sertifikalar', i18n.t("Sertifikalar")],
    ['cv', i18n.t("CV Yönetimi")],
    ['hedefler', i18n.t("Kariyer Hedefleri")],
  ];
  const linkClass = 'border-b-2 border-ink text-sm font-semibold text-ink hover:border-accent';

  return (
    <div className="page-in text-ink">
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-14">
        {loading && <p role="status" className="py-8 text-sm text-muted">{i18n.t("Profil bilgilerin yükleniyor...")}</p>}
        {error && <p role="alert" className="rounded-md border border-danger/40 bg-danger-bg px-5 py-4 text-sm text-danger">{error}</p>}

        {personal && !loading && <div className="grid gap-12 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-16">
          <aside className="lg:sticky lg:top-8 lg:self-start">
            <div className="flex h-32 w-32 items-center justify-center overflow-hidden rounded-md bg-ink font-display text-4xl font-semibold text-white">
              {photoSource ? <img src={photoSource} alt={i18n.t("Profil fotoğrafı")} className="h-full w-full object-cover" /> : initials}
            </div>
            <h1 className="mt-6 break-words text-4xl font-semibold leading-tight text-ink">{`${firstName} ${lastName}`.trim() || 'Profilim'}</h1>
            <p className="mt-2 text-lg font-medium text-link">{career?.title || i18n.t("Henüz unvan eklenmedi")}</p>
            <div className="mt-5 flex flex-col gap-2 text-sm text-muted">
              <Contact icon={MapPin}>{personal.location}</Contact>
              <Contact icon={Mail}><span className="break-all">{personal.email}</span></Contact>
              <Contact icon={Phone}>{personal.phone}</Contact>
            </div>
            <button type="button" onClick={onEdit} className="mt-6 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-hover"><Pencil size={16} />{i18n.t("Bilgileri Düzenle")}</button>
            <nav className="mt-10 hidden border-t border-line pt-5 lg:block" aria-label={i18n.t("Kariyer Profilim")}>
              <ul className="space-y-1">{toc.map(([id, label]) => <li key={id}><a href={`#${id}`} className="block rounded-md px-2 py-1.5 text-sm text-muted hover:bg-wash hover:text-ink">{label}</a></li>)}</ul>
            </nav>
          </aside>

          <div className="min-w-0 max-w-4xl space-y-14">
            <section id="ozet" aria-labelledby="ozet-baslik" className="scroll-mt-8">
              <h2 id="ozet-baslik" className="border-t-2 border-ink pt-4 font-display text-xl font-semibold text-ink">{i18n.t("Kariyer Özeti")}</h2>
              <p className="mt-5 max-w-[62ch] text-lg leading-8 text-ink">{career?.summary || i18n.t("Henüz kariyer özeti eklenmedi. Bilgileri Düzenle bölümünden kendini anlatabilirsin.")}</p>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
                <span className="text-sm font-semibold text-ok">✓ {verifiedTests} {i18n.language === 'en' ? 'verified skill tests' : 'doğrulanan beceri testi'}</span>
                <button type="button" onClick={() => onOpenRecords('cv')} className={linkClass}>{i18n.language === 'en' ? 'My CVs' : 'CV’lerim'}</button>
                <button type="button" onClick={onOpenGoals} className={linkClass}>{i18n.language === 'en' ? 'Career goals' : 'Kariyer hedeflerim'}</button>
                {onOpenInterview && <button type="button" onClick={onOpenInterview} className={linkClass}>{i18n.language === 'en' ? 'Interview practice' : 'Mülakata hazırlık'}</button>}
              </div>
            </section>

            <section id="deneyim" className="scroll-mt-8"><ExperienceManager heading={i18n.t("İş & Staj Deneyimleri")} runAuthenticated={runAuthenticated} previewLimit={PROFILE_OVERVIEW_LIMIT} onShowAll={() => onOpenRecords('experiences')} /></section>
            <section id="egitim" className="scroll-mt-8"><EducationManager heading={i18n.t("Eğitim Geçmişi")} runAuthenticated={runAuthenticated} previewLimit={PROFILE_OVERVIEW_LIMIT} onShowAll={() => onOpenRecords('educations')} /></section>
            <section id="projeler" className="scroll-mt-8"><ProjectManager heading={i18n.t("Projeler & Portfolyo")} runAuthenticated={runAuthenticated} previewLimit={PROFILE_OVERVIEW_LIMIT} onShowAll={() => onOpenRecords('projects')} />{career?.portfolioUrl && <a href={career.portfolioUrl} target="_blank" rel="noreferrer" className={`mt-5 inline-flex items-center gap-1.5 ${linkClass}`}>{i18n.t("Portfolyomu aç")} <ArrowRight size={15} /></a>}</section>
            <section id="sertifikalar" className="scroll-mt-8"><CertificateManager heading={i18n.t("Sertifikalar")} runAuthenticated={runAuthenticated} previewLimit={PROFILE_OVERVIEW_LIMIT} onShowAll={() => onOpenRecords('certificates')} /></section>
            <section id="cv" className="scroll-mt-8"><CvManager heading={i18n.t("CV Yönetimi")} runAuthenticated={runAuthenticated} previewLimit={PROFILE_OVERVIEW_LIMIT} onShowAll={() => onOpenRecords('cv')} /></section>

            <section id="hedefler" aria-labelledby="hedefler-baslik" className="scroll-mt-8">
              <h2 id="hedefler-baslik" className="border-t-2 border-ink pt-4 font-display text-xl font-semibold text-ink">{i18n.t("Kariyer Hedefleri")}</h2>
              <dl className="mt-5 grid gap-6 sm:grid-cols-2">
                <div><dt className="text-sm text-muted">{i18n.t("Hedef unvan")}</dt><dd className="mt-1 text-lg font-semibold text-ink">{roleTitle(career?.targetTitle) || i18n.t("Henüz belirlenmedi")}</dd></div>
                <div><dt className="text-sm text-muted">{i18n.t("Hedef sektör")}</dt><dd className="mt-1 text-lg font-semibold text-ink">{career?.targetIndustry || i18n.t("Henüz belirlenmedi")}</dd></div>
              </dl>
              <button type="button" onClick={onOpenGoals} className={`mt-6 inline-flex items-center gap-1.5 ${linkClass}`}>{i18n.t("Tüm hedeflerimi gör")} <ArrowRight size={15} /></button>
            </section>
          </div>
        </div>}
      </main>
    </div>
  );
}
