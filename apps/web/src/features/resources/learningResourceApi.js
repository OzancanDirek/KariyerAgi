import { request } from '../../shared/api/request.js';

export const learningResourceApi = {
  list(token) { return request('learning-resources', '', { token }); },
  /** Tek becerinin konuları, uygulaması, kaynakları ve hazır aramaları. */
  skill(token, { skillId, name }) {
    return request('learning-resources', skillId ? `skill?skillId=${encodeURIComponent(skillId)}` : `skill?name=${encodeURIComponent(name)}`, { token });
  },
};
