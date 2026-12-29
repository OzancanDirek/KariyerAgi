import i18n from '../../../i18n.js';
import { Back, Head } from '../../../design/ui.jsx';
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

  return <main className="in">
    {kind !== 'cv' && <Back onClick={onBack}>{i18n.t('Kariyer profilime dön')}</Back>}
    <Head title={i18n.t(page.title)} text={i18n.t(page.description)} />
    {kind === 'cv' ? <Manager runAuthenticated={runAuthenticated} /> : <section className="card narrow"><Manager runAuthenticated={runAuthenticated} /></section>}
  </main>;
}
