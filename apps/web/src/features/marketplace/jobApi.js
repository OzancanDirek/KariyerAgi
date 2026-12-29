import { request } from '../../shared/api/request.js';

export const jobApi = {
  published(token) {
    return request('jobs', '', { token });
  },
  international() { return request('jobs', 'international'); },
  internationalJob(id) { return request('jobs', `international/${encodeURIComponent(id)}`); },
  // Beceri karşılaştırması yalnız sunucuda yapılır; mobil de aynı sonucu gösterir.
  matches(token, roleId) { return request('jobs', roleId ? `matches?roleId=${roleId}` : 'matches', { token }); },
  internationalMatches(token, roleId) { return request('jobs', roleId ? `international/matches?roleId=${roleId}` : 'international/matches', { token }); },
  preparation(token, jobId) { return request('job-preparations', encodeURIComponent(jobId), { token }); },
  savePreparation(token, jobId, changes) { return request('job-preparations', encodeURIComponent(jobId), { method: 'PUT', token, body: changes }); },
  feedback(token, targetId, useful) { return request('recommendation-feedback', '', { method: 'PUT', token, body: { type: 'ilan', targetId, useful } }); },
  draftCoverLetter(token, jobId, language) { return request('cover-letter', 'draft', { method: 'POST', token, body: { jobId, language } }); },
  get(token, id) {
    return request('jobs', id, { token });
  },
  apply(token, id, details) {
    return request('jobs', `${id}/applications`, { method: 'POST', token, body: details });
  },
  myApplications(token) {
    return request('applications', 'mine', { token });
  },
  withdraw(token, id) {
    return request('applications', `${id}/withdraw`, { method: 'PATCH', token });
  },
  mine(token) {
    return request('jobs', 'mine', { token });
  },
  create(token, details) {
    return request('jobs', '', { method: 'POST', token, body: details });
  },
  update(token, id, details) {
    return request('jobs', id, { method: 'PUT', token, body: details });
  },
  archive(token, id) {
    return request('jobs', id, { method: 'DELETE', token });
  },
  applications(token, id) {
    return request('jobs', `${id}/applications`, { token });
  },
  applicantDetail(token, id) {
    return request('applications', id, { token });
  },
  applicantCv(token, id) {
    return request('applications', `${id}/cv`, { token, responseType: 'blob' });
  },
  updateApplicationStatus(token, id, status) {
    return request('applications', `${id}/status`, { method: 'PATCH', token, body: { status } });
  },
  matchCriteria(token, jobId) {
    return request('jobs', `${jobId}/match-criteria`, { token });
  },
  draftMatchCriteria(token, jobId, language) {
    return request('jobs', `${jobId}/match-criteria/draft?language=${language}`, { method: 'POST', token });
  },
  saveMatchCriteria(token, jobId, criteria) {
    return request('jobs', `${jobId}/match-criteria`, { method: 'PUT', token, body: { criteria } });
  },
  applicationMatch(token, id) {
    return request('applications', `${id}/match`, { token });
  },
  jobMatches(token, jobId) {
    return request('jobs', `${jobId}/matches`, { token });
  },
  evaluateApplication(token, id) {
    return request('applications', `${id}/match`, { method: 'POST', token });
  },
};
