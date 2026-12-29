import { PathoraLoader } from '../../../shared/ui/loader/PathoraLoader.jsx';
import i18n from '../../../i18n.js';
import { useTranslation } from 'react-i18next';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Go, Ic } from '../../../design/icons.jsx';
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
  return error ? <p id={errorId(name)} role="alert" className="err">{error.message}</p> : null;
}

function Field({ label, name, error, hint, value, onChange, multiline = false, type = 'text', maxLength = cvLimits.short, placeholder }) {
  const shared = { value: value || '', maxLength, placeholder, onChange: (event) => onChange(event.target.value), 'data-cv-field': name, 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? errorId(name) : undefined };
  return <div className={`f ${error ? 'bad' : ''}`}>
    <label className="f">{label}{multiline ? <textarea {...shared} /> : <input type={type} {...shared} />}{hint && !error && <span className="hint">{hint}</span>}</label>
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
  const aria = { 'aria-invalid': error ? true : undefined, 'aria-describedby': error ? errorId(name) : undefined };
  return <fieldset className="f">
    <legend>{label}</legend>
    <div className="monthyear">
      <select aria-label={`${label}: ${L('ay', 'month')}`} value={month} onChange={(event) => change(event.target.value, year)} {...aria}><option value="">{L('Ay (isteğe bağlı)', 'Month (optional)')}</option>{monthNames.map((monthName, index) => <option key={monthName} value={String(index + 1).padStart(2, '0')} disabled={yearsAhead === 0 && Number(year) === now.getFullYear() && index > now.getMonth()}>{monthName}</option>)}</select>
      <select aria-label={`${label}: ${L('yıl', 'year')}`} data-cv-field={name} value={year} onChange={(event) => change(month, event.target.value)} {...aria}><option value="">{L('Yıl seç', 'Year')}</option>{years.map((item) => <option key={item} value={item}>{item}</option>)}</select>
    </div>
    <ErrorText name={name} error={error} />
  </fieldset>;
}

function EntryCard({ sectionId, entry, index, errors, updateEntry, removeEntry }) {
  const text = entryText[sectionId];
  const [ongoing, setOngoing] = useState(Boolean(entry.startDate) && !entry.endDate && Boolean(text.ongoing));
  const field = (name) => ({ name: `${sectionId}.${entry.id}.${name}`, error: errors[`${sectionId}.${entry.id}.${name}`], value: entry[name], onChange: (value) => updateEntry(sectionId, entry.id, name, value) });
  const invalid = ['title', 'startDate', 'endDate', 'link'].some((name) => field(name).error);
  return <li className={`sub-card stack ${invalid ? 'invalid' : ''}`}>
    <div className="row sp"><h4 className="h3 brk">{index + 1}. {pick(text.one).toLocaleLowerCase(i18n.language === 'en' ? 'en' : 'tr')}{entry.title ? `: ${entry.title}` : ''}</h4><button type="button" onClick={() => removeEntry(sectionId, entry.id)} className="btn t sm danger">{L('Sil', 'Delete')}</button></div>
    <Field label={pick(text.title)} placeholder={pick(text.titleEx)} maxLength={cvLimits.entryTitle} {...field('title')} />
    <Field label={pick(text.subtitle)} placeholder={pick(text.subtitleEx)} maxLength={cvLimits.entryTitle} {...field('subtitle')} />
    <div className="two">
      <MonthYearField label={pick(text.start)} {...field('startDate')} />
      {!ongoing && <MonthYearField label={pick(text.end)} yearsAhead={endYearsAhead[sectionId]} {...field('endDate')} />}
    </div>
    {text.ongoing && <label className="ck"><input type="checkbox" checked={ongoing} onChange={(event) => { setOngoing(event.target.checked); if (event.target.checked) updateEntry(sectionId, entry.id, 'endDate', ''); }} /><span>{pick(text.ongoing)}</span></label>}
    {text.description && <Field label={pick(text.description)} multiline maxLength={cvLimits.entryText} {...field('description')} />}
    {text.link && <Field label={pick(text.link)} placeholder="https://" hint={text.linkHint ? pick(text.linkHint) : L('https:// ile başlamalı.', 'Must start with https://')} maxLength={cvLimits.link} {...field('link')} />}
  </li>;
}

const SectionToggle = ({ visible, onToggle }) => <label className="ck"><input type="checkbox" checked={visible} onChange={onToggle} /><span>{L('Bu bölüm CV’mde görünsün', 'Show this section on my CV')}</span></label>;

