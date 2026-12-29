import i18n from '../../../i18n.js';
import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, ChevronDown, Eye, FileDown, Plus, RotateCcw, Save, Sparkles, Trash2, TriangleAlert } from 'lucide-react';
import { profileApi } from '../../profile/api/profileApi.js';
import { careerProfileApi } from '../../profile/api/careerProfileApi.js';
import { experienceApi } from '../../profile/api/experienceApi.js';
import { educationApi } from '../../profile/api/educationApi.js';
import { projectApi } from '../../profile/api/projectApi.js';
import { certificateApi } from '../../profile/api/certificateApi.js';
import { cvDraftApi } from '../api/cvDraftApi.js';
import { request } from '../../../shared/api/request.js';
import { CvDocument } from './CvDocument.jsx';
import { useConfirm } from '../../../shared/ui/ConfirmDialog.jsx';
import { prepareCvPhoto } from './prepareCvPhoto.js';
import { createCvDraft, cvLimits, endYearsAhead, normalizeSavedDraft, sectionDefinitions, stepOfError, templateDefinitions, validateCvDraft } from './cvBuilderData.js';
import { parsePartialDate } from '../../../shared/forms/validationRules.js';
import { fieldMessage } from '../../../shared/forms/validationMessages.js';
import { revealControl } from '../../../shared/forms/ValidatedForm.jsx';
import './cvBuilder.css';

// Bu ekran her yaştan kullanıcı için adım adım ilerleyen bir sihirbazdır:
// büyük yazı, tek ekranda tek iş, her alanın altında örnek ve açık "Geri / İleri" düğmeleri.

const L = (tr, en) => (i18n.language === 'en' ? en : tr);

const inputClass = 'mt-2 min-h-12 w-full rounded-md border border-line-strong bg-surface px-4 py-2.5 text-lg text-ink outline-none focus:border-ink focus:ring-2 focus:ring-ink/30';
const primaryBtn = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-white hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-50';
const outlineBtn = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface px-5 text-base font-semibold text-ink hover:bg-wash disabled:opacity-50';

const steps = [
  { id: 'personal', tr: 'Kişisel bilgiler', en: 'Your details' },
  { id: 'summary', tr: 'Kendini tanıt', en: 'About you' },
  { id: 'experience', tr: 'İş deneyimi', en: 'Work experience' },
  { id: 'education', tr: 'Eğitim', en: 'Education' },
  { id: 'extras', tr: 'Sertifika ve projeler', en: 'Certificates and projects' },
  { id: 'finish', tr: 'Görünüm ve indir', en: 'Design and download' },
];

const stepHelp = {
  personal: ['Bu bilgiler CV’nin en üstünde görünür. Profilinden otomatik geldi, yalnızca kontrol et.', 'These appear at the top of your CV. They came from your profile, just check them.'],
  summary: ['İşverene kendini 2–4 cümleyle anlat: ne iş yaparsın, nelerde iyisin, ne arıyorsun?', 'Describe yourself in 2–4 sentences: what you do, what you are good at, what you are looking for.'],
  experience: ['Çalıştığın yerleri yaz. En yeni iş en üstte olsun. Hiç çalışmadıysan bu adımı atlayabilirsin.', 'Add the places you have worked, newest first. If you have none, you can skip this step.'],
  education: ['Okuduğun okulları yaz. Genelde en son bitirdiğin okul yeterlidir.', 'Add the schools you attended. Usually your most recent one is enough.'],
  extras: ['Aldığın belgeler, kurslar ve yaptığın projeler. Hepsi isteğe bağlı.', 'Certificates, courses and projects. All optional.'],
  finish: ['CV’nin görünüşünü seç, kaydet ve bilgisayarına PDF olarak indir.', 'Pick a look, save it and download it as a PDF.'],
};

const entryText = {
  experience: {
    one: ['İş', 'Job'], add: ['Bir iş daha ekle', 'Add another job'], empty: ['Henüz iş eklenmedi.', 'No jobs added yet.'],
    title: ['Görev / pozisyon', 'Job title'], titleEx: ['Örn. Satış danışmanı', 'e.g. Sales assistant'],
    subtitle: ['Çalıştığın yer', 'Employer'], subtitleEx: ['Örn. ABC Market · İzmir', 'e.g. ABC Market · London'],
    start: ['Başladığın tarih', 'Start date'], end: ['Ayrıldığın tarih', 'End date'], ongoing: ['Hâlâ burada çalışıyorum', 'I still work here'],
    description: ['Ne iş yaptın? (isteğe bağlı)', 'What did you do? (optional)'],
  },
  education: {
    one: ['Okul', 'School'], add: ['Bir okul daha ekle', 'Add another school'], empty: ['Henüz okul eklenmedi.', 'No schools added yet.'],
    title: ['Okul adı', 'School name'], titleEx: ['Örn. Ankara Üniversitesi', 'e.g. University of Leeds'],
    subtitle: ['Bölüm ve derece', 'Degree and subject'], subtitleEx: ['Örn. Lisans · İşletme', 'e.g. Bachelor’s · Business'],
    start: ['Başlangıç', 'Start'], end: ['Mezuniyet', 'Graduation'], ongoing: ['Hâlâ okuyorum', 'I am still studying'],
    description: ['Not veya açıklama (isteğe bağlı)', 'Notes (optional)'],
  },
  certificates: {
    one: ['Sertifika', 'Certificate'], add: ['Sertifika ekle', 'Add a certificate'], empty: ['Henüz sertifika eklenmedi.', 'No certificates added yet.'],
    title: ['Sertifika / belge adı', 'Certificate name'], titleEx: ['Örn. İlk yardım sertifikası', 'e.g. First aid certificate'],
    subtitle: ['Veren kurum', 'Issued by'], subtitleEx: ['Örn. Kızılay', 'e.g. Red Cross'],
    start: ['Alındığı tarih', 'Issue date'], end: ['Geçerlilik bitişi (varsa)', 'Expiry date (if any)'],
    link: ['Sertifika bağlantısı (isteğe bağlı)', 'Certificate link (optional)'],
    linkHint: ['Sertifikayı gösteren sayfanın adresi. Pathora bu bağlantıyı doğrulamaz, olduğu gibi gösterir.', 'The page that shows your certificate. Pathora does not verify this link; it is shown as you entered it.'],
  },
  projects: {
    one: ['Proje', 'Project'], add: ['Proje ekle', 'Add a project'], empty: ['Henüz proje eklenmedi.', 'No projects added yet.'],
    title: ['Proje adı', 'Project name'], titleEx: ['Örn. Mahalle kütüphanesi web sitesi', 'e.g. Local library website'],
    subtitle: ['Rolün ve kullandığın araçlar', 'Your role and tools'], subtitleEx: ['Örn. Tasarımcı · Canva', 'e.g. Designer · Canva'],
    start: ['Başlangıç', 'Start'], end: ['Bitiş', 'End'], ongoing: ['Devam ediyor', 'Still ongoing'],
    description: ['Kısa açıklama (isteğe bağlı)', 'Short description (optional)'],
    link: ['Bağlantı (isteğe bağlı)', 'Link (optional)'],
  },
};

