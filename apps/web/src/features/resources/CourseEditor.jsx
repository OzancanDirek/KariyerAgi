import i18n from '../../i18n.js';
import { createContext, useContext, useState } from 'react';
import { courseIssues, questionReady } from '../admin/adminContent.js';
import { Scene } from '../../design/Scene.jsx';
import { Ic } from '../../design/icons.jsx';
import { Back } from '../../design/ui.jsx';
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
  const input = (lang, flag) => <label className="f bi"><span className="sr">{label} ({flag})</span><span aria-hidden="true" className="flag">{flag}</span>{rows
    ? <textarea rows={rows} aria-invalid={missing(lang) || undefined} value={value?.[lang] ?? ''} onChange={(event) => onChange(lang, event.target.value)} className="short" />
    : <input aria-invalid={missing(lang) || undefined} value={value?.[lang] ?? ''} onChange={(event) => onChange(lang, event.target.value)} />}{missing(lang) && <span className="err">{L('Bu alan boş bırakılamaz.', 'This field cannot be empty.')}</span>}</label>;
  return <div role="group" aria-label={label} className="stack bigap">{!hideLabel && <p className="flabel">{label}</p>}<div className="two">{input('tr', 'TR')}{input('en', 'EN')}</div></div>;
}

function State({ ok }) {
  return <span className={`vi ${ok ? 'v-ok' : 'v-am'}`} role="img" aria-label={ok ? L('Tamam', 'Complete') : L('Eksik', 'Incomplete')}><Ic n={ok ? 'ok' : 'warn'} s={18} /></span>;
}

