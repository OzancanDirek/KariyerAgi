import i18n from '../../../i18n.js';
import { fieldMessage } from '../../../shared/forms/validationMessages.js';
import { dateRangeProblems, isEmail, isHttpsUrl, isProfileUrl, parsePartialDate } from '../../../shared/forms/validationRules.js';

export const sectionDefinitions = [
  { id: 'summary', label: 'Hakkımda' },
  { id: 'experience', label: 'Deneyim' },
  { id: 'education', label: 'Eğitim' },
  { id: 'projects', label: 'Projeler' },
  { id: 'certificates', label: 'Sertifikalar' },
];

export const templateDefinitions = [
  { id: 'sade', name: 'Sade', description: 'Tek sütunlu, klasik ve okunabilir' },
  { id: 'modern', name: 'Modern', description: 'Renkli başlıklar ve belirgin bölüm ayrımı' },
];

function text(value) {
  return value == null ? '' : String(value).trim();
}

function item(id, title, subtitle, startDate, endDate, description, link = '') {
  return { id, title: text(title), subtitle: text(subtitle), startDate: text(startDate), endDate: text(endDate), description: text(description), link: text(link) };
}

const degreeLabels = { lise: 'Lise', onlisans: 'Ön lisans', lisans: 'Lisans', yuksek_lisans: 'Yüksek lisans', doktora: 'Doktora', diger: 'Diğer' };
const degreeLabel = (code) => (code && degreeLabels[code] ? i18n.t(degreeLabels[code]) : code);

export function createCvDraft({ person, career, experiences, educations, projects, certificates }) {
  return {
    template: 'sade',
    fullName: [person.firstName, person.lastName].filter(Boolean).join(' '),
    title: text(career.title || career.targetTitle),
    email: text(person.email),
    phone: text(person.phone),
    location: text(person.location),
    linkedIn: text(career.linkedInUrl),
    gitHub: text(career.gitHubUrl),
    portfolio: text(career.portfolioUrl),
    summary: text(career.summary),
    photoDataUrl: '',
    sections: sectionDefinitions.map(({ id }) => ({ id, visible: true })),
    experience: experiences.map((record) => item(record.id, record.position, [record.company, record.location].filter(Boolean).join(' · '), record.startDate, record.endDate, record.description)),
    education: educations.map((record) => item(record.id, record.institution, [degreeLabel(record.degree), record.fieldOfStudy].filter(Boolean).join(' · '), record.startDate, record.endDate, record.description)),
    projects: projects.map((record) => item(record.id, record.name, [record.role, ...(record.technologies || [])].filter(Boolean).join(' · '), record.startDate, record.endDate, record.description, record.projectUrl || record.codeUrl)),
    certificates: certificates.map((record) => item(record.id, record.name, record.issuer, record.issueDate, record.expiryDate, '', record.verificationUrl)),
  };
}

const textFields = ['fullName', 'title', 'email', 'phone', 'location', 'linkedIn', 'gitHub', 'portfolio', 'summary'];
const photoPattern = /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/;

function cleanEntries(value, fallback) {
  if (!Array.isArray(value)) {
    return fallback;
  }
  return value
    .filter((entry) => entry && typeof entry === 'object' && !Array.isArray(entry))
    .map((entry) => item(typeof entry.id === 'string' && entry.id ? entry.id : crypto.randomUUID(), entry.title, entry.subtitle, entry.startDate, entry.endDate, entry.description, entry.link));
}

