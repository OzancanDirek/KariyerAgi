import i18n from '../../../i18n.js';
import { ArrowLeft } from 'lucide-react';
import { ExperienceManager } from './ExperienceManager.jsx';
import { EducationManager } from './EducationManager.jsx';
import { CertificateManager } from './CertificateManager.jsx';
import { ProjectManager } from './ProjectManager.jsx';
import { CvManager } from './CvManager.jsx';

const pages = {
  experiences: { title: 'İş ve Staj Deneyimlerim', description: 'Tüm deneyimlerini buradan yönetebilirsin.', component: ExperienceManager },
  educations: { title: 'Eğitim Geçmişim', description: 'Okullarını ve eğitim bilgilerini burada görebilirsin.', component: EducationManager },
  cv: { title: 'CV Dosyalarım', description: 'CV dosyalarını yükle, indir ve birincil CV’ni seç.', component: CvManager },
  projects: { title: 'Projelerim', description: 'Tüm projelerini ve portfolyo bağlantılarını yönet.', component: ProjectManager },
  certificates: { title: 'Sertifikalarım', description: 'Sertifikalarını ve yüklediğin belgeleri burada yönetebilirsin.', component: CertificateManager },
};

export function ProfileRecordsScreen({ kind, runAuthenticated, onBack }) {
  const page = pages[kind];
  if (!page) {
    return null;
  }
  const Manager = page.component;

  return <div className="page-in px-5 py-8 text-ink sm:px-8">
    <main className="mx-auto max-w-5xl">
      {kind !== 'cv' && <button type="button" onClick={onBack} className="inline-flex items-center gap-2 rounded-md px-2 py-2 text-sm font-semibold text-link hover:bg-wash"><ArrowLeft size={17} />{i18n.t("Kariyer profilime dön")}</button>}
      <div className="mt-6">
        <h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{i18n.t(page.title)}</h1>
        <p className="mt-3 max-w-[56ch] text-base leading-7 text-muted">{i18n.t(page.description)}</p>
      </div>
      <div className="mt-8"><Manager runAuthenticated={runAuthenticated} /></div>
    </main>
  </div>;
}
