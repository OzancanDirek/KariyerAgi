import { request } from '../../shared/api/request.js';

export const skillsApi = {
  quizBanks(token) { return request('quiz', 'banks', { token }); },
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
