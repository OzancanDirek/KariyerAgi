import i18n from '../../i18n.js';
import { useCallback, useEffect, useState } from 'react';
import { companyApi } from './companyApi.js';
import { jobApi } from './jobApi.js';

export const L = (tr, en) => (i18n.language === 'en' ? en : tr);

// Aday yalnızca ileri gider; veritabanı kuralı da aynıdır.
export const stages = ['gonderildi', 'inceleniyor', 'mulakat', 'teklif'];
export const nextStage = { gonderildi: 'inceleniyor', inceleniyor: 'mulakat', mulakat: 'teklif' };
export const canReject = (status) => Boolean(nextStage[status]);
export const isClosed = (status) => status === 'reddedildi' || status === 'geri_cekildi';
export const stageFill = { gonderildi: 'bg-stage-1', inceleniyor: 'bg-stage-2', mulakat: 'bg-stage-3', teklif: 'bg-stage-4' };

export function stageName(status) {
  return ({
    gonderildi: L('Yeni başvuru', 'New'), inceleniyor: L('İnceleniyor', 'In review'), mulakat: L('Mülakat', 'Interview'),
    teklif: L('Teklif', 'Offer'), reddedildi: L('Reddedildi', 'Rejected'), geri_cekildi: L('Geri çekildi', 'Withdrawn'),
  })[status] ?? status;
}
// Düğmeler ne olacağını söyler.
export function moveLabel(status) {
  return ({ gonderildi: L('İncelemeye al', 'Start review'), inceleniyor: L('Mülakata al', 'Move to interview'), mulakat: L('Teklif aşamasına al', 'Move to offer') })[status];
}
export function movedMessage(name, status) {
  const stage = stageName(status);
  return status === 'reddedildi' ? L(`${name} için başvuru reddedildi.`, `${name}'s application was rejected.`) : L(`${name}: aşama “${stage}” oldu.`, `${name} moved to “${stage}”.`);
}

export const candidateName = (application) => application.candidateName?.trim() || L('İsimsiz aday', 'Unnamed candidate');

const DAY = 864e5;
const startOfDay = (value) => { const date = new Date(value); date.setHours(0, 0, 0, 0); return date.getTime(); };
export const daysSince = (value) => Math.max(0, Math.round((startOfDay(Date.now()) - startOfDay(value)) / DAY));
export const daysUntil = (value) => Math.round((startOfDay(value) - startOfDay(Date.now())) / DAY);
export function agoText(value) {
  const days = daysSince(value);
  return days === 0 ? L('Bugün', 'Today') : days === 1 ? L('Dün', 'Yesterday') : L(`${days} gün önce`, `${days} days ago`);
}
export function formatDate(value) {
  return value ? new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-US' : 'tr-TR', { dateStyle: 'medium' }).format(new Date(value)) : '';
}
export const isExpired = (job) => Boolean(job.applicationDeadline) && new Date(job.applicationDeadline) <= new Date();
export function deadlineText(job) {
  if (!job.applicationDeadline) return L('Son tarih yok', 'No deadline');
  if (isExpired(job)) return L('Başvuru süresi doldu', 'Deadline passed');
  const days = daysUntil(job.applicationDeadline);
  return days === 0 ? L('Bugün son gün', 'Closes today') : days === 1 ? L('Yarın son gün', 'Closes tomorrow') : L(`${days} gün kaldı`, `${days} days left`);
}

export function jobTerms(job) {
  const model = { uzaktan: L('Uzaktan', 'Remote'), hibrit: L('Hibrit', 'Hybrid'), ofis: L('Ofis', 'On-site') }[job.workModel] ?? job.workModel;
  const type = { tam_zamanli: L('Tam zamanlı', 'Full-time'), yari_zamanli: L('Yarı zamanlı', 'Part-time'), staj: L('Staj', 'Internship'), sozlesmeli: L('Sözleşmeli', 'Contract') }[job.employmentType] ?? job.employmentType;
  return [job.location, model, type].filter(Boolean).join(', ');
}

export function countStages(applications) {
  return applications.reduce((counts, item) => ({ ...counts, [item.status]: (counts[item.status] ?? 0) + 1 }), {});
}
export function stageSummary(counts) {
  const closed = (counts.reddedildi ?? 0) + (counts.geri_cekildi ?? 0);
  const parts = stages.filter((key) => counts[key]).map((key) => `${counts[key]} ${stageName(key).toLocaleLowerCase(i18n.language === 'en' ? 'en' : 'tr')}`);
  return [...parts, ...(closed ? [L(`${closed} kapandı`, `${closed} closed`)] : [])].join(', ');
}

const empty = { companies: [], jobs: [], applications: [], failedJobs: [], matches: {}, criteria: {}, matchFailures: {}, criteriaFailures: {} };

// İşveren ekranlarının ortak verisi: önce ilanlar ve başvurular, ardından uyum sonuçları ve ölçütler.
export function useRecruitment(runAuthenticated) {
  const [data, setData] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      setError('');
      setInsightsLoading(true);
      try {
        const [companies, jobs] = await Promise.all([
          runAuthenticated((token) => companyApi.mine(token)),
          runAuthenticated((token) => jobApi.mine(token)),
        ]);
        const results = await Promise.allSettled(jobs.map((job) => runAuthenticated((token) => jobApi.applications(token, job.id))));
        if (!active) return;
        const applications = results.flatMap((result, index) => result.status === 'fulfilled'
          ? result.value.map((item) => ({ ...item, jobId: jobs[index].id, jobTitle: jobs[index].title })) : []);
        const failedJobs = jobs.filter((_, index) => results[index].status === 'rejected').map((job) => job.id);
        setData({ ...empty, companies, jobs, applications, failedJobs });
        setLoading(false);
        await Promise.all(jobs.filter((job) => !failedJobs.includes(job.id)).map(async (job) => {
          const [matches, criteria] = await Promise.allSettled([
            runAuthenticated((token) => jobApi.jobMatches(token, job.id)),
            runAuthenticated((token) => jobApi.matchCriteria(token, job.id)),
          ]);
          if (!active) return;
          setData((current) => ({
            ...current,
            matches: matches.status === 'fulfilled' ? { ...current.matches, ...Object.fromEntries(matches.value.map((match) => [match.applicationId, match])) } : current.matches,
            matchFailures: matches.status === 'rejected' ? { ...current.matchFailures, [job.id]: true } : current.matchFailures,
            criteria: criteria.status === 'fulfilled' ? { ...current.criteria, [job.id]: criteria.value } : current.criteria,
            criteriaFailures: criteria.status === 'rejected' ? { ...current.criteriaFailures, [job.id]: true } : current.criteriaFailures,
          }));
        }));
      } catch (cause) {
        if (active) setError(cause.message);
      } finally {
        if (active) { setLoading(false); setInsightsLoading(false); }
      }
    }
    load();
    return () => { active = false; };
  }, [runAuthenticated, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  const updateApplication = useCallback((id, changes) => setData((current) => ({ ...current, applications: current.applications.map((item) => item.id === id ? { ...item, ...changes } : item) })), []);
  const saveMatch = useCallback((match) => setData((current) => ({ ...current, matches: { ...current.matches, [match.applicationId]: match } })), []);
  const saveCriteria = useCallback((jobId, value) => setData((current) => ({ ...current, criteria: { ...current.criteria, [jobId]: value } })), []);
  return { ...data, loading, insightsLoading, error, reload, updateApplication, saveMatch, saveCriteria };
}
