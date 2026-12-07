import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { request } from '../../shared/api/request.js';

const pair = () => ({ tr: '', en: '' });
const identifier = (prefix) => `${prefix}-${crypto.randomUUID()}`;
const newQuestion = () => ({ id: identifier('q'), prompt: pair(), options: Array.from({ length: 4 }, pair), answer: 0, explanation: pair() });
const newSection = () => ({ id: identifier('s'), title: pair(), questionsPerAttempt: 5, lesson: [{ text: pair() }], questions: Array.from({ length: 5 }, newQuestion) });
const slug = (name) => name.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);
const editableBank = (source) => ({ ...source, sections: source.sections.map((section) => ({
  ...section,
  questions: section.questions.map((question) => ({
    ...question,
    options: question.options.map((option) => typeof option === 'string' ? { tr: option, en: option } : option),
  })),
})) });

function Field({ label, value, onChange, multiline = false, required = false }) {
  const classes = 'mt-1 w-full rounded-xl border border-[#D7E1EB] bg-white px-3 py-2 text-sm text-[#243B64]';
  return <label className="block text-xs font-semibold text-[#52627A]">{label}{multiline
    ? <textarea rows={3} required={required} value={value ?? ''} onChange={(event) => onChange(event.target.value)} className={classes} />
    : <input required={required} value={value ?? ''} onChange={(event) => onChange(event.target.value)} className={classes} />}</label>;
}

function Bilingual({ label, value, onChange, multiline = false }) {
  return <div className="grid gap-3 sm:grid-cols-2"><Field label={`${label} · TR`} value={value?.tr} onChange={(text) => onChange('tr', text)} multiline={multiline} /><Field label={`${label} · EN`} value={value?.en} onChange={(text) => onChange('en', text)} multiline={multiline} /></div>;
}