export function normalizeSavedDraft(saved, fallback) {
  const content = saved?.content;
  if (!content || typeof content !== 'object' || Array.isArray(content) || !Array.isArray(content.sections)) {
    return fallback;
  }
  const sectionIds = sectionDefinitions.map((section) => section.id);
  const savedSections = content.sections
    .filter((section) => section && sectionIds.includes(section.id))
    .filter((section, index, all) => all.findIndex((other) => other.id === section.id) === index)
    .map((section) => ({ id: section.id, visible: section.visible !== false }));
  const missingSections = sectionIds.filter((id) => !savedSections.some((section) => section.id === id));
  const texts = Object.fromEntries(textFields.map((name) => [name, content[name] == null ? fallback[name] : text(content[name])]));
  return {
    ...fallback,
    ...texts,
    photoDataUrl: typeof content.photoDataUrl === 'string' && photoPattern.test(content.photoDataUrl) ? content.photoDataUrl : '',
    template: templateDefinitions.some((template) => template.id === saved.template) ? saved.template : 'sade',
    sections: [...savedSections, ...missingSections.map((id) => ({ id, visible: true }))],
    experience: cleanEntries(content.experience, fallback.experience),
    education: cleanEntries(content.education, fallback.education),
    projects: cleanEntries(content.projects, fallback.projects),
    certificates: cleanEntries(content.certificates, fallback.certificates),
  };
}

export const cvLimits = { name: 100, short: 150, summary: 2000, entryTitle: 200, entryText: 2000, link: 300 };

// Bitiş tarihinin bugünden en fazla kaç yıl sonra olabileceği (API'deki sınırlarla aynı).
export const endYearsAhead = { experience: 0, projects: 0, education: 10, certificates: 50 };

const personalFields = ['fullName', 'email', 'linkedIn', 'gitHub', 'portfolio'];

/** Hata anahtarının ait olduğu adım. Kayıt hataları "bölüm.kayıt.alan" biçimindedir. */
export function stepOfError(key) {
  if (personalFields.includes(key)) return 'personal';
  const section = key.split('.')[0];
  return section === 'certificates' || section === 'projects' ? 'extras' : section;
}

/** CV'deki bütün hatalar: { alan: { code, message } }. Gizlenen bölümler denetlenmez. */
export function validateCvDraft(draft) {
  const errors = {};
  const add = (key, code) => { errors[key] = { code, message: fieldMessage(code) }; };
  if (!text(draft.fullName)) add('fullName', 'required');
  if (text(draft.email) && !isEmail(draft.email)) add('email', 'email');
  if (text(draft.linkedIn) && !isProfileUrl(draft.linkedIn, 'linkedin.com')) add('linkedIn', 'linkedIn');
  if (text(draft.gitHub) && !isProfileUrl(draft.gitHub, 'github.com')) add('gitHub', 'gitHub');
  if (text(draft.portfolio) && !isHttpsUrl(draft.portfolio)) add('portfolio', 'url');
  for (const { id } of sectionDefinitions.filter((section) => section.id !== 'summary')) {
    if (draft.sections.find((section) => section.id === id)?.visible === false) continue;
    for (const entry of draft[id] || []) {
      const key = `${id}.${entry.id}`;
      if (!text(entry.title)) add(`${key}.title`, 'required');
      const dates = dateRangeProblems(entry.startDate, entry.endDate, { endYearsAhead: endYearsAhead[id] });
      if (dates.start) add(`${key}.startDate`, id === 'certificates' && dates.start === 'startInFuture' ? 'issueInFuture' : dates.start);
      if (dates.end) add(`${key}.endDate`, dates.end);
      if (text(entry.link) && !isHttpsUrl(entry.link)) add(`${key}.link`, 'url');
    }
  }
  return errors;
}

// Yalnız yıl seçildiyse yıl yazılır; yılı seçilmemiş (eksik) tarih gösterilmez.
export function formatCvDate(value) {
  const { year, month } = parsePartialDate(value);
  if (!year) return '';
  if (!month) return String(year);
  return new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-US' : 'tr-TR', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1));
}

export function formatCvPeriod(entry, sectionId = '') {
  const start = formatCvDate(entry.startDate);
  const end = formatCvDate(entry.endDate);
  if (sectionId === 'certificates') {
    if (start && end) {
      return `${start} – ${end}`;
    }
    if (start) {
      return `${i18n.t('Veriliş:')} ${start}`;
    }
    return end ? `${i18n.t('Geçerlilik:')} ${end}` : '';
  }
  if (!start) {
    return end;
  }
  return `${start} – ${end || i18n.t('Devam ediyor')}`;
}
