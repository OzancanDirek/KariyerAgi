import i18n from '../../i18n.js';
import { createContext, useContext, useState } from 'react';
import { ArrowLeft, Check, ChevronRight, CircleAlert, Plus, Trash2 } from 'lucide-react';
import { courseIssues, questionReady } from '../admin/adminContent.js';
import { Mark, btnOutline, btnPrimary, btnSmall, field, label as labelCls } from '../marketplace/employerUi.jsx';
import { L } from '../marketplace/recruitment.js';
import { revealControl } from '../../shared/forms/ValidatedForm.jsx';

// Eksik listesinden bir maddeye tıklanınca boş alanlar kırmızı işaretlenir.
const ShowMissing = createContext(false);
export const pair = () => ({ tr: '', en: '' });
const identifier = (prefix) => `${prefix}-${crypto.randomUUID()}`;
const newQuestion = () => ({ id: identifier('q'), prompt: pair(), options: Array.from({ length: 4 }, pair), answer: 0, explanation: pair() });
export const newSection = () => ({ id: identifier('s'), title: pair(), questionsPerAttempt: 5, lesson: [{ text: pair() }], questions: Array.from({ length: 5 }, newQuestion) });

// Aynı metnin Türkçesi ve İngilizcesi hep yan yana durur.
function Bilingual({ label, value, onChange, rows = 0, hideLabel = false }) {
  const showMissing = useContext(ShowMissing);
  const missing = (lang) => showMissing && !value?.[lang]?.trim();
  const input = (lang, flag) => <label className="relative block"><span className="sr-only">{label} ({flag})</span><span aria-hidden="true" className="absolute left-3 top-[19px] text-sm font-semibold text-soft">{flag}</span>{rows
    ? <textarea rows={rows} aria-invalid={missing(lang) || undefined} value={value?.[lang] ?? ''} onChange={(event) => onChange(lang, event.target.value)} className={`${field} !pl-11 leading-7`} />
    : <input aria-invalid={missing(lang) || undefined} value={value?.[lang] ?? ''} onChange={(event) => onChange(lang, event.target.value)} className={`${field} !pl-11`} />}{missing(lang) && <span className="mt-1 block text-sm font-semibold text-danger">{L('Bu alan boş bırakılamaz.', 'This field cannot be empty.')}</span>}</label>;
  return <div role="group" aria-label={label}>{!hideLabel && <p className={labelCls}>{label}</p>}<div className="grid gap-x-3 md:grid-cols-2">{input('tr', 'TR')}{input('en', 'EN')}</div></div>;
}

function Question({ question, index, open, onToggle, onChange, onRemove }) {
  const ready = questionReady(question);
  const text = question.prompt?.[i18n.language === 'en' ? 'en' : 'tr'];
  return <li>
    <button type="button" aria-expanded={open} onClick={onToggle} className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left hover:bg-wash sm:px-5">{ready ? <Check size={20} className="shrink-0 text-ok" aria-label={L('Tamam', 'Complete')} /> : <CircleAlert size={20} className="shrink-0 text-accent-ink" aria-label={L('Eksik', 'Incomplete')} />}<span className="min-w-0 flex-1 truncate text-base font-semibold text-ink">{index + 1}. {text || L('Yeni soru', 'New question')}</span><ChevronRight size={18} className={`shrink-0 text-soft transition-transform ${open ? 'rotate-90' : ''}`} aria-hidden="true" /></button>
    {open && <div className="space-y-5 border-t border-line bg-paper px-4 py-5 sm:px-5">
      <Bilingual label={L('Soru', 'Question')} value={question.prompt} rows={2} onChange={(lang, value) => onChange((next) => { next.prompt[lang] = value; })} />
      <fieldset><legend className={labelCls}>{L('Seçenekler (doğru olanı işaretle)', 'Options (tick the correct one)')}</legend>{question.options?.map((option, position) => <div key={position} className="flex items-start gap-3"><label className="mt-2 flex size-11 shrink-0 items-center justify-center"><input type="radio" name={`dogru-${question.id}`} checked={question.answer === position} onChange={() => onChange((next) => { next.answer = position; })} aria-label={L(`${position + 1}. seçenek doğru`, `Option ${position + 1} is correct`)} className="size-5 accent-ok" /></label><div className="min-w-0 flex-1"><Bilingual hideLabel label={L(`Seçenek ${position + 1}`, `Option ${position + 1}`)} value={option} onChange={(lang, value) => onChange((next) => { next.options[position][lang] = value; })} /></div></div>)}</fieldset>
      <Bilingual label={L('Neden doğru? (cevaptan sonra gösterilir)', 'Why is it correct? (shown after answering)')} value={question.explanation} rows={2} onChange={(lang, value) => onChange((next) => { (next.explanation ??= pair())[lang] = value; })} />
      <button type="button" onClick={onRemove} className={`${btnSmall} text-danger`}><Trash2 size={16} aria-hidden="true" />{L('Soruyu sil', 'Delete question')}</button>
    </div>}
  </li>;
}