export function QuizManagementScreen({ runAuthenticated }) {
  const { i18n } = useTranslation();
  const en = i18n.language === 'en';
  const [items, setItems] = useState([]);
  const [skills, setSkills] = useState([]);
  const [bank, setBank] = useState(null);
  const [bankId, setBankId] = useState('');
  const [newId, setNewId] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    runAuthenticated((token) => Promise.all([
      request('quiz', 'manage', { token }), request('learning-resources', 'manage/skills', { token }),
    ])).then(([banks, catalog]) => { if (active) { setItems(banks); setSkills(catalog); } })
      .catch((cause) => { if (active) setError(cause.message); });
    return () => { active = false; };
  }, [runAuthenticated]);

  function change(mutator) {
    setBank((current) => { const next = structuredClone(current); mutator(next); return next; });
    setNotice('');
  }
  function start() {
    setBank({ id: '', version: 1, skillName: '', title: pair(), published: false, sections: [newSection(), newSection()] });
    setBankId(''); setNewId(true); setError(''); setNotice('');
  }
  async function edit(id) {
    setBusy(true); setError(''); setNotice('');
    try {
      const detail = await runAuthenticated((token) => request('quiz', `manage/${id}`, { token }));
      setBank(editableBank(detail)); setBankId(id); setNewId(false);
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  }
  async function save(publish) {
    const id = newId ? slug(bank.skillName || bank.title?.tr) : bankId;
    if (!id || id.length < 2) { setError(en ? 'Select a skill first.' : 'Önce bir beceri seç.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      const candidate = { ...bank, id, published: publish };
      const saved = await runAuthenticated((token) => request('quiz', `manage/${id}`, { method: 'PUT', token, body: candidate }));
      setBank(candidate); setBankId(id); setNewId(false);
      setItems((current) => [...current.filter((item) => item.id !== id), saved].sort((a, b) => a.id.localeCompare(b.id)));
      setNotice(publish ? (en ? 'Course published. Candidates can now see it.' : 'Ders yayımlandı. Adaylar artık görebilir.') : (en ? 'Draft saved. Candidates cannot see it.' : 'Taslak kaydedildi. Adaylar göremez.'));
    } catch (cause) { setError(cause.message); }
    finally { setBusy(false); }
  }

  return <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-[#2F8F83]">{en ? 'Administration' : 'Yönetim'}</p><h1 className="mt-2 text-3xl font-bold text-[#243B64]">{en ? 'Courses and questions' : 'Ders ve Soru Yönetimi'}</h1><p className="mt-2 text-sm text-[#66758D]">{en ? 'Prepare lessons and questions in both languages, save drafts, then publish.' : 'Dersleri ve soruları iki dilde hazırla, taslak olarak kaydet ve tamamlanınca yayımla.'}</p></div><button type="button" onClick={start} className="rounded-xl bg-[#243B64] px-5 py-3 font-semibold text-white">{en ? 'New course' : 'Yeni ders'}</button></div>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}{notice && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-emerald-800">{notice}</p>}
    <div className="mt-7 grid gap-6 lg:grid-cols-[290px_minmax(0,1fr)]"><aside className="self-start rounded-2xl border border-[#DCE5EE] bg-white p-4"><h2 className="mb-3 font-bold text-[#243B64]">{en ? 'Courses' : 'Dersler'}</h2><div className="space-y-2">{items.map((item) => <button type="button" key={item.id} onClick={() => edit(item.id)} className={`w-full rounded-xl border p-3 text-left ${bankId === item.id ? 'border-[#2C9B89] bg-[#EDF8F5]' : 'border-[#E2E8EF] bg-white'}`}><span className="block font-semibold text-[#243B64]">{item.title?.[en ? 'en' : 'tr'] || item.id}</span><span className="mt-1 block text-xs text-[#66758D]">{i18n.t(item.skillName)} · {item.published ? (en ? 'Published' : 'Yayında') : (en ? 'Draft' : 'Taslak')}</span></button>)}</div></aside>
    {bank ? <div className="min-w-0 space-y-5"><section className="rounded-2xl border border-[#DCE5EE] bg-white p-5 sm:p-6"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold text-[#243B64]">{newId ? (en ? 'New course' : 'Yeni ders') : (en ? 'Edit course' : 'Dersi düzenle')}</h2><span className={`rounded-full px-3 py-1 text-xs font-semibold ${bank.published ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>{bank.published ? (en ? 'Published' : 'Yayında') : (en ? 'Draft' : 'Taslak')}</span></div><label className="mt-5 block text-xs font-semibold text-[#52627A]">{en ? 'Linked skill' : 'Bağlı beceri'}<select disabled={!newId} value={bank.skillName ?? ''} onChange={(event) => change((next) => { next.skillName = event.target.value; })} className="mt-1 w-full rounded-xl border border-[#D7E1EB] px-3 py-2 text-sm"><option value="">{en ? 'Select a skill' : 'Beceri seç'}</option>{skills.map((skill) => <option key={skill.id} value={skill.name}>{i18n.t(skill.name)}</option>)}</select></label><div className="mt-4"><Bilingual label={en ? 'Course title' : 'Ders başlığı'} value={bank.title} onChange={(lang, text) => change((next) => { next.title[lang] = text; })} /></div><p className="mt-4 text-xs text-[#8491A3]">{en ? 'Each section needs at least five questions; a published course needs at least eight in total.' : 'Her bölümde en az beş, yayımlanan derste toplam en az sekiz soru olmalı.'}</p></section>
    {bank.sections?.map((section, sectionIndex) => <section key={section.id} className="rounded-2xl border border-[#DCE5EE] bg-white p-5 sm:p-6"><div className="flex items-center justify-between gap-3"><h3 className="font-bold text-[#243B64]">{en ? 'Section' : 'Bölüm'} {sectionIndex + 1}</h3><button type="button" onClick={() => change((next) => { next.sections.splice(sectionIndex, 1); })} className="text-sm text-red-700">{en ? 'Remove section' : 'Bölümü kaldır'}</button></div><div className="mt-4"><Bilingual label={en ? 'Section title' : 'Bölüm başlığı'} value={section.title} onChange={(lang, text) => change((next) => { next.sections[sectionIndex].title[lang] = text; })} /></div><div className="mt-5 space-y-3"><h4 className="font-semibold text-[#344767]">{en ? 'Lesson text' : 'Ders metni'}</h4>{section.lesson?.map((paragraph, paragraphIndex) => <div key={paragraphIndex} className="rounded-xl bg-[#F5F8FA] p-3"><Bilingual label={`${en ? 'Paragraph' : 'Paragraf'} ${paragraphIndex + 1}`} value={paragraph.text} multiline onChange={(lang, text) => change((next) => { next.sections[sectionIndex].lesson[paragraphIndex].text[lang] = text; })} /><button type="button" onClick={() => change((next) => { next.sections[sectionIndex].lesson.splice(paragraphIndex, 1); })} className="mt-2 text-xs text-red-700">{en ? 'Remove paragraph' : 'Paragrafı kaldır'}</button></div>)}<button type="button" onClick={() => change((next) => { next.sections[sectionIndex].lesson.push({ text: pair() }); })} className="text-sm font-semibold text-[#287F72]">+ {en ? 'Add paragraph' : 'Paragraf ekle'}</button></div><div className="mt-6 space-y-4"><h4 className="font-semibold text-[#344767]">{en ? 'Questions' : 'Sorular'} ({section.questions?.length ?? 0})</h4>{section.questions?.map((question, questionIndex) => <details key={question.id} className="rounded-xl border border-[#DCE5EE] p-4" open={!question.prompt?.tr}><summary className="cursor-pointer font-semibold text-[#243B64]">{questionIndex + 1}. {question.prompt?.[en ? 'en' : 'tr'] || (en ? 'New question' : 'Yeni soru')}</summary><div className="mt-4 space-y-4"><Bilingual label={en ? 'Question' : 'Soru'} value={question.prompt} multiline onChange={(lang, text) => change((next) => { next.sections[sectionIndex].questions[questionIndex].prompt[lang] = text; })} />{question.options?.map((option, optionIndex) => <Bilingual key={optionIndex} label={`${en ? 'Option' : 'Seçenek'} ${optionIndex + 1}`} value={option} onChange={(lang, text) => change((next) => { next.sections[sectionIndex].questions[questionIndex].options[optionIndex][lang] = text; })} />)}<label className="block text-xs font-semibold text-[#52627A]">{en ? 'Correct answer' : 'Doğru cevap'}<select value={question.answer} onChange={(event) => change((next) => { next.sections[sectionIndex].questions[questionIndex].answer = Number(event.target.value); })} className="mt-1 w-full rounded-xl border border-[#D7E1EB] px-3 py-2 text-sm">{question.options?.map((_, index) => <option key={index} value={index}>{en ? 'Option' : 'Seçenek'} {index + 1}</option>)}</select></label><Bilingual label={en ? 'Explanation' : 'Açıklama'} value={question.explanation} multiline onChange={(lang, text) => change((next) => { next.sections[sectionIndex].questions[questionIndex].explanation[lang] = text; })} /><button type="button" onClick={() => change((next) => { next.sections[sectionIndex].questions.splice(questionIndex, 1); })} className="text-sm text-red-700">{en ? 'Remove question' : 'Soruyu kaldır'}</button></div></details>)}<button type="button" onClick={() => change((next) => { next.sections[sectionIndex].questions.push(newQuestion()); })} className="text-sm font-semibold text-[#287F72]">+ {en ? 'Add question' : 'Soru ekle'}</button></div></section>)}<button type="button" onClick={() => change((next) => { next.sections.push(newSection()); })} className="w-full rounded-xl border border-dashed border-[#AFC9C3] bg-[#F3FAF7] px-4 py-4 font-semibold text-[#287F72]">+ {en ? 'Add section' : 'Bölüm ekle'}</button><div className="sticky bottom-3 flex flex-wrap justify-end gap-3 rounded-2xl border border-[#DCE5EE] bg-white/95 p-3 shadow-lg backdrop-blur"><button type="button" disabled={busy} onClick={() => save(false)} className="rounded-xl border border-[#CBD8E4] px-5 py-3 font-semibold text-[#243B64] disabled:opacity-50">{en ? 'Save draft / unpublish' : 'Taslak kaydet / yayından kaldır'}</button><button type="button" disabled={busy} onClick={() => save(true)} className="rounded-xl bg-[#243B64] px-5 py-3 font-semibold text-white disabled:opacity-50">{busy ? (en ? 'Saving…' : 'Kaydediliyor…') : (en ? 'Validate and publish' : 'Doğrula ve yayımla')}</button></div></div> : <section className="rounded-2xl border border-[#DCE5EE] bg-white p-8 text-[#66758D]">{en ? 'Select a course or create a new one.' : 'Düzenlemek için ders seç veya yeni bir ders oluştur.'}</section>}</div>
  </main>;
}