function EntrySection({ sectionId, draft, errors, updateEntry, removeEntry, addEntry, toggleSection }) {
  const text = entryText[sectionId];
  const section = draft.sections.find((item) => item.id === sectionId);
  const entries = draft[sectionId] || [];
  return <div className="stack g18">
    <SectionToggle visible={section?.visible !== false} onToggle={() => toggleSection(sectionId)} />
    {entries.length === 0 && <p className="sub">{pick(text.empty)}</p>}
    <ol className="stack g18">{entries.map((entry, index) => <EntryCard key={entry.id} sectionId={sectionId} entry={entry} index={index} errors={errors} updateEntry={updateEntry} removeEntry={removeEntry} />)}</ol>
    <button type="button" onClick={() => addEntry(sectionId)} className="btn g self"><Ic n="plus" s={18} />{pick(text.add)}</button>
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
    return <main><PathoraLoader message={i18n.t('CV’n hazırlanıyor…')} /></main>;
  }
  if (error) {
    return <main><p role="alert" className="msg bad">{error}</p><button type="button" onClick={onBack} className="btn g sec1">{i18n.t('Profilime dön')}</button></main>;
  }
  if (!draft) return null;

  const current = steps[step];
  const isLast = step === steps.length - 1;
  const sectionLabel = (id) => i18n.t(sectionDefinitions.find((section) => section.id === id)?.label ?? id);
  const summaryVisible = draft.sections.find((section) => section.id === 'summary')?.visible !== false;

  return <main data-dirty={dirty} className="cv-builder in">
    <div className="cv-builder-toolbar">
      <h1 className="sr">{L('CV’ni hazırla', 'Build your CV')}</h1>
      <div className="row sp wrap cvbar">
        <div className="row wrap"><b>{L('Açık CV:', 'Open CV:')}</b>
          {savedDrafts.length > 1
            ? <select aria-label={L('Kayıtlı CV’lerim', 'My saved CVs')} value={selectedId || ''} onChange={(event) => selectDraft(event.target.value)}>{!selectedId && <option value="">{draftName}</option>}{savedDrafts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
            : <b className="brk">{draftName}</b>}
          {dirty ? <span className="tag am">{L('Kaydedilmedi', 'Not saved')}</span> : selectedId ? <span className="tag ok"><Ic n="ok" s={14} />{L('Kaydedildi', 'Saved')}</span> : null}</div>
        <div className="row"><button type="button" onClick={startNewDraft} className="btn t">{L('Yeni CV başlat', 'Start a new CV')}</button><button type="button" disabled={saving} onClick={saveDraft} className="btn p">{saving ? L('Kaydediliyor...', 'Saving...') : L('Kaydet', 'Save')}</button></div>
      </div>
      {saveMessage && <p role={saveFailed ? 'alert' : 'status'} className={`msg mb-4 ${saveFailed ? 'bad' : 'ok'}`}>{saveMessage}</p>}
      <nav aria-label={L('Adımlar', 'Steps')}><ol className="bs overflow-x-auto">{steps.map((item, index) => {
        const active = index === step;
        const wrong = Object.keys(errors).some((key) => stepOf(key) === item.id);
        const done = index < step && !wrong;
        return <li key={item.id}><button type="button" onClick={() => goTo(index)} aria-current={active ? 'step' : undefined} className={wrong ? 'e' : done ? 'd' : ''}><span className="nr">{wrong ? '!' : done ? <Ic n="ok" s={14} /> : index + 1}</span><span>{pick([item.tr, item.en])}</span>{wrong && <span className="sr">{L('(düzeltilecek alan var)', '(needs a fix)')}</span>}</button></li>;
      })}</ol></nav>
    </div>

    <div className="cv-builder-grid split">
      <div className="cv-editor-pane stack g18">
        <section aria-labelledby="cv-step-title" className="card stack g18">
          <div className="stack tight2"><h2 id="cv-step-title">{pick([current.tr, current.en])}</h2><p className="sub sm">{pick(stepHelp[current.id])}</p></div>

          {current.id === 'personal' && <>
            <div className="two">
              <Field name="fullName" error={errors.fullName} label={L('Adın ve soyadın', 'Full name')} value={draft.fullName} onChange={(value) => updateField('fullName', value)} />
              <Field label={L('Mesleğin veya aradığın iş', 'Your job or the job you want')} placeholder={L('Örn. Muhasebeci', 'e.g. Accountant')} value={draft.title} onChange={(value) => updateField('title', value)} />
              <Field label={L('Telefon', 'Phone')} type="tel" placeholder="05xx xxx xx xx" value={draft.phone} onChange={(value) => updateField('phone', value)} />
              <Field name="email" error={errors.email} label={L('E-posta', 'Email')} type="email" value={draft.email} onChange={(value) => updateField('email', value)} />
              <Field label={L('Yaşadığın şehir', 'City')} placeholder={L('Örn. İzmir', 'e.g. Manchester')} value={draft.location} onChange={(value) => updateField('location', value)} />
              <div className="f"><span>{L('Fotoğraf (isteğe bağlı)', 'Photo (optional)')}</span>
                {draft.photoDataUrl && <img src={draft.photoDataUrl} alt={L('CV fotoğrafın', 'Your CV photo')} className="cvphoto" />}
                <label className="btn g cursor-pointer">{draft.photoDataUrl ? L('Fotoğrafı değiştir', 'Change photo') : L('Fotoğraf seç', 'Choose a photo')}<input type="file" accept="image/jpeg,image/png" className="sr-only" disabled={photoBusy} onChange={(event) => { selectPhoto(event.target.files?.[0]); event.target.value = ''; }} /></label>
                {draft.photoDataUrl && <button type="button" onClick={() => updateField('photoDataUrl', '')} className="btn t sm danger self">{L('Fotoğrafı kaldır', 'Remove photo')}</button>}
                {photoBusy && <span role="status" className="hint">{L('Fotoğraf hazırlanıyor...', 'Preparing photo...')}</span>}
                <span className="hint">{L('JPG veya PNG. Yüzünün net göründüğü bir fotoğraf seç.', 'JPG or PNG. Pick a clear photo of your face.')}</span></div>
            </div>
            <details open={Boolean(errors.linkedIn || errors.gitHub || errors.portfolio) || undefined}><summary><Ic n="next" s={18} />{L('İnternet bağlantıları ekle (isteğe bağlı)', 'Add web links (optional)')}</summary>
              <div className="stack how">
                <Field name="linkedIn" error={errors.linkedIn} maxLength={cvLimits.link} label="LinkedIn" placeholder="https://www.linkedin.com/in/..." value={draft.linkedIn} onChange={(value) => updateField('linkedIn', value)} />
                <Field name="gitHub" error={errors.gitHub} maxLength={cvLimits.link} label="GitHub" placeholder="https://github.com/..." value={draft.gitHub} onChange={(value) => updateField('gitHub', value)} />
                <Field name="portfolio" error={errors.portfolio} maxLength={cvLimits.link} label={L('Kişisel web siten', 'Personal website')} placeholder="https://" value={draft.portfolio} onChange={(value) => updateField('portfolio', value)} />
              </div></details>
          </>}

          {current.id === 'summary' && <>
            <SectionToggle visible={summaryVisible} onToggle={() => toggleSection('summary')} />
            <Field label={L('Kendini anlatan kısa yazı', 'A short text about you')} multiline maxLength={cvLimits.summary} placeholder={L('Örn. 10 yıldır perakende sektöründe çalışıyorum. Müşteriyle iletişimim güçlü, düzenli ve güvenilir biriyim. Mağaza sorumlusu olarak çalışabileceğim bir iş arıyorum.', 'e.g. I have worked in retail for 10 years. I am good with customers, organised and reliable. I am looking for a store supervisor role.')} value={draft.summary} onChange={(value) => updateField('summary', value)} />
            <p className="sub sm">{L('Yazmakta zorlanıyorsan, kısa bir şey yaz ve yapay zekâya düzelttir.', 'If writing is hard, write something short and let AI polish it.')}</p>
            <button type="button" disabled={sentenceBusy} onClick={improveSummary} className="btn g self">{sentenceBusy ? L('Düzenleniyor…', 'Improving…') : L('Yazımı düzelt ve güzelleştir', 'Polish my text')}</button>
          </>}

          {(current.id === 'experience' || current.id === 'education') && <EntrySection sectionId={current.id} draft={draft} errors={errors} updateEntry={updateEntry} removeEntry={removeEntry} addEntry={addEntry} toggleSection={toggleSection} />}

          {current.id === 'extras' && ['certificates', 'projects'].map((id) => <div key={id} className="stack g18"><h3>{sectionLabel(id)}</h3><EntrySection sectionId={id} draft={draft} errors={errors} updateEntry={updateEntry} removeEntry={removeEntry} addEntry={addEntry} toggleSection={toggleSection} /></div>)}

          {current.id === 'finish' && <>
            <div className="stack"><h3>{L('1. Görünüşü seç', '1. Pick a look')}</h3>
              <div role="radiogroup" aria-label={L('CV görünüşü', 'CV look')} className="two">{templateDefinitions.map((template) => <button key={template.id} type="button" role="radio" aria-checked={draft.template === template.id} onClick={() => updateField('template', template.id)} className="optc"><b>{i18n.t(template.name)}</b><span className="sm dim">{i18n.t(template.description)}</span></button>)}</div></div>
            <div className="stack"><h3>{L('2. Bölümlerin sırası', '2. Order of sections')}</h3><p className="sub sm">{L('İstersen sırayı değiştir. Tik işaretini kaldırdığın bölüm CV’de görünmez.', 'Change the order if you like. Untick a section to hide it.')}</p>
              <ol className="list ord">{draft.sections.map((section, index) => <li key={section.id} className="row sp"><label className="ck"><input type="checkbox" checked={section.visible} onChange={() => toggleSection(section.id)} /><span className={section.visible ? undefined : 'line-through'}>{sectionLabel(section.id)}</span></label>
                <span className="row tight"><button type="button" className="ico sm" disabled={index === 0} onClick={() => moveSection(index, -1)} aria-label={`${sectionLabel(section.id)}: ${L('Yukarı', 'Up')}`}><Ic n="up" s={18} /></button><button type="button" className="ico sm" disabled={index === draft.sections.length - 1} onClick={() => moveSection(index, 1)} aria-label={`${sectionLabel(section.id)}: ${L('Aşağı', 'Down')}`}><Ic n="down" s={18} /></button></span></li>)}</ol></div>
            <div className="stack"><h3>{L('3. Kaydet', '3. Save')}</h3>
              <Field name="draftName" error={errors.draftName} label={L('CV’nin adı (yalnızca sen görürsün)', 'Name of this CV (only you see it)')} placeholder={L('Örn. Satış işleri için', 'e.g. For sales jobs')} maxLength={cvLimits.name} value={draftName} onChange={(value) => { setDraftName(value); touch(); }} />
              <button type="button" disabled={saving} onClick={saveDraft} className="btn p self">{saving ? L('Kaydediliyor...', 'Saving...') : L('CV’mi kaydet', 'Save my CV')}</button></div>
            <div className="stack"><h3>{L('4. Bilgisayarına indir', '4. Download')}</h3><p className="sub sm">{L('Düğmeye basınca yazdırma penceresi açılır. “Hedef” kısmında “PDF olarak kaydet” seç ve Kaydet’e bas.', 'A print window opens. Choose “Save as PDF” as the destination and press Save.')}</p>
              <button type="button" onClick={printSinglePage} className="btn a self"><Ic n="load" s={20} />{L('PDF olarak indir', 'Download as PDF')}</button></div>
            <details><summary><Ic n="next" s={18} />{L('Diğer seçenekler', 'More options')}</summary><div className="row wrap how"><button type="button" onClick={resetFromProfile} className="btn g sm">{L('Bilgileri profilimden yeniden al', 'Copy my profile again')}</button>{selectedId && <button type="button" onClick={deleteDraft} className="btn t sm danger">{L('Bu CV’yi sil', 'Delete this CV')}</button>}</div></details>
          </>}

          <div className="row wrap stepnav">
            {step > 0 && <button type="button" onClick={() => goTo(step - 1)} className="btn g">{L('Geri', 'Back')}</button>}
            {!isLast && <button type="button" onClick={() => goTo(step + 1)} className="btn a">{L('İleri', 'Next')}: {pick([steps[step + 1].tr, steps[step + 1].en])} <Go /></button>}
          </div>
        </section>
        <button type="button" onClick={() => setShowPreview((value) => !value)} className="btn g cvtoggle"><Ic n="eye" />{showPreview ? L('Önizlemeyi gizle', 'Hide preview') : L('CV’min son halini gör', 'See my CV')}</button>
      </div>

      <section className={`cv-preview-pane stickcol ${showPreview || isLast ? '' : 'away'}`}>
        <div className="cv-preview-heading row sp wrap"><h2>{L('CV’nin görünüşü', 'How your CV looks')}</h2><span className="sm dim">{L('Yazdıkça burada güncellenir', 'Updates as you type')}</span></div>
        <div className="cv-paper-frame"><PreviewFrame><CvDocument draft={draft} /></PreviewFrame></div>
      </section>
    </div>
    {confirmDialog}
  </main>;
}
