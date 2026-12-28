import { request } from '../../shared/api/request.js';

export const skillsApi = {
  quizBanks(token) { return request('quiz', 'banks', { token }); },
  // Yönetici onayı bekleyen yapay zekâ testleri de gelir; yalnız Beceri Merkezi'nde alıştırma olarak kullanılır.
  practiceBanks(token) { return request('quiz', 'banks?practice=true', { token }); },
  generateQuiz(token, skillId, roleId) { return request('quiz', 'generate', { method: 'POST', token, body: { skillId, roleId } }); },
  quizBank(token, id) { return request('quiz', `banks/${id}`, { token }); },
  quizAttempts(token) { return request('quiz', 'attempts/me', { token }); },
  submitQuiz(token, body) { return request('quiz', 'attempts', { method: 'POST', token, body }); },
  getMap(token) {
    return request('skills', '', { token });
  },
  add(token, skillId) {
    return request('skills', '', { method: 'POST', token, body: { skillId } });
  },
  addCustom(token, name, categoryId) {
    return request('skills', 'custom', { method: 'POST', token, body: { name, categoryId } });
  },
  dismiss(token, skill) {
    return request('skills', 'dismiss', { method: 'POST', token, body: skill });
  },
  remove(token, selectionId) {
    return request('skills', selectionId, { method: 'DELETE', token });
  },
};