function Question({ question, index, open, onToggle, onChange, onRemove }) {
  const text = question.prompt?.[i18n.language === 'en' ? 'en' : 'tr'];
  return <li>
    <button type="button" aria-expanded={open} onClick={onToggle} className="qhead"><State ok={questionReady(question)} /><b className="truncate">{index + 1}. {text || L('Yeni soru', 'New question')}</b><Ic n="next" s={18} /></button>
    {open && <div className="stack g22 qbody">
      <Bilingual label={L('Soru', 'Question')} value={question.prompt} rows={2} onChange={(lang, value) => onChange((next) => { next.prompt[lang] = value; })} />
      <fieldset className="stack"><legend className="flabel">{L('Seçenekler (doğru olanı işaretle)', 'Options (tick the correct one)')}</legend>{question.options?.map((option, position) => <div key={position} className={`optrow ${question.answer === position ? 'right' : ''}`}><label><input type="radio" name={`dogru-${question.id}`} checked={question.answer === position} onChange={() => onChange((next) => { next.answer = position; })} aria-label={L(`${position + 1}. seçenek doğru`, `Option ${position + 1} is correct`)} /></label><Bilingual hideLabel label={L(`Seçenek ${position + 1}`, `Option ${position + 1}`)} value={option} onChange={(lang, value) => onChange((next) => { next.options[position][lang] = value; })} /></div>)}</fieldset>
      <Bilingual label={L('Neden doğru? (cevaptan sonra gösterilir)', 'Why is it correct? (shown after answering)')} value={question.explanation} rows={2} onChange={(lang, value) => onChange((next) => { (next.explanation ??= pair())[lang] = value; })} />
      <button type="button" onClick={onRemove} className="btn g sm danger self"><Ic n="bin" s={18} />{L('Soruyu sil', 'Delete question')}</button>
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
  const flawed = (at) => issues.some((issue) => issue.section === at);
  return <ShowMissing.Provider value={showMissing}><div data-course-editor="">
    <Back onClick={onBack}>{L('Derslere dön', 'Back to courses')}</Back>
    <div className="ph row sp wrap"><div className="stack tight2 grow"><h1 className="brk">{bank.title?.[lang] || (isNew ? L('Yeni ders', 'New course') : bank.skillName)}</h1><p className="row wrap"><span className={`tag ${bank.published ? 'ok' : 'am'}`}>{bank.published ? i18n.t('Yayında') : i18n.t('Taslak')}</span>{dirty && <span className="sm dim">{L('Kaydedilmemiş değişiklik var', 'Unsaved changes')}</span>}</p></div>
      <div className="row wrap decide"><button type="button" disabled={busy} onClick={() => onSave(false)} className="btn g">{bank.published ? L('Yayından kaldır', 'Unpublish') : L('Taslağı kaydet', 'Save draft')}</button><button type="button" disabled={busy || issues.length > 0 || (bank.published && !dirty)} onClick={() => onSave(true)} className="btn a">{busy ? i18n.t('Kaydediliyor...') : bank.published ? i18n.t('Değişiklikleri kaydet') : L('Yayınla', 'Publish')}</button></div></div>
    <div className="edg">
      <div className="stack g18 stickcol">
        <section className="card left"><Scene name="shelf" eager state={{ b: bank.sections.map((_, position) => (flawed(position) ? 0 : 1)), sel: index }} label={L(`Dersin ${bank.sections.length} bölümü rafta; sarı olanlar eksik`, `${bank.sections.length} sections on the shelf; amber ones are incomplete`)} />
          <nav aria-label={L('Dersin bölümleri', 'Course sections')} className="toc parts"><ol>{parts.map((item) => <li key={item.id}><button type="button" aria-current={index === item.at ? 'step' : undefined} onClick={() => go(item.at)}><State ok={!flawed(item.at)} /><span className="truncate">{item.text}</span></button></li>)}</ol><button type="button" disabled={bank.sections.length >= 20} onClick={() => { onChange((next) => { next.sections.push(newSection()); }); setPart(bank.sections.length); setOpenQuestion(null); }} className="addp"><Ic n="plus" s={20} />{L('Bölüm ekle', 'Add section')}</button></nav></section>
        <section aria-labelledby="ready-title" className={`card stack ready ${issues.length ? '' : 'better'}`}><h2 id="ready-title" className="h3">{issues.length ? L(`Yayın için ${issues.length} eksik`, `${issues.length} left before publishing`) : L('Yayına hazır', 'Ready to publish')}</h2>{issues.length > 0 && <ul>{issues.slice(0, 5).map((issue, position) => <li key={position}><button type="button" onClick={() => goToIssue(issue)} className="iss sm">{issue.section >= 0 ? L(`${issue.section + 1}. bölüm: `, `Section ${issue.section + 1}: `) : ''}{issue.text}</button></li>)}</ul>}</section>
      </div>
      {!section ? <section className="card stack g22"><h2>{L('Ders bilgisi', 'Course details')}</h2>
        <label className="f">{L('Hangi beceriyi öğretiyor?', 'Which skill does it teach?')}<select disabled={!isNew} aria-invalid={(showMissing && !bank.skillName) || undefined} value={bank.skillName ?? ''} onChange={(event) => onChange((next) => { next.skillName = event.target.value; })}><option value="">{i18n.t('Beceri seç')}</option>{!isNew && !skills.some((skill) => skill.name === bank.skillName) && <option value={bank.skillName}>{bank.skillName}</option>}{skills.map((skill) => <option key={skill.id} value={skill.name}>{i18n.t(skill.name)}</option>)}</select></label>
        {!bank.published && bank.source === 'ai' && <div className="sub-card stack"><p>{L('Bu dersi ve soruları yapay zekâ hazırladı. Metni, doğru cevapları ve açıklamaları kontrol et. Yayınlarsan bu beceriyi eklemek isteyen adaylar testi geçmek zorunda kalır.', 'AI prepared this course and its questions. Check the text, the correct answers and the explanations. If you publish it, candidates must pass the test to add this skill.')}</p><label className="ck"><input type="checkbox" checked={Boolean(bank.practice)} onChange={(event) => onChange((next) => { next.practice = event.target.checked; })} /><span>{L('Onaylanana kadar adaylar alıştırma olarak çözebilsin', 'Let candidates use it as practice until it is approved')}</span></label></div>}
        <Bilingual label={L('Ders adı', 'Course name')} value={bank.title} onChange={(key, value) => onChange((next) => { next.title[key] = value; })} /></section>
        : <div className="stack g18">
          <section className="card stack g22">
            <Bilingual label={L('Bölüm adı', 'Section name')} value={section.title} onChange={(key, value) => inPart((next) => { next.title[key] = value; })} />
            <h2>{L('Ders metni', 'Lesson')}</h2>{section.lesson.map((paragraph, position) => <div key={position} className="stack bigap para"><div className="row sp"><p className="flabel">{L(`${position + 1}. paragraf`, `Paragraph ${position + 1}`)}</p>{section.lesson.length > 1 && <button type="button" onClick={() => inPart((next) => { next.lesson.splice(position, 1); })} aria-label={L(`${position + 1}. paragrafı sil`, `Delete paragraph ${position + 1}`)} className="ico sm danger"><Ic n="bin" s={20} /></button>}</div><Bilingual hideLabel rows={4} label={L(`${position + 1}. paragraf`, `Paragraph ${position + 1}`)} value={paragraph.text} onChange={(key, value) => inPart((next) => { (next.lesson[position].text ??= pair())[key] = value; })} />{typeof paragraph.code === 'string' && <label className="f">{L('Kod örneği', 'Code example')}<textarea rows={Math.min(10, paragraph.code.split('\n').length + 1)} spellCheck={false} value={paragraph.code} onChange={(event) => inPart((next) => { next.lesson[position].code = event.target.value; })} className="code" /></label>}</div>)}
            <button type="button" onClick={() => inPart((next) => { next.lesson.push({ text: pair() }); })} className="btn g sm self"><Ic n="plus" s={18} />{L('Paragraf ekle', 'Add paragraph')}</button>
          </section>
          <section className="card qcard"><div className="row sp"><h2>{L(`${section.questions.length} soru`, `${section.questions.length} questions`)}</h2><button type="button" disabled={section.questions.length >= 50} onClick={() => { const added = newQuestion(); inPart((next) => { next.questions.push(added); }); setOpenQuestion(added.id); }} className="btn g sm"><Ic n="plus" s={18} />{L('Soru ekle', 'Add question')}</button></div>
            <ul>{section.questions.map((question, position) => <Question key={question.id} question={question} index={position} open={openQuestion === question.id} onToggle={() => setOpenQuestion((current) => current === question.id ? null : question.id)} onChange={(mutate) => inPart((next) => mutate(next.questions[position]))} onRemove={() => inPart((next) => { next.questions.splice(position, 1); })} />)}</ul></section>
          <button type="button" onClick={() => { onChange((next) => { next.sections.splice(index, 1); }); go(index - 1); }} className="btn g sm danger self"><Ic n="bin" s={18} />{L('Bu bölümü sil', 'Delete this section')}</button>
        </div>}
    </div>
  </div></ShowMissing.Provider>;
}
