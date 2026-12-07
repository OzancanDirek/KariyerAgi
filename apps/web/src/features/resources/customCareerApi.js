import { request } from '../../shared/api/request.js';
import i18n from '../../i18n.js';
export const customCareerApi = {
  latest(token) { return request('custom-careers', 'latest', { token }); },
  createDraft(token, title) { return request('custom-careers', 'draft', { method: 'POST', body: { title, language: i18n.language === 'en' ? 'en' : 'tr' }, token }); },
  confirm(token, id, selectedIndexes) { return request('custom-careers', `${id}/confirm`, { method: 'PUT', body: { selectedIndexes }, token }); },
};
