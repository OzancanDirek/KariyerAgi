import { PathoraLoader } from '../../../shared/ui/loader/PathoraLoader.jsx';
import { roleTitle } from '../../../shared/i18n/catalogName.js';
import i18n from '../../../i18n.js';
import { useEffect, useState } from 'react';
import { Ic } from '../../../design/icons.jsx';
import { More } from '../../../design/ui.jsx';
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

function Contact({ icon, children }) {
  return children ? <span><Ic n={icon} /><span className="brk">{children}</span></span> : null;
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

  const en = i18n.language === 'en';
  const all = (kind) => ({ runAuthenticated, previewLimit: PROFILE_OVERVIEW_LIMIT, onShowAll: () => onOpenRecords(kind) });

  return <main className="in">
    {loading && <PathoraLoader message={i18n.t('Profilin yükleniyor…')} />}
    {error && <p role="alert" className="msg bad mb-4">{error}</p>}

    {personal && !loading && <div className="prof">
      <aside className="stack g18">
        <section className="card on stack g18">
          <span className="av xl photo">{photoSource ? <img src={photoSource} alt={i18n.t('Profil fotoğrafı')} /> : initials}</span>
          <div><h1 className="brk">{`${firstName} ${lastName}`.trim() || i18n.t('Profilim')}</h1><p className="sub brk">{career?.title || i18n.t('Henüz unvan eklenmedi')}</p></div>
          <div className="meta col"><Contact icon="pin">{personal.location}</Contact><Contact icon="mail">{personal.email}</Contact><Contact icon="phone">{personal.phone}</Contact></div>
          <button type="button" onClick={onEdit} className="btn a">{i18n.t('Bilgileri Düzenle')}</button>
        </section>
        <nav className="toc" aria-label={i18n.t('Kariyer Profilim')}>{toc.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}</nav>
      </aside>

      <div className="stack g18">
        <section id="ozet" aria-labelledby="ozet-baslik" className="card stack">
          <h2 id="ozet-baslik">{i18n.t('Kariyer Özeti')}</h2>
          <p className="brk">{career?.summary || i18n.t('Henüz kariyer özeti eklenmedi. Bilgileri Düzenle bölümünden kendini anlatabilirsin.')}</p>
          <div className="row wrap"><span className="tag ok"><Ic n="ok" s={14} />{verifiedTests} {en ? 'verified skill tests' : 'doğrulanan beceri testi'}</span>
            <button type="button" onClick={() => onOpenRecords('cv')} className="btn g sm">{en ? 'My CVs' : 'CV’lerim'}</button>
            <button type="button" onClick={onOpenGoals} className="btn g sm">{en ? 'Career goals' : 'Kariyer hedeflerim'}</button>
            {onOpenInterview && <button type="button" onClick={onOpenInterview} className="btn g sm">{en ? 'Interview practice' : 'Mülakata hazırlık'}</button>}</div>
        </section>
        <section id="deneyim" className="card"><ExperienceManager heading={i18n.t('İş & Staj Deneyimleri')} {...all('experiences')} /></section>
        <section id="egitim" className="card"><EducationManager heading={i18n.t('Eğitim Geçmişi')} {...all('educations')} /></section>
        <section id="projeler" className="card"><ProjectManager heading={i18n.t('Projeler & Portfolyo')} {...all('projects')} />{career?.portfolioUrl && <p className="sec1"><a href={career.portfolioUrl} target="_blank" rel="noreferrer" className="lk sm">{i18n.t('Portfolyomu aç')}<Ic n="link" s={16} /></a></p>}</section>
        <section id="sertifikalar" className="card"><CertificateManager heading={i18n.t('Sertifikalar')} {...all('certificates')} /></section>
        <section id="cv" className="card"><CvManager heading={i18n.t('CV Yönetimi')} {...all('cv')} /></section>
        <section id="hedefler" aria-labelledby="hedefler-baslik" className="card">
          <h2 id="hedefler-baslik">{i18n.t('Kariyer Hedefleri')}</h2>
          <dl className="list kv sec1"><div><dt>{i18n.t('Hedef unvan')}</dt><dd>{roleTitle(career?.targetTitle) || i18n.t('Henüz belirlenmedi')}</dd></div><div><dt>{i18n.t('Hedef sektör')}</dt><dd>{career?.targetIndustry || i18n.t('Henüz belirlenmedi')}</dd></div></dl>
          <p className="sec1"><More onClick={onOpenGoals}>{i18n.t('Tüm hedeflerimi gör')}</More></p>
        </section>
      </div>
    </div>}
  </main>;
}