const pick = (pair) => L(pair[0], pair[1]);
const stepOf = (key) => (key === 'draftName' ? 'finish' : stepOfError(key));

const errorId = (name) => `cv-error-${name}`;

function ErrorText({ name, error }) {
  return error ? <p id={errorId(name)} role="alert" className="mt-1.5 text-base font-semibold text-danger">{error.message}</p> : null;
}

function Field({ label, name, error, hint, value, onChange, multiline = false, type = 'text', maxLength = cvLimits.short, placeholder }) {
  const shared = { value: value || '', maxLength, placeholder, onChange: (event) => onChange(event.target.value), 'data-cv-field': name, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? errorId(name) : undefined };
  return <div>
    <label className="block text-base font-semibold text-ink">{label}
      {multiline
        ? <textarea className={`${inputClass} min-h-36 resize-y font-normal leading-7`} {...shared} />
        : <input className={`${inputClass} font-normal`} type={type} {...shared} />}
      {hint && !error && <span className="mt-1.5 block text-sm font-normal text-muted">{hint}</span>}
    </label>
    <ErrorText name={name} error={error} />
  </div>;
}

// Gün seçtirmeden ay ve yıl soran tarih seçici. Yalnız yıl da yeterlidir.
// Değer "YYYY-MM-01", yalnız yıl seçildiyse "YYYY", yalnız ay seçildiyse (eksik) "-MM" olarak saklanır.
function MonthYearField({ label, name, error, value, onChange, yearsAhead = 0 }) {
  const parsed = parsePartialDate(value);
  const month = parsed.month ? String(parsed.month).padStart(2, '0') : '';
  const year = parsed.year ? String(parsed.year) : '';
  const now = new Date();
  const lastYear = now.getFullYear() + Math.min(yearsAhead, 20);
  const monthNames = Array.from({ length: 12 }, (_, index) => new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-US' : 'tr-TR', { month: 'long' }).format(new Date(2020, index, 1)));
  const years = Array.from({ length: lastYear - 1950 + 1 }, (_, index) => String(lastYear - index));
  // Eski kayıtlarda sınır dışı bir yıl varsa görünür kalır ki kullanıcı neyi düzelteceğini görsün.
  if (year && !years.includes(year)) years.unshift(year);
  function change(nextMonth, nextYear) {
    onChange(nextYear ? (nextMonth ? `${nextYear}-${nextMonth}-01` : nextYear) : nextMonth ? `-${nextMonth}` : '');
  }
  const select = `${inputClass} font-normal`;
  const aria = { 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? errorId(name) : undefined };
  return <fieldset>
    <legend className="text-base font-semibold text-ink">{label}</legend>
    <div className="grid grid-cols-[3fr_2fr] gap-2">
      <select aria-label={`${label}: ${L('ay', 'month')}`} className={select} value={month} onChange={(event) => change(event.target.value, year)} {...aria}><option value="">{L('Ay (isteğe bağlı)', 'Month (optional)')}</option>{monthNames.map((monthName, index) => <option key={monthName} value={String(index + 1).padStart(2, '0')} disabled={yearsAhead === 0 && Number(year) === now.getFullYear() && index > now.getMonth()}>{monthName}</option>)}</select>
      <select aria-label={`${label}: ${L('yıl', 'year')}`} data-cv-field={name} className={select} value={year} onChange={(event) => change(month, event.target.value)} {...aria}><option value="">{L('Yıl seç', 'Year')}</option>{years.map((item) => <option key={item} value={item}>{item}</option>)}</select>
    </div>
    <ErrorText name={name} error={error} />
  </fieldset>;
}

function EntryCard({ sectionId, entry, index, errors, updateEntry, removeEntry }) {
  const text = entryText[sectionId];
  const [ongoing, setOngoing] = useState(Boolean(entry.startDate) && !entry.endDate && Boolean(text.ongoing));
  const field = (name) => ({ name: `${sectionId}.${entry.id}.${name}`, error: errors[`${sectionId}.${entry.id}.${name}`], value: entry[name], onChange: (value) => updateEntry(sectionId, entry.id, name, value) });
  const invalid = ['title', 'startDate', 'endDate', 'link'].some((name) => field(name).error);
  return <li className={`rounded-md border bg-surface p-5 ${invalid ? 'border-danger ring-1 ring-danger' : 'border-line-strong'}`}>
    <div className="mb-4 flex items-center justify-between gap-3">
      <h4 className={`min-w-0 text-lg font-semibold [overflow-wrap:anywhere] ${invalid ? 'text-danger' : 'text-ink'}`}>{index + 1}. {pick(text.one).toLocaleLowerCase(i18n.language === 'en' ? 'en' : 'tr')}{entry.title ? `: ${entry.title}` : ''}</h4>
      <button type="button" onClick={() => removeEntry(sectionId, entry.id)} className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-md px-3 text-base font-semibold text-danger hover:bg-danger-bg"><Trash2 size={18} aria-hidden="true" />{L('Sil', 'Delete')}</button>
    </div>
    <div className="grid gap-5">
      <Field label={pick(text.title)} placeholder={pick(text.titleEx)} maxLength={cvLimits.entryTitle} {...field('title')} />
      <Field label={pick(text.subtitle)} placeholder={pick(text.subtitleEx)} maxLength={cvLimits.entryTitle} {...field('subtitle')} />
      <div className="grid gap-5">
        <MonthYearField label={pick(text.start)} {...field('startDate')} />
        {!ongoing && <MonthYearField label={pick(text.end)} yearsAhead={endYearsAhead[sectionId]} {...field('endDate')} />}
      </div>
      {text.ongoing && <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base text-ink"><input type="checkbox" className="size-6 accent-[var(--color-ink)]" checked={ongoing} onChange={(event) => { setOngoing(event.target.checked); if (event.target.checked) updateEntry(sectionId, entry.id, 'endDate', ''); }} />{pick(text.ongoing)}</label>}
      {text.description && <Field label={pick(text.description)} multiline maxLength={cvLimits.entryText} {...field('description')} />}
      {text.link && <Field label={pick(text.link)} placeholder="https://" hint={text.linkHint ? pick(text.linkHint) : L('https:// ile başlamalı.', 'Must start with https://')} maxLength={cvLimits.link} {...field('link')} />}
    </div>
  </li>;
}

function SectionToggle({ visible, onToggle }) {
  return <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-line bg-wash px-4 text-base font-semibold text-ink">
    <input type="checkbox" className="size-6 accent-[var(--color-ink)]" checked={visible} onChange={onToggle} />
    {L('Bu bölüm CV’mde görünsün', 'Show this section on my CV')}
  </label>;
}

function EntrySection({ sectionId, draft, errors, updateEntry, removeEntry, addEntry, toggleSection }) {
  const text = entryText[sectionId];
  const section = draft.sections.find((item) => item.id === sectionId);
  const entries = draft[sectionId] || [];
  return <div className="space-y-5">
    <SectionToggle visible={section?.visible !== false} onToggle={() => toggleSection(sectionId)} />
    {entries.length === 0 && <p className="text-base text-muted">{pick(text.empty)}</p>}
    <ol className="space-y-5">{entries.map((entry, index) => <EntryCard key={entry.id} sectionId={sectionId} entry={entry} index={index} errors={errors} updateEntry={updateEntry} removeEntry={removeEntry} />)}</ol>
    <button type="button" onClick={() => addEntry(sectionId)} className={outlineBtn}><Plus size={18} aria-hidden="true" />{pick(text.add)}</button>
  </div>;
}

// A4 sayfasını sütuna sığacak şekilde küçültür; yazdırırken ölçek kaldırılır (cvBuilder.css).
function PreviewFrame({ children }) {
  const frame = useRef(null);
  const page = useRef(null);
  const [scale, setScale] = useState(1);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const measure = () => {
      if (!frame.current || !page.current) return;
      const pageWidth = page.current.offsetWidth || 794;
      const next = Math.min(1, frame.current.clientWidth / pageWidth);
      setScale(next);
      setHeight(page.current.offsetHeight * next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (frame.current) observer.observe(frame.current);
    if (page.current) observer.observe(page.current);
    return () => observer.disconnect();
  }, []);
  return <div ref={frame} className="cv-paper-outer" style={{ height: height || undefined }}>
    <div ref={page} className="cv-paper-scale" style={{ width: '210mm', transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
  </div>;
}

function TemplateThumb({ id }) {
  const accent = id === 'modern' ? 'bg-link' : 'bg-ink';
  return <span className="block w-24 shrink-0 rounded-sm border border-line bg-white p-2" aria-hidden="true">
    <span className={`block h-2 w-14 ${accent}`} />
    <span className="mt-1 block h-1 w-10 bg-line-strong" />
    {[0, 1].map((row) => <span key={row} className="mt-2 block">
      <span className={`block h-1.5 w-12 ${id === 'modern' ? 'bg-link/70' : 'bg-ink/80'}`} />
      <span className="mt-1 block h-1 w-full bg-line" /><span className="mt-0.5 block h-1 w-4/5 bg-line" />
    </span>)}
  </span>;
}

export function CvBuilderScreen({ runAuthenticated, onBack }) {
  useTranslation();
  const [confirm, confirmDialog] = useConfirm();
  const [draft, setDraft] = useState(null);
  const [original, setOriginal] = useState(null);
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savedDrafts, setSavedDrafts] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [draftName, setDraftName] = useState(L('CV’m', 'My CV'));
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [dirty, setDirty] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [sentenceBusy, setSentenceBusy] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  // "İleri", "Kaydet" veya "PDF" denenen adımların hataları görünür; tarih çelişkileri hemen görünür.
  const [checkedSteps, setCheckedSteps] = useState([]);
  const [saveFailed, setSaveFailed] = useState(false);
  const allErrors = useMemo(() => {
    if (!draft) return {};
    const found = validateCvDraft(draft);
    if (!draftName.trim()) found.draftName = { code: 'required', message: fieldMessage('required') };
    return found;
  }, [draft, draftName]);
  const errors = Object.fromEntries(Object.entries(allErrors).filter(([key, { code }]) => checkedSteps.includes(stepOf(key)) || (/Date$/.test(key) && code !== 'yearMissing')));

  /** Verilen adımlarda hata varsa ilkine gider, alanı odaklar ve false döner. */
  function ensureValid(stepIds) {
    setCheckedSteps((current) => [...new Set([...current, ...stepIds])]);
    const problems = Object.keys(allErrors).filter((key) => stepIds.includes(stepOf(key)));
    if (problems.length === 0) return true;
    const target = steps.findIndex((item) => problems.some((key) => stepOf(key) === item.id));
    setStep(target);
    setSaveMessage('');
    setTimeout(() => {
      const field = [...document.querySelectorAll('[data-cv-field]')].find((item) => problems.includes(item.dataset.cvField));
      revealControl(field);
    }, 60);
    return false;
  }

  async function improveSummary() {
    const text = draft?.summary?.trim();
    if (!text || text.length < 10 || text.length > 400) {
      setSaveMessage(L('Önce kutuya 10–400 karakterlik bir metin yaz.', 'Enter 10–400 characters in the box first.'));
      return;
    }
    setSentenceBusy(true); setSaveMessage('');
    try {
      const result = await runAuthenticated((token) => request('cv', 'sentence/improve', { method: 'POST', token, body: { text, language: i18n.language === 'en' ? 'en' : 'tr' } }));
      updateField('summary', result.text);
      setSaveMessage(L('Metin düzenlendi. Okuyup beğenmediğin yeri değiştirebilirsin.', 'The text was rewritten. Read it and change anything you do not like.'));
    } catch (failure) { setSaveMessage(failure.message); }
    finally { setSentenceBusy(false); }
  }

  function printSinglePage() {
    if (!ensureValid(steps.map((item) => item.id).filter((id) => id !== 'finish'))) return;
    setShowPreview(true);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const page = document.getElementById('cv-print-document');
      if (!page) return;
      const usableHeight = 297 * 96 / 25.4;
      if (page.scrollHeight > usableHeight + 4) {
        setSaveMessage(L('CV’n bir sayfaya sığmıyor. Bazı açıklamaları kısalt ya da bir bölümü gizle, sonra tekrar dene.', 'Your CV does not fit on one page. Shorten some text or hide a section, then try again.'));
        return;
      }
      window.print();
    }));
  }

  useEffect(() => {
    let active = true;
    runAuthenticated(async (token) => {
      const [person, career, experiences, educations, projects, certificates, saved] = await Promise.all([
        profileApi.getProfile(token), careerProfileApi.getCareerProfile(token), experienceApi.list(token),
        educationApi.list(token), projectApi.list(token), certificateApi.list(token), cvDraftApi.list(token),
      ]);
      return { person, career, experiences, educations, projects, certificates, saved };
    }).then((data) => {
      if (active) {
        setOriginal(data);
        const fallback = createCvDraft(data);
        setSavedDrafts(data.saved);
        if (data.saved.length > 0) {
          setDraft(normalizeSavedDraft(data.saved[0], fallback));
          setSelectedId(data.saved[0].id);
          setDraftName(data.saved[0].name);
        } else {
          setDraft(fallback);
        }
      }
    }).catch((failure) => {
      if (active) setError(failure.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [runAuthenticated]);

  function touch() { setDirty(true); setSaveMessage(''); setSaveFailed(false); }

  function updateField(name, value) {
    touch();
    setDraft((current) => ({ ...current, [name]: value }));
  }

  async function selectPhoto(file) {
    if (!file) return;
    setPhotoBusy(true); setSaveMessage('');
    try { updateField('photoDataUrl', await prepareCvPhoto(file)); }
    catch (failure) { setSaveMessage(failure.message); }
    finally { setPhotoBusy(false); }
  }

  function updateEntry(sectionId, entryId, name, value) {
    touch();
    setDraft((current) => ({ ...current, [sectionId]: current[sectionId].map((entry) => entry.id === entryId ? { ...entry, [name]: value } : entry) }));
  }

  function addEntry(sectionId) {
    touch();
    const entry = { id: crypto.randomUUID(), title: '', subtitle: '', startDate: '', endDate: '', description: '', link: '' };
    setDraft((current) => ({ ...current, [sectionId]: [...current[sectionId], entry], sections: current.sections.map((section) => section.id === sectionId ? { ...section, visible: true } : section) }));
  }

  async function removeEntry(sectionId, entryId) {
    const entry = draft[sectionId].find((item) => item.id === entryId);
    if (entry?.title && !(await confirm(L(`“${entry.title}” bu CV’den silinsin mi? Profilindeki kayıt silinmez.`, `Remove “${entry.title}” from this CV? Your profile is not changed.`), { confirmLabel: L('Evet, sil', 'Yes, remove') }))) return;
    touch();
    setDraft((current) => ({ ...current, [sectionId]: current[sectionId].filter((item) => item.id !== entryId) }));
  }

  function toggleSection(id) {
    touch();
    setDraft((current) => ({ ...current, sections: current.sections.map((section) => section.id === id ? { ...section, visible: !section.visible } : section) }));
  }

  function moveSection(index, direction) {
    const next = index + direction;
    if (next < 0 || next >= draft.sections.length) return;
    touch();
    setDraft((current) => {
      const sections = [...current.sections];
      [sections[index], sections[next]] = [sections[next], sections[index]];
      return { ...current, sections };
    });
  }

  async function selectDraft(id) {
    if (dirty && !(await confirm(L('Kaydetmediğin değişiklikler kaybolacak. Devam edilsin mi?', 'Unsaved changes will be lost. Continue?'), { confirmLabel: L('Evet, devam et', 'Yes, continue'), danger: false }))) return;
    const saved = savedDrafts.find((item) => item.id === id);
    if (!saved) return;
    setDraft(normalizeSavedDraft(saved, createCvDraft(original)));
    setSelectedId(saved.id); setDraftName(saved.name); setDirty(false); setSaveMessage(''); setStep(0); setCheckedSteps([]);
  }

  async function startNewDraft() {
    if (dirty && !(await confirm(L('Kaydetmediğin değişiklikler kaybolacak. Yeni bir CV başlatılsın mı?', 'Unsaved changes will be lost. Start a new CV?'), { confirmLabel: L('Evet, yeni CV', 'Yes, new CV'), danger: false }))) return;
    setDraft(createCvDraft(original));
    setSelectedId(null); setDraftName(L('Yeni CV', 'New CV')); setDirty(false); setSaveMessage(''); setStep(0); setCheckedSteps([]);
  }

  async function resetFromProfile() {
    if (!(await confirm(L('Bu CV’de yaptığın değişiklikler silinip bilgiler profilinden yeniden alınsın mı?', 'Discard the changes in this CV and copy your profile again?'), { confirmLabel: L('Evet, yeniden al', 'Yes, copy again') }))) return;
    setDraft(createCvDraft(original)); setDirty(true); setSaveMessage(L('Bilgiler profilinden yeniden alındı. Kaydetmeyi unutma.', 'Details copied from your profile. Remember to save.'));
  }

  async function saveDraft() {
    if (!ensureValid(steps.map((item) => item.id))) return;
    setSaving(true); setSaveMessage(''); setSaveFailed(false);
    try {
      const details = { name: draftName.trim(), template: draft.template, content: draft };
      const saved = await runAuthenticated((token) => selectedId ? cvDraftApi.update(token, selectedId, details) : cvDraftApi.create(token, details));
      setSavedDrafts((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
      setSelectedId(saved.id); setDraftName(saved.name); setDirty(false);
      setSaveMessage(L('Kaydedildi.', 'Saved.'));
    } catch (failure) {
      setSaveFailed(true);
      setSaveMessage(failure.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteDraft() {
    if (!selectedId || !(await confirm(L('Bu CV silinsin mi? Profil bilgilerin silinmez.', 'Delete this CV? Your profile is not affected.')))) return;
    try {
      await runAuthenticated((token) => cvDraftApi.remove(token, selectedId));
      setSavedDrafts((current) => current.filter((item) => item.id !== selectedId));
      setDraft(createCvDraft(original));
      setSelectedId(null); setDraftName(L('Yeni CV', 'New CV')); setDirty(false); setStep(0); setCheckedSteps([]);
      setSaveMessage(L('CV silindi.', 'CV deleted.'));
    } catch (failure) {
      setSaveMessage(failure.message);
    }
  }

  function goTo(index) {
    // Geri dönmek serbesttir; ileri gitmek için aradaki adımlar hatasız olmalı.
    if (index > step && !ensureValid(steps.slice(0, index).map((item) => item.id))) return;
    setStep(index);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  if (loading) {
    return <main className="mx-auto max-w-7xl p-8 text-lg text-muted">{L('CV’n hazırlanıyor...', 'Preparing your CV...')}</main>;
  }
  if (error) {
    return <main className="mx-auto max-w-7xl p-8"><p role="alert" className="rounded-md border border-danger/40 bg-danger-bg p-4 text-base text-danger">{error}</p><button type="button" onClick={onBack} className="mt-4 text-base font-semibold text-link">{i18n.t('Profilime dön')}</button></main>;
  }
  if (!draft) return null;

  const current = steps[step];
  const isLast = step === steps.length - 1;
  const sectionLabel = (id) => i18n.t(sectionDefinitions.find((section) => section.id === id)?.label ?? id);
  const summaryVisible = draft.sections.find((section) => section.id === 'summary')?.visible !== false;

  return <main data-dirty={dirty} className="cv-builder mx-auto max-w-7xl px-5 py-8 text-ink sm:px-8 md:py-12">

    <div className="cv-builder-toolbar page-in mt-3">
      <h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{L('CV’ni hazırla', 'Build your CV')}</h1>
      <p className="mt-3 max-w-[60ch] text-lg leading-8 text-muted">{L('6 kolay adımda CV’ni hazırla. Bilgilerin profilinden geldi; burada yaptığın değişiklik profilini değiştirmez.', 'Build your CV in 6 easy steps. Your details came from your profile; changes here do not change your profile.')}</p>

      <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-md border border-line-strong bg-surface px-4 py-3">
        <span className="text-base text-muted">{L('Açık CV:', 'Open CV:')}</span>
        {savedDrafts.length > 1
          ? <select aria-label={L('Kayıtlı CV’lerim', 'My saved CVs')} value={selectedId || ''} onChange={(event) => selectDraft(event.target.value)} className="min-h-11 max-w-full rounded-md border border-line-strong bg-surface px-3 text-base font-semibold text-ink">{!selectedId && <option value="">{draftName}</option>}{savedDrafts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          : <strong className="text-base font-semibold text-ink [overflow-wrap:anywhere]">{draftName}</strong>}
        <span className={`inline-flex items-center gap-2 text-base ${dirty ? 'text-accent-ink' : 'text-ok'}`}>{dirty ? <><span className="size-2.5 rounded-full bg-accent" aria-hidden="true" />{L('Kaydedilmedi', 'Not saved')}</> : selectedId ? <><Check size={18} aria-hidden="true" />{L('Kaydedildi', 'Saved')}</> : null}</span>
        <span className="flex-1" />
        <button type="button" onClick={startNewDraft} className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-base font-semibold text-link hover:bg-wash"><Plus size={18} aria-hidden="true" />{L('Yeni CV başlat', 'Start a new CV')}</button>
        <button type="button" disabled={saving} onClick={saveDraft} className={primaryBtn}><Save size={18} aria-hidden="true" />{saving ? L('Kaydediliyor...', 'Saving...') : L('Kaydet', 'Save')}</button>
      </div>
      {saveMessage && <p role={saveFailed ? 'alert' : 'status'} className={`mt-3 rounded-md border px-4 py-3 text-base leading-7 ${saveFailed ? 'border-danger/40 bg-danger-bg text-danger' : 'border-line bg-wash text-ink'}`}>{saveMessage}</p>}

      <nav aria-label={L('Adımlar', 'Steps')} className="mt-8">
        <p className="text-base font-semibold text-muted md:hidden">{L(`Adım ${step + 1} / ${steps.length}`, `Step ${step + 1} of ${steps.length}`)} · {pick([current.tr, current.en])}</p>
        <div className="mt-2 h-2 overflow-hidden rounded-sm bg-wash md:hidden" aria-hidden="true"><div className="h-full bg-accent transition-all" style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
        <ol className="hidden gap-2 md:grid md:grid-cols-3 xl:grid-cols-6">{steps.map((item, index) => {
          const active = index === step;
          const wrong = Object.keys(errors).some((key) => stepOf(key) === item.id);
          const done = index < step && !wrong;
          return <li key={item.id}><button type="button" onClick={() => goTo(index)} aria-current={active ? 'step' : undefined} className={`flex min-h-14 w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-sm font-semibold leading-tight transition-colors ${active ? 'border-ink bg-ink text-white' : wrong ? 'border-danger bg-danger-bg text-danger' : 'border-line-strong bg-surface text-ink hover:bg-wash'}`}>
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-sm ${wrong ? 'bg-danger text-white' : active ? 'bg-accent text-ink' : done ? 'bg-ok text-white' : 'bg-wash text-ink'}`}>{wrong ? <TriangleAlert size={15} aria-hidden="true" /> : done ? <Check size={15} aria-hidden="true" /> : index + 1}</span>
            {pick([item.tr, item.en])}{wrong && <span className="sr-only">{L('(düzeltilecek alan var)', '(needs a fix)')}</span>}
          </button></li>;
        })}</ol>
      </nav>
    </div>

    <div className="cv-builder-grid mt-8 grid items-start gap-10 xl:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
      <div className="cv-editor-pane">
        <section aria-labelledby="cv-step-title" className="rounded-md border border-line-strong bg-surface p-5 sm:p-7">
          <h2 id="cv-step-title" className="font-display text-3xl font-semibold text-ink">{step + 1}. {pick([current.tr, current.en])}</h2>
          <p className="mt-2 text-lg leading-8 text-muted">{pick(stepHelp[current.id])}</p>

          <div className="mt-7">
            {current.id === 'personal' && <div className="space-y-5">
              <Field name="fullName" error={errors.fullName} label={L('Adın ve soyadın', 'Full name')} value={draft.fullName} onChange={(value) => updateField('fullName', value)} />
              <Field label={L('Mesleğin veya aradığın iş', 'Your job or the job you want')} placeholder={L('Örn. Muhasebeci', 'e.g. Accountant')} value={draft.title} onChange={(value) => updateField('title', value)} />
              <Field label={L('Telefon', 'Phone')} type="tel" placeholder="05xx xxx xx xx" value={draft.phone} onChange={(value) => updateField('phone', value)} />
              <Field name="email" error={errors.email} label={L('E-posta', 'Email')} type="email" value={draft.email} onChange={(value) => updateField('email', value)} />
              <Field label={L('Yaşadığın şehir', 'City')} placeholder={L('Örn. İzmir', 'e.g. Manchester')} value={draft.location} onChange={(value) => updateField('location', value)} />
              <div className="border-t border-line pt-5">
                <p className="text-base font-semibold text-ink">{L('Fotoğraf (isteğe bağlı)', 'Photo (optional)')}</p>
                {draft.photoDataUrl && <img src={draft.photoDataUrl} alt={L('CV fotoğrafın', 'Your CV photo')} className="mt-3 h-28 w-24 rounded-md object-cover" />}
                <div className="mt-3 flex flex-wrap gap-3">
                  <label className={`${outlineBtn} cursor-pointer`}>{draft.photoDataUrl ? L('Fotoğrafı değiştir', 'Change photo') : L('Fotoğraf seç', 'Choose a photo')}<input type="file" accept="image/jpeg,image/png" className="sr-only" disabled={photoBusy} onChange={(event) => { selectPhoto(event.target.files?.[0]); event.target.value = ''; }} /></label>
                  {draft.photoDataUrl && <button type="button" onClick={() => updateField('photoDataUrl', '')} className="inline-flex min-h-12 items-center gap-2 rounded-md px-4 text-base font-semibold text-danger hover:bg-danger-bg"><Trash2 size={18} aria-hidden="true" />{L('Fotoğrafı kaldır', 'Remove photo')}</button>}
                </div>
                {photoBusy && <p role="status" className="mt-2 text-base text-muted">{L('Fotoğraf hazırlanıyor...', 'Preparing photo...')}</p>}
                <p className="mt-2 text-sm text-muted">{L('JPG veya PNG. Yüzünün net göründüğü bir fotoğraf seç.', 'JPG or PNG. Pick a clear photo of your face.')}</p>
              </div>
              <details open={Boolean(errors.linkedIn || errors.gitHub || errors.portfolio) || undefined} className="group border-t border-line pt-5">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-base font-semibold text-link"><ChevronDown size={18} className="transition-transform group-open:rotate-180" aria-hidden="true" />{L('İnternet bağlantıları ekle (isteğe bağlı)', 'Add web links (optional)')}</summary>
                <div className="mt-4 space-y-5">
                  <Field name="linkedIn" error={errors.linkedIn} maxLength={cvLimits.link} label="LinkedIn" placeholder="https://www.linkedin.com/in/..." value={draft.linkedIn} onChange={(value) => updateField('linkedIn', value)} />
                  <Field name="gitHub" error={errors.gitHub} maxLength={cvLimits.link} label="GitHub" placeholder="https://github.com/..." value={draft.gitHub} onChange={(value) => updateField('gitHub', value)} />
                  <Field name="portfolio" error={errors.portfolio} maxLength={cvLimits.link} label={L('Kişisel web siten', 'Personal website')} placeholder="https://" value={draft.portfolio} onChange={(value) => updateField('portfolio', value)} />
                </div>
              </details>
            </div>}

            {current.id === 'summary' && <div className="space-y-5">
              <SectionToggle visible={summaryVisible} onToggle={() => toggleSection('summary')} />
              <Field label={L('Kendini anlatan kısa yazı', 'A short text about you')} multiline maxLength={cvLimits.summary} placeholder={L('Örn. 10 yıldır perakende sektöründe çalışıyorum. Müşteriyle iletişimim güçlü, düzenli ve güvenilir biriyim. Mağaza sorumlusu olarak çalışabileceğim bir iş arıyorum.', 'e.g. I have worked in retail for 10 years. I am good with customers, organised and reliable. I am looking for a store supervisor role.')} value={draft.summary} onChange={(value) => updateField('summary', value)} />
              <div className="rounded-md border border-line bg-wash p-4">
                <p className="text-base text-ink">{L('Yazmakta zorlanıyorsan, kısa bir şey yaz ve yapay zekâya düzelttir.', 'If writing is hard, write something short and let AI polish it.')}</p>
                <button type="button" disabled={sentenceBusy} onClick={improveSummary} className={`${outlineBtn} mt-3`}><Sparkles size={18} aria-hidden="true" />{sentenceBusy ? L('Düzenleniyor…', 'Improving…') : L('Yazımı düzelt ve güzelleştir', 'Polish my text')}</button>
              </div>
            </div>}

            {(current.id === 'experience' || current.id === 'education') && <EntrySection sectionId={current.id} draft={draft} errors={errors} updateEntry={updateEntry} removeEntry={removeEntry} addEntry={addEntry} toggleSection={toggleSection} />}

            {current.id === 'extras' && <div className="space-y-10">
              <div><h3 className="mb-4 text-2xl font-semibold text-ink">{sectionLabel('certificates')}</h3><EntrySection sectionId="certificates" draft={draft} errors={errors} updateEntry={updateEntry} removeEntry={removeEntry} addEntry={addEntry} toggleSection={toggleSection} /></div>
              <div className="border-t border-line pt-8"><h3 className="mb-4 text-2xl font-semibold text-ink">{sectionLabel('projects')}</h3><EntrySection sectionId="projects" draft={draft} errors={errors} updateEntry={updateEntry} removeEntry={removeEntry} addEntry={addEntry} toggleSection={toggleSection} /></div>
            </div>}

            {current.id === 'finish' && <div className="space-y-9">
              <div>
                <h3 className="text-xl font-semibold text-ink">{L('1. Görünüşü seç', '1. Pick a look')}</h3>
                <div role="radiogroup" aria-label={L('CV görünüşü', 'CV look')} className="mt-3 grid gap-3 sm:grid-cols-2">{templateDefinitions.map((template) => {
                  const selected = draft.template === template.id;
                  return <button key={template.id} type="button" role="radio" aria-checked={selected} onClick={() => updateField('template', template.id)} className={`flex items-center gap-4 rounded-md border-2 p-3 text-left transition-colors ${selected ? 'border-ink bg-wash' : 'border-line hover:border-line-strong'}`}>
                    <TemplateThumb id={template.id} />
                    <span className="min-w-0"><span className="flex items-center gap-2 text-lg font-semibold text-ink">{selected && <Check size={18} className="text-ok" aria-hidden="true" />}{i18n.t(template.name)}</span><span className="mt-1 block text-sm leading-5 text-muted">{i18n.t(template.description)}</span></span>
                  </button>;
                })}</div>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-ink">{L('2. Bölümlerin sırası', '2. Order of sections')}</h3>
                <p className="mt-1 text-base text-muted">{L('İstersen sırayı değiştir. Tik işaretini kaldırdığın bölüm CV’de görünmez.', 'Change the order if you like. Untick a section to hide it.')}</p>
                <ol className="mt-3 divide-y divide-line rounded-md border border-line-strong">{draft.sections.map((section, index) => <li key={section.id} className="flex flex-wrap items-center gap-2 px-3 py-2">
                  <label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3 text-lg text-ink"><input type="checkbox" className="size-6 accent-[var(--color-ink)]" checked={section.visible} onChange={() => toggleSection(section.id)} /><span className={section.visible ? 'font-semibold' : 'text-soft line-through'}>{sectionLabel(section.id)}</span></label>
                  <button type="button" disabled={index === 0} onClick={() => moveSection(index, -1)} className="inline-flex min-h-11 items-center gap-1 rounded-md px-3 text-base font-semibold text-link hover:bg-wash disabled:opacity-30"><ArrowUp size={17} aria-hidden="true" />{L('Yukarı', 'Up')}</button>
                  <button type="button" disabled={index === draft.sections.length - 1} onClick={() => moveSection(index, 1)} className="inline-flex min-h-11 items-center gap-1 rounded-md px-3 text-base font-semibold text-link hover:bg-wash disabled:opacity-30"><ArrowDown size={17} aria-hidden="true" />{L('Aşağı', 'Down')}</button>
                </li>)}</ol>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-ink">{L('3. Kaydet', '3. Save')}</h3>
                <div className="mt-3"><Field name="draftName" error={errors.draftName} label={L('CV’nin adı (yalnızca sen görürsün)', 'Name of this CV (only you see it)')} placeholder={L('Örn. Satış işleri için', 'e.g. For sales jobs')} maxLength={cvLimits.name} value={draftName} onChange={(value) => { setDraftName(value); touch(); }} /></div>
                <button type="button" disabled={saving} onClick={saveDraft} className={`${primaryBtn} mt-4 w-full`}><Save size={18} aria-hidden="true" />{saving ? L('Kaydediliyor...', 'Saving...') : L('CV’mi kaydet', 'Save my CV')}</button>
              </div>

              <div>
                <h3 className="text-xl font-semibold text-ink">{L('4. Bilgisayarına indir', '4. Download')}</h3>
                <p className="mt-1 text-base leading-7 text-muted">{L('Düğmeye basınca yazdırma penceresi açılır. “Hedef” kısmında “PDF olarak kaydet” seç ve Kaydet’e bas.', 'A print window opens. Choose “Save as PDF” as the destination and press Save.')}</p>
                <button type="button" onClick={printSinglePage} className="mt-4 inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-md bg-ink px-6 text-lg font-semibold text-white hover:bg-ink-hover"><FileDown size={22} aria-hidden="true" />{L('PDF olarak indir', 'Download as PDF')}</button>
              </div>

              <details className="border-t border-line pt-5">
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-base font-semibold text-muted"><ChevronDown size={18} aria-hidden="true" />{L('Diğer seçenekler', 'More options')}</summary>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button type="button" onClick={resetFromProfile} className={outlineBtn}><RotateCcw size={18} aria-hidden="true" />{L('Bilgileri profilimden yeniden al', 'Copy my profile again')}</button>
                  {selectedId && <button type="button" onClick={deleteDraft} className="inline-flex min-h-12 items-center gap-2 rounded-md border border-danger/40 px-5 text-base font-semibold text-danger hover:bg-danger-bg"><Trash2 size={18} aria-hidden="true" />{L('Bu CV’yi sil', 'Delete this CV')}</button>}
                </div>
              </details>
            </div>}
          </div>

          <div className="mt-9 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6">
            {step > 0 ? <button type="button" onClick={() => goTo(step - 1)} className={outlineBtn}><ArrowLeft size={18} aria-hidden="true" />{L('Geri', 'Back')}</button> : <span />}
            {!isLast && <button type="button" onClick={() => goTo(step + 1)} className={primaryBtn}>{L('İleri', 'Next')}: {pick([steps[step + 1].tr, steps[step + 1].en])}<ArrowRight size={18} aria-hidden="true" /></button>}
          </div>
        </section>

        <button type="button" onClick={() => setShowPreview((value) => !value)} className={`${outlineBtn} mt-5 w-full xl:hidden`}><Eye size={18} aria-hidden="true" />{showPreview ? L('Önizlemeyi gizle', 'Hide preview') : L('CV’min son halini gör', 'See my CV')}</button>
      </div>

      <section className={`cv-preview-pane min-w-0 xl:sticky xl:top-24 ${showPreview || isLast ? '' : 'max-xl:hidden'}`}>
        <div className="cv-preview-heading mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1"><h2 className="font-display text-2xl font-semibold text-ink">{L('CV’nin görünüşü', 'How your CV looks')}</h2><span className="text-base text-muted">{L('Yazdıkça burada güncellenir', 'Updates as you type')}</span></div>
        <div className="cv-paper-frame rounded-md bg-wash p-3 sm:p-5"><PreviewFrame><CvDocument draft={draft} /></PreviewFrame></div>
      </section>
    </div>
    {confirmDialog}
  </main>;
}
