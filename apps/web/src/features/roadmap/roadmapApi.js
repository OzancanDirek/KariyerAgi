import { request } from '../../shared/api/request.js';
import i18n from '../../i18n.js';

export const roadmapApi = {
  get(token, roleId) {
    const path = roleId ? `?roleId=${encodeURIComponent(roleId)}` : '';
    return request('roadmap', path, { token });
  },
};

export const roadmapTaskApi = {
  list(token, roleId) { return request('roadmap', `${roleId}/tasks?language=${i18n.language === 'en' ? 'en' : 'tr'}`, { token }); },
  readyPlan(token, roleId) { return request('roadmap', `${roleId}/tasks/ready-plan`, { token }); },
  createReadyPlan(token, roleId) { return request('roadmap', `${roleId}/tasks/ready-plan`, { method: 'POST', body: { language: i18n.language === 'en' ? 'en' : 'tr' }, token }); },
  createPlan(token, roleId, settings) { return request('roadmap', `${roleId}/tasks/plan`, { method: 'POST', body: { ...settings, language: i18n.language === 'en' ? 'en' : 'tr' }, token }); },
  setCompleted(token, roleId, taskId, completed) { return request('roadmap', `${roleId}/tasks/${taskId}/completion`, { method: 'PATCH', body: { completed }, token }); },
  delete(token, roleId, taskId) { return request('roadmap', `${roleId}/tasks/${taskId}`, { method: 'DELETE', token }); },
};