export function CourseEditor({ bank, isNew, skills, dirty, busy, onChange, onSave, onBack }) {
  const [part, setPart] = useState(-1);
  const [openQuestion, setOpenQuestion] = useState(null);
  const [showMissing, setShowMissing] = useState(false);
  const issues = courseIssues(bank);
  const index = Math.min(part, bank.sections.length - 1);
  const section = index >= 0 ? bank.sections[index] : null;
  const lang = i18n.language === 'en' ? 'en' : 'tr';
  const inPart = (mutate) => onChange((next) => mutate(next.sections[index]));
  function goToIssue(issue) {
    setShowMissing(true);
    go(issue.section, issue.question);
    setTimeout(() => revealControl(document.querySelector('[data-course-editor] [aria-invalid="true"]')), 60);
  }
  const go = (target, question = null) => { setPart(target); setOpenQuestion(question === null ? null : bank.sections[target]?.questions[question]?.id ?? null); };
  const parts = [{ id: 'info', at: -1, text: L('Ders bilgisi', 'Course details') }, ...bank.sections.map((item, position) => ({ id: item.id, at: position, text: item.title?.[lang] || L(`${position + 1}. bölüm`, `Section ${position + 1}`) }))];
  const card = 'rounded-md border border-line-strong bg-surface p-5 sm:p-6';
  return <ShowMissing.Provider value={showMissing}><div data-course-editor="">
    <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-2 text-base font-semibold text-link hover:text-ink"><ArrowLeft size={18} aria-hidden="true" />{L('Derslere dön', 'Back to courses')}</button>
    <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-3"><div className="min-w-0 flex-1 basis-64"><h1 className="font-display text-3xl font-semibold leading-tight text-ink [overflow-wrap:anywhere]">{bank.title?.[lang] || (isNew ? L('Yeni ders', 'New course') : bank.skillName)}</h1><p className="mt-1 flex flex-wrap items-center gap-x-4"><Mark tone={bank.published ? 'bg-ok' : 'bg-accent'}>{bank.published ? i18n.t('Yayında') : i18n.t('Taslak')}</Mark>{dirty && <span className="text-sm text-muted">{L('Kaydedilmemiş değişiklik var', 'Unsaved changes')}</span>}</p></div>
      <div className="flex w-full flex-wrap gap-2 sm:w-auto"><button type="button" disabled={busy} onClick={() => onSave(false)} className={`${btnOutline} max-sm:flex-1`}>{bank.published ? L('Yayından kaldır', 'Unpublish') : L('Taslağı kaydet', 'Save draft')}</button><button type="button" disabled={busy || issues.length > 0 || (bank.published && !dirty)} onClick={() => onSave(true)} className={`${btnPrimary} max-sm:flex-1`}>{busy ? i18n.t('Kaydediliyor...') : bank.published ? i18n.t('Değişiklikleri kaydet') : L('Yayınla', 'Publish')}</button></div></div>
    <div className="mt-6 grid items-start gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
      <div className="space-y-4 lg:sticky lg:top-6">
        <nav aria-label={L('Dersin bölümleri', 'Course sections')} className="rounded-md border border-line-strong bg-surface p-2"><ol>{parts.map((item) => { const wrong = issues.filter((issue) => issue.section === item.at).length; return <li key={item.id}><button type="button" aria-current={index === item.at ? 'step' : undefined} onClick={() => go(item.at)} className={`flex min-h-12 w-full items-center gap-3 rounded-[5px] px-3 text-left text-base ${index === item.at ? 'bg-ink font-semibold text-white' : 'text-ink hover:bg-wash'}`}>{wrong ? <CircleAlert size={18} className={`shrink-0 ${index === item.at ? 'text-accent' : 'text-accent-ink'}`} aria-label={L('Eksik var', 'Incomplete')} /> : <Check size={18} className={`shrink-0 ${index === item.at ? 'text-white' : 'text-ok'}`} aria-label={L('Tamam', 'Complete')} />}<span className="min-w-0 truncate">{item.text}</span></button></li>; })}</ol><button type="button" disabled={bank.sections.length >= 20} onClick={() => { onChange((next) => { next.sections.push(newSection()); }); setPart(bank.sections.length); setOpenQuestion(null); }} className="flex min-h-12 w-full items-center gap-3 rounded-[5px] px-3 text-left text-base font-semibold text-link hover:bg-wash"><Plus size={18} aria-hidden="true" />{L('Bölüm ekle', 'Add section')}</button></nav>
        <section aria-labelledby="ready-title" className="rounded-md border border-line-strong bg-surface p-4"><h2 id="ready-title" className="font-sans text-base font-semibold tracking-normal text-ink">{issues.length ? L(`Yayın için ${issues.length} eksik`, `${issues.length} left before publishing`) : L('Yayına hazır', 'Ready to publish')}</h2>{issues.length > 0 && <ul className="mt-2">{issues.slice(0, 5).map((issue, position) => <li key={position}><button type="button" onClick={() => goToIssue(issue)} className="min-h-10 w-full text-left text-sm leading-5 text-link hover:text-ink hover:underline">{issue.section >= 0 ? L(`${issue.section + 1}. bölüm: `, `Section ${issue.section + 1}: `) : ''}{issue.text}</button></li>)}</ul>}</section>
      </div>
      {!section ? <section className={`${card} space-y-6`}><h2 className="font-display text-2xl font-semibold text-ink">{L('Ders bilgisi', 'Course details')}</h2>
        <label className={labelCls}>{L('Hangi beceriyi öğretiyor?', 'Which skill does it teach?')}<select disabled={!isNew} aria-invalid={(showMissing && !bank.skillName) || undefined} value={bank.skillName ?? ''} onChange={(event) => onChange((next) => { next.skillName = event.target.value; })} className={field}><option value="">{i18n.t('Beceri seç')}</option>{!isNew && !skills.some((skill) => skill.name === bank.skillName) && <option value={bank.skillName}>{bank.skillName}</option>}{skills.map((skill) => <option key={skill.id} value={skill.name}>{i18n.t(skill.name)}</option>)}</select></label>
        {!bank.published && bank.source === 'ai' && <div className="rounded-md border border-line-strong bg-wash p-4"><p className="text-base leading-7 text-ink">{L('Bu dersi ve soruları yapay zekâ hazırladı. Metni, doğru cevapları ve açıklamaları kontrol et. Yayınlarsan bu beceriyi eklemek isteyen adaylar testi geçmek zorunda kalır.', 'AI prepared this course and its questions. Check the text, the correct answers and the explanations. If you publish it, candidates must pass the test to add this skill.')}</p><label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-base font-semibold text-ink"><input type="checkbox" className="size-5 accent-ink" checked={Boolean(bank.practice)} onChange={(event) => onChange((next) => { next.practice = event.target.checked; })} />{L('Onaylanana kadar adaylar alıştırma olarak çözebilsin', 'Let candidates use it as practice until it is approved')}</label></div>}
        <Bilingual label={L('Ders adı', 'Course name')} value={bank.title} onChange={(key, value) => onChange((next) => { next.title[key] = value; })} /></section>
        : <div className="min-w-0 space-y-4">
          <section className={`${card} space-y-6`}>
            <Bilingual label={L('Bölüm adı', 'Section name')} value={section.title} onChange={(key, value) => inPart((next) => { next.title[key] = value; })} />
            <div><h2 className="font-display text-2xl font-semibold text-ink">{L('Ders metni', 'Lesson')}</h2>{section.lesson.map((paragraph, position) => <div key={position} className="mt-4 border-t border-line pt-4 first-of-type:border-0 first-of-type:pt-0"><div className="flex items-center justify-between"><p className={labelCls}>{L(`${position + 1}. paragraf`, `Paragraph ${position + 1}`)}</p>{section.lesson.length > 1 && <button type="button" onClick={() => inPart((next) => { next.lesson.splice(position, 1); })} aria-label={L(`${position + 1}. paragrafı sil`, `Delete paragraph ${position + 1}`)} className="flex size-11 items-center justify-center rounded-md text-danger hover:bg-danger-bg"><Trash2 size={17} aria-hidden="true" /></button>}</div><Bilingual hideLabel rows={4} label={L(`${position + 1}. paragraf`, `Paragraph ${position + 1}`)} value={paragraph.text} onChange={(key, value) => inPart((next) => { (next.lesson[position].text ??= pair())[key] = value; })} />{typeof paragraph.code === 'string' && <label className={`${labelCls} mt-3`}>{L('Kod örneği', 'Code example')}<textarea rows={Math.min(10, paragraph.code.split('\n').length + 1)} spellCheck={false} value={paragraph.code} onChange={(event) => inPart((next) => { next.lesson[position].code = event.target.value; })} className={`${field} font-mono !text-sm leading-6`} /></label>}</div>)}
              <button type="button" onClick={() => inPart((next) => { next.lesson.push({ text: pair() }); })} className={`${btnSmall} mt-4`}><Plus size={16} aria-hidden="true" />{L('Paragraf ekle', 'Add paragraph')}</button></div>
          </section>
          <section className="rounded-md border border-line-strong bg-surface"><div className="flex items-center justify-between gap-3 p-4 sm:px-5"><h2 className="font-display text-2xl font-semibold text-ink">{L(`${section.questions.length} soru`, `${section.questions.length} questions`)}</h2><button type="button" disabled={section.questions.length >= 50} onClick={() => { const added = newQuestion(); inPart((next) => { next.questions.push(added); }); setOpenQuestion(added.id); }} className={btnSmall}><Plus size={16} aria-hidden="true" />{L('Soru ekle', 'Add question')}</button></div>
            <ul className="divide-y divide-line border-t border-line">{section.questions.map((question, position) => <Question key={question.id} question={question} index={position} open={openQuestion === question.id} onToggle={() => setOpenQuestion((current) => current === question.id ? null : question.id)} onChange={(mutate) => inPart((next) => mutate(next.questions[position]))} onRemove={() => inPart((next) => { next.questions.splice(position, 1); })} />)}</ul></section>
          <button type="button" onClick={() => { onChange((next) => { next.sections.splice(index, 1); }); go(index - 1); }} className={`${btnSmall} text-danger`}><Trash2 size={16} aria-hidden="true" />{L('Bu bölümü sil', 'Delete this section')}</button>
        </div>}
    </div>
  </div></ShowMissing.Provider>;
}
