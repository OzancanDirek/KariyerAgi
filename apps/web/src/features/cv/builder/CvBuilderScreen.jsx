import i18n from '../../../i18n.js';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, Eye, EyeOff, FileDown, Plus, RotateCcw, Save, Sparkles, Trash2 } from 'lucide-react';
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
import { createCvDraft, cvLimits, normalizeSavedDraft, sectionDefinitions, templateDefinitions, validateCvDraft } from './cvBuilderData.js';
import './cvBuilder.css';

const inputClass = 'mt-1.5 min-h-11 w-full rounded-md border border-line-strong bg-surface px-3 py-2 text-base text-ink outline-none focus:border-ink focus:ring-1 focus:ring-ink';
const primaryBtn = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-hover disabled:cursor-not-allowed disabled:opacity-50';
const outlineBtn = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-wash disabled:opacity-50';
const blockHead = 'font-display text-xl font-semibold text-ink';

function Field({ label, value, onChange, multiline = false, type = 'text', maxLength = cvLimits.short }) {
  return <label className="block text-sm font-semibold text-ink">{i18n.t(label)}{multiline
    ? <textarea className={`${inputClass} min-h-28 resize-y font-normal`} value={value || ''} maxLength={maxLength} onChange={(event) => onChange(event.target.value)} />
    : <input className={`${inputClass} font-normal`} value={value || ''} type={type} maxLength={type === 'date' ? undefined : maxLength} onChange={(event) => onChange(event.target.value)} />}</label>;
}

function EntryEditor({ sectionId, entries, updateEntry, removeEntry, addEntry }) {
  return <div>
    {entries.map((entry, index) => <div key={entry.id} className="border-t border-line py-5 first:border-t-0 first:pt-0">
      <div className="mb-3 flex items-center justify-between gap-3"><span className="text-sm font-semibold text-muted">Kayıt {index + 1}</span><button type="button" onClick={() => removeEntry(sectionId, entry.id)} className="inline-flex size-11 items-center justify-center rounded-md text-danger hover:bg-danger-bg" aria-label={`${entry.title || i18n.t("Kayıt")} CV'den kaldır`}><Trash2 size={17} aria-hidden="true" /></button></div>
      <div className="grid gap-3"><Field label={sectionId === 'experience' ? i18n.t('Pozisyon') : sectionId === 'education' ? i18n.t('Okul') : sectionId === 'projects' ? i18n.t("Proje adı") : i18n.t("Sertifika adı")} value={entry.title} onChange={(value) => updateEntry(sectionId, entry.id, 'title', value)} /><Field label={sectionId === 'experience' ? i18n.t("Şirket ve konum") : sectionId === 'education' ? i18n.t("Derece ve bölüm") : sectionId === 'projects' ? i18n.t('Rol ve teknolojiler') : i18n.t('Veren kurum')} value={entry.subtitle} onChange={(value) => updateEntry(sectionId, entry.id, 'subtitle', value)} /></div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2"><Field label={sectionId === 'certificates' ? i18n.t("Veriliş tarihi") : i18n.t("Başlangıç tarihi")} type="date" value={entry.startDate} onChange={(value) => updateEntry(sectionId, entry.id, 'startDate', value)} /><Field label={sectionId === 'certificates' ? i18n.t("Geçerlilik tarihi") : i18n.t("Bitiş tarihi")} type="date" value={entry.endDate} onChange={(value) => updateEntry(sectionId, entry.id, 'endDate', value)} /></div>
      {sectionId !== 'certificates' && <div className="mt-3"><Field label={i18n.t("Açıklama")} multiline maxLength={cvLimits.entryText} value={entry.description} onChange={(value) => updateEntry(sectionId, entry.id, 'description', value)} /></div>}
      {(sectionId === 'projects' || sectionId === 'certificates') && <div className="mt-3"><Field label={i18n.t("Bağlantı")} maxLength={cvLimits.link} value={entry.link} onChange={(value) => updateEntry(sectionId, entry.id, 'link', value)} /></div>}
    </div>)}
    <button type="button" onClick={() => addEntry(sectionId)} className={`${outlineBtn} mt-2`}><Plus size={16} aria-hidden="true" />{i18n.t("Yalnızca bu CV’ye kayıt ekle")}</button>
  </div>;
}

