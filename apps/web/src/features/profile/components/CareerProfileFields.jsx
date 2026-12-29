import i18n from '../../../i18n.js';
import { FieldError } from '../../../shared/forms/ValidatedForm.jsx';
import { fieldMessages } from '../../../shared/forms/validationMessages.js';
import { isProfileUrl } from '../../../shared/forms/validationRules.js';

/** LinkedIn ve GitHub alanları yalnız kendi sitelerinin adresini kabul eder. */
export function careerLinkProblems(form) {
  return fieldMessages({
    linkedInUrl: form.linkedInUrl.trim() && !isProfileUrl(form.linkedInUrl, 'linkedin.com') && 'linkedIn',
    gitHubUrl: form.gitHubUrl.trim() && !isProfileUrl(form.gitHubUrl, 'github.com') && 'gitHub',
  });
}

export const initialCareerForm = {
  title: '', summary: '', experienceLevel: '', linkedInUrl: '', gitHubUrl: '', portfolioUrl: '',
  targetTitle: '', targetIndustry: '', workModels: [], preferredLocationsText: '',
  targetSeniority: '', careerNotes: '', visibility: 'basvurulanlar',
};
const levelOptions = [
  ['stajyer', 'Stajyer'], ['baslangic', 'Başlangıç'], ['orta', 'Orta (Mid-level)'],
  ['kidemli', 'Kıdemli'], ['lider', 'Lider'],
];

export function careerToForm(profile) {
  return {
    title: profile.title || '',
    summary: profile.summary || '',
    experienceLevel: profile.experienceLevel || '',
    linkedInUrl: profile.linkedInUrl || '',
    gitHubUrl: profile.gitHubUrl || '',
    portfolioUrl: profile.portfolioUrl || '',
    targetTitle: profile.targetTitle || '',
    targetIndustry: profile.targetIndustry || '',
    workModels: profile.workModels || [],
    preferredLocationsText: (profile.preferredLocations || []).join(', '),
    targetSeniority: profile.targetSeniority || '',
    careerNotes: profile.careerNotes || '',
    visibility: profile.visibility || 'basvurulanlar',
  };
}

export function careerToPayload(form) {
  return {
    title: form.title,
    summary: form.summary,
    experienceLevel: form.experienceLevel || null,
    linkedInUrl: form.linkedInUrl,
    gitHubUrl: form.gitHubUrl,
    portfolioUrl: form.portfolioUrl,
    targetTitle: form.targetTitle,
    targetIndustry: form.targetIndustry,
    workModels: form.workModels,
    preferredLocations: form.preferredLocationsText.split(',').map((item) => item.trim()).filter(Boolean),
    targetSeniority: form.targetSeniority || null,
    careerNotes: form.careerNotes,
    visibility: form.visibility,
  };
}

export function CareerProfileFields({ form, updateField }) {
  return (
    <section className="stack g18">
        <div className="stack g18">
          <h3>{i18n.t("Kendini anlat")}</h3>
          <p className="sub sm">{i18n.t("Unvanın ve kısa özetin profilinin ilk izlenimini oluşturur.")}</p>
          <div className="two">
            <label className="f">{i18n.t("Güncel unvan")}<input name="title" value={form.title} maxLength={150} placeholder={i18n.t("Örn. Yazılım geliştirici")} onChange={(event) => updateField('title', event.target.value)} /><FieldError name="title" /></label>
            <label className="f">{i18n.t("Deneyim seviyesi")}<select name="experienceLevel" value={form.experienceLevel} onChange={(event) => updateField('experienceLevel', event.target.value)}><option value="">{i18n.t("Seçiniz")}</option>{levelOptions.map(([value, label]) => <option key={value} value={value}>{i18n.t(label)}</option>)}</select><FieldError name="experienceLevel" /></label>
          </div>
          <label className="f">{i18n.t("Hakkımda")}<textarea name="summary" value={form.summary} maxLength={2000} placeholder={i18n.t("Becerilerini, deneyimlerini ve ilgilendiğin alanları anlat...")} onChange={(event) => updateField('summary', event.target.value)} /><FieldError name="summary" /><span className="hint">{form.summary.length}/2000</span></label>
        </div>

        <div className="stack g18">
          <h3>{i18n.t("Bağlantılar ve görünürlük")}</h3>
          <div className="two">
            <label className="f">{i18n.t("LinkedIn")}<input name="linkedInUrl" type="text" inputMode="url" value={form.linkedInUrl} maxLength={300} placeholder="https://linkedin.com/in/..." onChange={(event) => updateField('linkedInUrl', event.target.value)} /><FieldError name="linkedInUrl" /></label>
            <label className="f">{i18n.t("GitHub")}<input name="gitHubUrl" type="text" inputMode="url" value={form.gitHubUrl} maxLength={300} placeholder="https://github.com/..." onChange={(event) => updateField('gitHubUrl', event.target.value)} /><FieldError name="gitHubUrl" /></label>
            <label className="f">{i18n.t("Portfolyo")}<input name="portfolioUrl" type="url" value={form.portfolioUrl} maxLength={300} placeholder="https://..." onChange={(event) => updateField('portfolioUrl', event.target.value)} /><FieldError name="portfolioUrl" /></label>
            <label className="f">{i18n.t("Profil görünürlüğü")}<select name="visibility" value={form.visibility} onChange={(event) => updateField('visibility', event.target.value)}><option value="gizli">{i18n.t("Gizli")}</option><option value="basvurulanlar">{i18n.t("Başvurulan ilanlar")}</option><option value="herkese_acik">{i18n.t("Herkese açık")}</option></select><FieldError name="visibility" /></label>
          </div>
          <p className="hint">{i18n.t("Görünürlük tercihin kaydedilir.")}</p>
        </div>

    </section>
  );
}
