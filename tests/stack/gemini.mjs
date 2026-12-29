// Gemini'nin yerine geçen, girdiye göre tutarlı yanıt veren sahte servis.
// mode: ok | down (503) | broken (JSON değil) | empty (eksik alan) | slow
export const geminiState = { mode: 'ok', calls: [] };
const reply = (value) => ({ status: 200, json: { candidates: [{ content: { parts: [{ text: typeof value === 'string' ? value : JSON.stringify(value) }] } }], usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 50, totalTokenCount: 150 } } });
const both = (tr, en = tr) => ({ tr, en });
const lastJson = (text) => { for (let at = text.indexOf('{'); at >= 0; at = text.indexOf('{', at + 1)) { try { return JSON.parse(text.slice(at)); } catch { /* sonraki ayraç */ } } return {}; };

function mapStrings(value, change) {
  if (typeof value === 'string') return change(value);
  if (Array.isArray(value)) return value.map((item) => mapStrings(item, change));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapStrings(item, change)]));
  return value;
}

export async function answerGemini(body) {
  const parts = body.contents?.[0]?.parts ?? [];
  const system = body.systemInstruction?.parts?.map((part) => part.text).join('\n') ?? '';
  const text = parts.map((part) => part.text ?? '').join('\n');
  const all = `${system}\n${text}`;
  const kind = all.includes('strict subject-matter') ? 'solve' : all.includes('short lesson and a multiple-choice') ? 'quiz'
    : all.includes('isCv') ? 'cv' : all.includes('missingSkills') ? 'roadmap' : all.includes('Translate every human-readable') ? 'translate'
    : all.includes('öğretim tasarımcısısın. Girdi') ? 'career' : all.includes('beş açık uçlu soru') ? 'questions' : all.includes('yapıcı bir koçsun') ? 'review'
    : all.includes('değerlendirme ölçütü öner') ? 'criteria' : all.includes('Başvuruya eklenmiş CV') ? 'match' : 'writing';
  geminiState.calls.push({ kind, english: /language[^\n]{0,40}English|İngilizce yaz|in English/i.test(system), role: /targetRole|Maden Mühendisi/.test(text) });
  if (geminiState.mode === 'down') return { status: 503, json: { error: 'unavailable' } };
  if (geminiState.mode === 'broken') return reply('{"yarım": ');
  if (geminiState.mode === 'empty') return reply({});
  if (geminiState.mode === 'slow') await new Promise((done) => setTimeout(done, 3000));
  const en = /English/.test(system) || /"language":"en"/.test(text);
  if (kind === 'solve') return reply({ items: lastJson(text).questions.map((question) => ({ number: question.number, answer: question.options.findIndex((option) => option.tr.startsWith('Doğru')), clear: true })) });
  if (kind === 'quiz') {
    const { focus, skill, skillEnglish } = lastJson(text);
    const name = both(`${skill}: ${focus}`.slice(0, 90), `${skillEnglish ?? skill}: ${focus}`.slice(0, 90));
    return reply({ title: name, lesson: [both(`${skill} konusunun kısa anlatımı.`, `A short lesson on ${skillEnglish ?? skill}.`)], questions: Array.from({ length: 8 }, (_, index) => ({ prompt: both(`${skill} ${focus} soru ${index + 1}`, `${skillEnglish ?? skill} ${focus} question ${index + 1}`), options: [0, 1, 2, 3].map((option) => option === index % 4 ? both(`Doğru seçenek ${index}`, `Right option ${index}`) : both(`Yanlış seçenek ${option}${index}`, `Wrong option ${option}${index}`)), answer: index % 4, explanation: both('Bu yanıt doğrudur.', 'This answer is right.') })) });
  }
  if (kind === 'cv') {
    const notCv = parts.some((part) => /NOTCV/.test(part.text ?? ''));
    if (notCv) return reply({ isCv: false });
    return reply({ isCv: true, summary: en ? 'Student with web development projects.' : 'Web geliştirme projeleri olan öğrenci.', skills: ['React', 'SQL', en ? 'Communication' : 'İletişim'], educationSummary: en ? 'Studies information systems.' : 'Yönetim bilişim sistemleri okuyor.', experienceSummary: en ? 'Completed one internship.' : 'Bir staj yaptı.', strengths: [en ? 'Clear project descriptions.' : 'Projeler açık anlatılmış.'], suggestions: [en ? 'Add measurable results.' : 'Ölçülebilir sonuçlar ekle.'], suggestionDetails: [{ section: 'deneyim' }], contentEvidence: { hasMeasurableImpact: false, hasProjectDetails: true, hasActionOrientedDescriptions: true } });
  }
  if (kind === 'roadmap') {
    const { missingSkills, taskCount, maxTaskHours } = lastJson(text);
    return reply({ tasks: Array.from({ length: taskCount }, (_, index) => { const skill = missingSkills[index % missingSkills.length]; return { skillId: skill.skillId, title: en ? `Practice ${skill.name} ${index + 1}` : `${skill.name} çalış ${index + 1}`, description: en ? 'Study the topic and write a one-page summary of it.' : 'Konuyu çalış ve bir sayfalık özet hazırla, teslim et.', type: ['arastirma', 'pratik', 'proje'][index % 3], priority: 'orta', estimatedHours: Math.min(2, maxTaskHours), steps: en ? ['Read', 'Practice', 'Write'] : ['Oku', 'Uygula', 'Yaz'], why: en ? 'The role needs it.' : 'Meslek bunu gerektirir.', expectedOutput: en ? 'One page' : 'Bir sayfa' }; }) });
  }
  if (kind === 'translate') return reply(mapStrings(lastJson(text), (value) => value && !value.startsWith('http') ? `[${en ? 'EN' : 'TR'}] ${value}` : value));
  if (kind === 'career') {
    const { targetOccupation } = lastJson(text);
    return reply({ skills: ['Aktif dinleme', 'Zaman yönetimi', `${targetOccupation} güvenliği`, `${targetOccupation} ekipmanları`].map((name) => ({ name: name.slice(0, 80), reason: en ? 'Needed for this job.' : 'Bu meslek için gereklidir.', exercise: en ? 'Write a one-page note.' : 'Bir sayfalık not hazırla.' })) });
  }
  if (kind === 'questions') return reply({ questions: [1, 2, 3, 4, 5].map((number) => en ? `Question ${number} about the job?` : `İlanla ilgili soru ${number}?`) });
  if (kind === 'review') return reply({ feedback: lastJson(text).answers.map(() => en ? { strength: 'Clear answer.', improvement: 'Add an example.', suggestion: 'Tell one result.' } : { strength: 'Yanıt açık.', improvement: 'Örnek ekle.', suggestion: 'Bir sonuç anlat.' }), summary: en ? 'Good start.' : 'İyi bir başlangıç.' });
  if (kind === 'criteria' && (text.includes('description in English') || text.includes('same language as the job posting') && /We are looking/.test(text))) return reply({ criteria: [['React', 40, true], ['SQL', 30, true], ['Communication', 20, false], ['Teamwork', 10, false]].map(([title, weight, required]) => ({ title, description: `${title} experience`, weight, required })) });
  if (kind === 'criteria') return reply({ criteria: [['React', 40, true], ['SQL', 30, true], ['İletişim', 20, false], ['Takım çalışması', 10, false]].map(([title, weight, required]) => ({ title, description: `${title} deneyimi`, weight, required })) });
  if (kind === 'match') { const list = JSON.parse(text.match(/Ölçütler: (\[.*\])/)[1]); return reply({ results: list.map(({ id, title }) => title.startsWith('Yok ') ? { id, verdict: 'not_found', evidence: null } : title === 'C#' ? { id, verdict: 'matched', basis: 'related', evidence: 'ASP.NET Core' } : id % 2 ? { id, verdict: 'matched', evidence: 'React projesi' } : { id, verdict: 'not_found', evidence: null }) }); }
  return reply({ text: en ? 'Improved sample text for the application.' : 'Başvuru için iyileştirilmiş örnek metin.' });
}

export function jobFeed(url) {
  if (url.searchParams.get('page') !== '1') return { status: 200, json: { data: [] } };
  return { status: 200, json: { data: [['junior-react', 'Junior React Developer', 'We are looking for a developer who will build web apps with React and SQL. You will work with our team and your ideas are welcome.'], ['marketing-intern', 'Marketing Intern', 'You will support our marketing team with market research and content. We offer you a friendly team and your work will have impact.']].map(([slug, title, description]) => ({ slug, company_name: 'Demo GmbH', title, description, remote: true, url: `https://www.arbeitnow.com/jobs/${slug}`, tags: ['IT'], job_types: ['internship'], location: 'Berlin', created_at: 1798000000 })) } };
}
