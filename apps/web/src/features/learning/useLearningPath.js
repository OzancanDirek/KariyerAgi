import { useCallback, useEffect, useMemo, useState } from 'react';
import { roadmapApi } from '../roadmap/roadmapApi.js';
import { skillsApi } from '../skills/skillsApi.js';
import { learningResourceApi } from '../resources/learningResourceApi.js';
import { jobApi } from '../marketplace/jobApi.js';
import { buildSkills } from './learningModel.js';

/**
 * Öğrenme ekranlarının ortak verisi. Yol haritası ve beceriler gelince ekran açılır;
 * kaynak, test ve ilan bilgisi gelmese de ekran çalışmaya devam eder.
 */
export function useLearningPath(runAuthenticated, selectedRoleId) {
  const [core, setCore] = useState(null);
  const [extra, setExtra] = useState({ resources: [], banks: [], attempts: [], jobs: [], matches: [], abroad: [], abroadMatches: [], ready: false });
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    setError('');
    runAuthenticated((token) => Promise.all([roadmapApi.get(token, selectedRoleId), skillsApi.getMap(token)]))
      .then(([roadmap, map]) => { if (active) setCore({ roadmap, map }); })
      .catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [runAuthenticated, selectedRoleId, version]);

  useEffect(() => {
    let active = true;
    const add = (call, apply) => runAuthenticated(call).then((value) => { if (active) setExtra((current) => ({ ...current, ...apply(value) })); }).catch(() => {});
    Promise.allSettled([
      add((token) => learningResourceApi.list(token), (resources) => ({ resources })),
      add((token) => Promise.all([skillsApi.practiceBanks(token), skillsApi.quizAttempts(token)]), ([banks, attempts]) => ({ banks, attempts })),
      add((token) => Promise.all([jobApi.published(token), jobApi.matches(token, selectedRoleId)]), ([jobs, matches]) => ({ jobs, matches })),
      add((token) => Promise.all([jobApi.international(), jobApi.internationalMatches(token, selectedRoleId)]), ([abroad, abroadMatches]) => ({ abroad, abroadMatches })),
    ]).then(() => { if (active) setExtra((current) => ({ ...current, ready: true })); });
    return () => { active = false; };
  }, [runAuthenticated, selectedRoleId, version]);

  const skills = useMemo(() => (core ? buildSkills({ ...core, ...extra, matches: [...extra.matches, ...extra.abroadMatches] }) : []), [core, extra]);
  const reload = useCallback(() => setVersion((value) => value + 1), []);
  return { roadmap: core?.roadmap ?? null, map: core?.map ?? null, skills, ...extra, error, reload, setCore, setExtra };
}