export function CvBuilderScreen({ runAuthenticated, onBack }) {
  const { t } = useTranslation();
  const [confirm, confirmDialog] = useConfirm();
  const [draft, setDraft] = useState(null);
  const [original, setOriginal] = useState(null);
  const [activeSection, setActiveSection] = useState('personal');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [savedDrafts, setSavedDrafts] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [draftName, setDraftName] = useState('Yeni CV');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [dirty, setDirty] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [sentenceBusy, setSentenceBusy] = useState(false);

  async function improveSummary() {
    const text = draft?.summary?.trim();
    if (!text || text.length < 10 || text.length > 400) {
      setSaveMessage(i18n.language === 'en' ? 'Enter 10–400 characters in the summary first.' : 'Önce özete 10–400 karakter yaz.');
      return;
    }
    setSentenceBusy(true); setSaveMessage('');
    try {
      const result = await runAuthenticated((token) => request('cv', 'sentence/improve', { method: 'POST', token, body: { text, language: i18n.language === 'en' ? 'en' : 'tr' } }));
      updateField('summary', result.text);
      setSaveMessage(i18n.language === 'en' ? 'Review the draft before saving it.' : 'Taslağı kaydetmeden önce kontrol et.');
    } catch (failure) { setSaveMessage(failure.message); }
    finally { setSentenceBusy(false); }
  }

  function printSinglePage() {
    const page = document.getElementById('cv-print-document');
    if (!page) return;
    const usableHeight = 297 * 96 / 25.4;
    if (page.scrollHeight > usableHeight + 4) {
      setSaveMessage(i18n.language === 'en'
        ? 'This CV exceeds one A4 page. Shorten text or hide sections before saving the PDF.'
        : 'Bu CV tek A4 sayfasını aşıyor. PDF kaydetmeden önce metni kısalt veya bölüm gizle.');
      return;
    }
    window.print();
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
      if (active) {
        setError(failure.message);
      }
    }).finally(() => {
      if (active) {
        setLoading(false);
      }
    });
    return () => { active = false; };
  }, [runAuthenticated]);

  function updateField(name, value) {
    setDirty(true);
    setSaveMessage('');
    setDraft((current) => ({ ...current, [name]: value }));
  }

  async function selectPhoto(file) {
    if (!file) return;
    setPhotoBusy(true);
    setSaveMessage('');
    try {
      updateField('photoDataUrl', await prepareCvPhoto(file));
    } catch (failure) {
      setSaveMessage(failure.message);
    } finally {
      setPhotoBusy(false);
    }
  }

  function updateEntry(sectionId, entryId, name, value) {
    setDirty(true);
    setSaveMessage('');
    setDraft((current) => ({ ...current, [sectionId]: current[sectionId].map((entry) => entry.id === entryId ? { ...entry, [name]: value } : entry) }));
  }

  function addEntry(sectionId) {
    setDirty(true);
    setSaveMessage('');
    const entry = { id: crypto.randomUUID(), title: '', subtitle: '', startDate: '', endDate: '', description: '', link: '' };
    setDraft((current) => ({ ...current, [sectionId]: [...current[sectionId], entry] }));
  }

  function removeEntry(sectionId, entryId) {
    setDirty(true);
    setSaveMessage('');
    setDraft((current) => ({ ...current, [sectionId]: current[sectionId].filter((entry) => entry.id !== entryId) }));
  }

  function toggleSection(id) {
    setDirty(true);
    setSaveMessage('');
    setDraft((current) => ({ ...current, sections: current.sections.map((section) => section.id === id ? { ...section, visible: !section.visible } : section) }));
  }

  function moveSection(index, direction) {
    const next = index + direction;
    if (next < 0 || next >= draft.sections.length) {
      return;
    }
    setDirty(true);
    setSaveMessage('');
    setDraft((current) => {
      const sections = [...current.sections];
      [sections[index], sections[next]] = [sections[next], sections[index]];
      return { ...current, sections };
    });
  }

  async function selectDraft(id) {
    if (dirty && !(await confirm(i18n.t('Kaydedilmemiş değişiklikler kaybolacak. Devam edilsin mi?'), { confirmLabel: i18n.t('Evet, devam et'), danger: false }))) {
      return;
    }
    const saved = savedDrafts.find((item) => item.id === id);
    if (!saved) {
      return;
    }
    setDraft(normalizeSavedDraft(saved, createCvDraft(original)));
    setSelectedId(saved.id);
    setDraftName(saved.name);
    setDirty(false);
    setSaveMessage('');
  }

  async function startNewDraft() {
    if (dirty && !(await confirm(i18n.t('Kaydedilmemiş değişiklikler kaybolacak. Yeni CV açılsın mı?'), { confirmLabel: i18n.t('Evet, devam et'), danger: false }))) {
      return;
    }
    setDraft(createCvDraft(original));
    setSelectedId(null);
    setDraftName(i18n.t('Yeni CV'));
    setDirty(false);
    setSaveMessage('');
  }

  async function saveDraft() {
    if (!draftName.trim()) {
      setSaveMessage(i18n.t('CV için bir ad gir.'));
      return;
    }
    const problem = validateCvDraft(draft);
    if (problem) {
      setSaveMessage(problem);
      return;
    }
    setSaving(true);
    setSaveMessage('');
    try {
      const details = { name: draftName.trim(), template: draft.template, content: draft };
      const saved = await runAuthenticated((token) => selectedId
        ? cvDraftApi.update(token, selectedId, details)
        : cvDraftApi.create(token, details));
      setSavedDrafts((current) => [saved, ...current.filter((item) => item.id !== saved.id)]);
      setSelectedId(saved.id);
      setDraftName(saved.name);
      setDirty(false);
      setSaveMessage(i18n.t('CV taslağı kaydedildi.'));
    } catch (failure) {
      setSaveMessage(failure.message);
    } finally {
      setSaving(false);
    }
  }

  async function deleteDraft() {
    if (!selectedId || !(await confirm(i18n.t('Bu CV taslağı silinsin mi? Profil bilgilerin etkilenmez.')))) {
      return;
    }
    try {
      await runAuthenticated((token) => cvDraftApi.remove(token, selectedId));
      setSavedDrafts((current) => current.filter((item) => item.id !== selectedId));
      setDraft(createCvDraft(original));
      setSelectedId(null);
      setDraftName(i18n.t('Yeni CV'));
      setDirty(false);
      setSaveMessage(i18n.t('CV taslağı silindi.'));
    } catch (failure) {
      setSaveMessage(failure.message);
    }
  }

  if (loading) {
    return <main className="mx-auto max-w-7xl p-8 text-base text-muted">{i18n.t("CV oluşturucu yükleniyor...")}</main>;
  }
  if (error) {
    return <main className="mx-auto max-w-7xl p-8"><p role="alert" className="rounded-md border border-danger/40 bg-danger-bg p-4 text-sm text-danger">{error}</p><button type="button" onClick={onBack} className="mt-4 text-sm font-semibold text-link">{i18n.t("Profilime dön")}</button></main>;
  }
  if (!draft) {
    return null;
  }

  const sectionLabels = Object.fromEntries(sectionDefinitions.map((section) => [section.id, i18n.t(section.label)]));
  const tab = (id) => `min-h-11 rounded-md px-3 text-sm font-semibold transition-colors ${activeSection === id ? 'bg-ink text-white' : 'border border-line-strong bg-surface text-ink hover:bg-wash'}`;
  const iconBtn = 'inline-flex size-11 items-center justify-center rounded-md text-link hover:bg-wash disabled:opacity-30';
  return <main className="cv-builder mx-auto max-w-7xl px-5 py-10 text-ink sm:px-8 md:py-16">
    <button type="button" onClick={onBack} className="cv-builder-back inline-flex min-h-11 items-center gap-2 rounded-md pr-3 text-sm font-semibold text-link hover:text-ink"><ArrowLeft size={17} aria-hidden="true" />{i18n.t("Profilime dön")}</button>
    <div className="cv-builder-toolbar page-in mt-4 flex flex-wrap items-end justify-between gap-6">
      <div className="max-w-2xl"><h1 className="font-display text-4xl font-semibold text-ink sm:text-5xl">{i18n.t("CV Oluşturucu")}</h1><p className="mt-4 max-w-[56ch] text-base leading-7 text-muted">{i18n.t("Bilgilerin profilinden alındı. Buradaki düzenlemeler profil kayıtlarını değiştirmez.")}</p></div>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={async () => { if (await confirm(i18n.t("Bu CV’deki düzenlemeler profil verileriyle değiştirilsin mi?"), { confirmLabel: i18n.t("Evet, sıfırla") })) { setDraft(createCvDraft(original)); setDirty(true); setSaveMessage(''); } }} className={outlineBtn}><RotateCcw size={16} aria-hidden="true" />{i18n.t("Profilden sıfırla")}</button><button type="button" onClick={printSinglePage} className={primaryBtn}><FileDown size={17} aria-hidden="true" />{i18n.t("PDF olarak kaydet")}</button></div>
    </div>
    <div className="cv-builder-grid mt-12 grid items-start gap-12 xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
      <div className="cv-editor-pane space-y-10">
        <section className="border-t-2 border-ink pt-4">
          <div className="flex items-center justify-between gap-2"><h2 className={blockHead}>{i18n.t("CV taslaklarım")}</h2><button type="button" onClick={startNewDraft} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-link hover:text-ink"><Plus size={16} aria-hidden="true" />{i18n.t("Yeni CV")}</button></div>
          {savedDrafts.length > 0 && <label className="mt-2 block text-sm font-semibold text-ink">{i18n.t("Kayıtlı CV’yi aç")}<select value={selectedId || ''} onChange={(event) => selectDraft(event.target.value)} className={`${inputClass} font-normal`}><option value="" disabled>{i18n.t("CV seç")}</option>{savedDrafts.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>}
          <div className="mt-3"><Field label={i18n.t("CV adı")} maxLength={cvLimits.name} value={draftName} onChange={(value) => { setDraftName(value); setDirty(true); setSaveMessage(''); }} /></div>
          <div className="mt-4 flex flex-wrap gap-3"><button type="button" disabled={saving} onClick={saveDraft} className={primaryBtn}><Save size={16} aria-hidden="true" />{saving ? 'Kaydediliyor...' : selectedId ? i18n.t("Değişiklikleri kaydet") : i18n.t("CV taslağını kaydet")}</button>{selectedId && <button type="button" onClick={deleteDraft} className="inline-flex min-h-11 items-center rounded-md border border-danger/40 px-4 text-sm font-semibold text-danger hover:bg-danger-bg">{i18n.t("Taslağı sil")}</button>}</div>
          {saveMessage && <p role="status" className="mt-3 text-sm leading-6 text-ink">{saveMessage}</p>}
          {dirty && <p className="mt-2 flex items-center gap-2 text-sm text-accent-ink"><span className="size-2 bg-accent" aria-hidden="true" />{i18n.t("Kaydedilmemiş değişiklikler var.")}</p>}
        </section>
        <section className="border-t-2 border-ink pt-4"><h2 className={blockHead}>{i18n.t("Şablon seç")}</h2><div role="group" aria-label={i18n.t("Şablon seç")} className="mt-3 divide-y divide-line border-y border-line">{templateDefinitions.map((template) => { const selected = draft.template === template.id; return <button key={template.id} type="button" aria-pressed={selected} onClick={() => updateField('template', template.id)} className={`flex w-full items-start gap-3 px-3 py-4 text-left transition-colors ${selected ? 'bg-wash' : 'hover:bg-wash/60'}`}><span className={`mt-1.5 size-2.5 shrink-0 ${selected ? 'bg-accent' : 'border border-line-strong'}`} aria-hidden="true" /><span className="min-w-0"><span className="block text-base font-semibold text-ink">{i18n.t(template.name)}</span><span className="mt-0.5 block text-sm leading-5 text-muted">{i18n.t(template.description)}</span></span></button>; })}</div></section>
        <section className="border-t-2 border-ink pt-4"><h2 className={blockHead}>{i18n.t("CV bölümleri")}</h2><p className="mt-1 text-sm text-muted">{i18n.t("Sırayı değiştir veya yalnızca bu CV’de gizle.")}</p><ul className="mt-3 divide-y divide-line border-y border-line">{draft.sections.map((section, index) => <li key={section.id} className="flex items-center gap-1 py-1 pl-1"><button type="button" onClick={() => setActiveSection(section.id)} className={`min-h-11 min-w-0 flex-1 truncate rounded-md px-2 text-left text-base ${section.visible ? 'font-semibold text-ink' : 'text-soft line-through'}`}>{sectionLabels[section.id]}</button><button type="button" onClick={() => toggleSection(section.id)} className={iconBtn} aria-label={`${sectionLabels[section.id]} bölümünü ${section.visible ? 'gizle' : i18n.t("göster")}`}>{section.visible ? <Eye size={17} aria-hidden="true" /> : <EyeOff size={17} aria-hidden="true" />}</button><button type="button" disabled={index === 0} onClick={() => moveSection(index, -1)} className={iconBtn} aria-label={`${sectionLabels[section.id]} bölümünü yukarı taşı`}><ArrowUp size={16} aria-hidden="true" /></button><button type="button" disabled={index === draft.sections.length - 1} onClick={() => moveSection(index, 1)} className={iconBtn} aria-label={`${sectionLabels[section.id]} bölümünü aşağı taşı`}><ArrowDown size={16} aria-hidden="true" /></button></li>)}</ul></section>
        <section className="border-t-2 border-ink pt-4"><div className="flex flex-wrap gap-2"><button type="button" onClick={() => setActiveSection('personal')} className={tab('personal')}>{i18n.t("İletişim")}</button>{draft.sections.map((section) => <button key={section.id} type="button" onClick={() => setActiveSection(section.id)} className={tab(section.id)}>{sectionLabels[section.id]}</button>)}</div>
          <div className="mt-6">
          {activeSection === 'personal' && <div className="space-y-4"><div className="border-b border-line pb-5"><label className="block text-sm font-semibold text-ink">{t("CV fotoğrafı (isteğe bağlı)")}<input type="file" accept="image/jpeg,image/png" disabled={photoBusy} onChange={(event) => { selectPhoto(event.target.files?.[0]); event.target.value = ''; }} className="mt-2 block w-full text-sm font-normal text-muted file:mr-3 file:min-h-10 file:rounded-md file:border file:border-line-strong file:bg-surface file:px-3 file:text-sm file:font-semibold file:text-ink" /></label>{draft.photoDataUrl && <div className="mt-3 flex items-center gap-3"><img src={draft.photoDataUrl} alt={i18n.t("CV fotoğrafı önizlemesi")} className="h-16 w-16 rounded-md object-cover" /><button type="button" onClick={() => updateField('photoDataUrl', '')} className="min-h-11 text-sm font-semibold text-danger">{t("Fotoğrafı kaldır")}</button></div>}{photoBusy && <p role="status" className="mt-2 text-sm text-muted">{t("Fotoğraf hazırlanıyor...")}</p>}</div><Field label="Ad Soyad" value={draft.fullName} onChange={(value) => updateField('fullName', value)} /><Field label="Mesleki unvan" value={draft.title} onChange={(value) => updateField('title', value)} /><Field label="E-posta" value={draft.email} onChange={(value) => updateField('email', value)} /><Field label="Telefon" value={draft.phone} onChange={(value) => updateField('phone', value)} /><Field label="Konum" value={draft.location} onChange={(value) => updateField('location', value)} /><Field label="LinkedIn" value={draft.linkedIn} onChange={(value) => updateField('linkedIn', value)} /><Field label="GitHub" value={draft.gitHub} onChange={(value) => updateField('gitHub', value)} /><Field label="Portfolyo" value={draft.portfolio} onChange={(value) => updateField('portfolio', value)} /></div>}
          {activeSection === 'summary' && <div><Field label={i18n.t("Kısa özet")} multiline maxLength={cvLimits.summary} value={draft.summary} onChange={(value) => updateField('summary', value)} /><button type="button" disabled={sentenceBusy} onClick={improveSummary} className={`${outlineBtn} mt-3`}><Sparkles size={16} aria-hidden="true" />{sentenceBusy ? (i18n.language === 'en' ? 'Improving…' : 'Güçlendiriliyor…') : (i18n.language === 'en' ? 'Improve this sentence with AI' : 'Bu metni yapay zekâ ile güçlendir')}</button><p className="mt-2 text-sm text-muted">{i18n.language === 'en' ? 'The current summary is sent for editing and is not saved automatically.' : 'Mevcut özet düzenleme için gönderilir; otomatik kaydedilmez.'}</p></div>}
          {activeSection !== 'personal' && activeSection !== 'summary' && <EntryEditor sectionId={activeSection} entries={draft[activeSection]} updateEntry={updateEntry} removeEntry={removeEntry} addEntry={addEntry} />}
          </div>
        </section>
      </div>
      <section className="cv-preview-pane min-w-0 xl:sticky xl:top-24"><div className="cv-preview-heading mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t-2 border-ink pt-4"><h2 className={blockHead}>{i18n.t("Canlı önizleme")}</h2><span className="text-sm text-muted">{i18n.t("A4 · PDF çıktısında yalnızca CV görünür")}</span></div><div className="cv-paper-frame rounded-md bg-wash p-3 sm:p-6"><CvDocument draft={draft} /></div><p className="cv-preview-note mt-3 max-w-[70ch] text-sm leading-6 text-muted">{i18n.t("PDF olarak kaydet düğmesi tarayıcının yazdırma penceresini açar. Hedef olarak “PDF olarak kaydet” seç.")}</p></section>
    </div>
    {confirmDialog}
  </main>;
}
