import { L, daysSince } from '../marketplace/recruitment.js';

const key = (text) => (text ?? '').trim().toLocaleLowerCase('tr-TR');
export const isStale = (resource) => Boolean(resource.checkedOn) && daysSince(resource.checkedOn) > 180;

// Bir becerinin adaya görünen içeriği: yayındaki ders ve yayındaki kaynak.
export function skillCoverage(skills, resources, courses) {
  const withResource = new Set(resources.filter((item) => item.active).map((item) => item.skillId));
  const withCourse = new Set(courses.filter((item) => item.published).map((item) => key(item.skillName)));
  const order = { full: 0, course: 1, resource: 2, none: 3 };
  return skills.map((skill) => {
    const resource = withResource.has(skill.id);
    const course = withCourse.has(key(skill.name));
    return { ...skill, state: resource && course ? 'full' : course ? 'course' : resource ? 'resource' : 'none' };
  }).sort((left, right) => order[left.state] - order[right.state] || left.name.localeCompare(right.name, 'tr'));
}

const both = (value) => Boolean(value?.tr?.trim() && value?.en?.trim());

// Sunucunun yayınlama kurallarının aynısı; eksikleri tek tek ve yerleriyle söyler.
export function courseIssues(bank) {
  const issues = [];
  const add = (section, text, question = null) => issues.push({ section, question, text });
  if (!bank.skillName) add(-1, L('Beceri seçilmedi', 'No skill selected'));
  if (!both(bank.title)) add(-1, L('Ders adı iki dilde yazılmalı', 'The course name is needed in both languages'));
  const sections = bank.sections ?? [];
  if (!sections.length) add(-1, L('En az bir bölüm ekle', 'Add at least one section'));
  sections.forEach((section, index) => {
    const questions = section.questions ?? [];
    if (!both(section.title)) add(index, L('Bölüm adı eksik', 'Section name is missing'));
    if (!section.lesson?.length || section.lesson.some((item) => !both(item.text))) add(index, L('Ders metni eksik', 'Lesson text is missing'));
    if (questions.length < 5) add(index, L(`${5 - questions.length} soru daha gerekli`, `${5 - questions.length} more questions needed`));
    questions.forEach((question, position) => { if (!questionReady(question)) add(index, L(`${position + 1}. soru tamamlanmadı`, `Question ${position + 1} is incomplete`), position); });
  });
  if (sections.length && sections.reduce((sum, section) => sum + (section.questions?.length ?? 0), 0) < 8) add(-1, L('Derste toplam en az 8 soru olmalı', 'The course needs at least 8 questions'));
  return issues;
}
export const questionReady = (question) => both(question.prompt) && both(question.explanation) && question.options?.length === 4 && question.options.every(both) && question.answer >= 0 && question.answer <= 3;
