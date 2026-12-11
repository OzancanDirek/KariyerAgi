import test from 'node:test';
import assert from 'node:assert/strict';
import { explainJob } from './jobRecommendation.js';

test('explains only profile facts that occur in the job', () => {
  const job = { title: 'Pazarlama Uzmanı', description: 'SEO ve kampanya analizi', workModel: 'hibrit', location: 'İstanbul' };
  const profile = { targetTitle: 'Pazarlama Uzmanı', workModels: ['hibrit'], preferredLocations: ['İstanbul'] };
  const reasons = explainJob(job, profile, ['SEO', 'Java']);
  assert.equal(reasons.length, 4);
  assert.match(reasons.join(' '), /SEO/);
  assert.doesNotMatch(reasons.join(' '), /Java/);
});

test('does not match a skill hidden inside a longer word', () => {
  assert.deepEqual(explainJob({ title: 'Analist', description: 'JavaScript', workModel: 'ofis', location: '' }, { targetTitle: 'Restoratör', workModels: [], preferredLocations: [] }, ['Java']), []);
});

test('international jobs need a role or skill match and are ranked by it', async () => {
  const { rankInternationalJobs } = await import('./jobRecommendation.js');
  const profile = { targetTitle: 'Data Analyst', workModels: ['uzaktan'], preferredLocations: [] };
  const jobs = [
    { id: 'a', title: 'Barista', description: 'Coffee', workModel: 'uzaktan', location: 'Berlin' },
    { id: 'b', title: 'Backend Engineer', description: 'SQL and Python', workModel: 'ofis', location: 'Munich' },
    { id: 'c', title: 'Data Analyst', description: 'SQL', workModel: 'ofis', location: 'Hamburg' },
  ];
  assert.deepEqual(rankInternationalJobs(jobs, profile, ['SQL', 'Python']).map((job) => job.id), ['c', 'b']);
  assert.deepEqual(rankInternationalJobs(jobs, null, ['SQL']), []);
  assert.deepEqual(rankInternationalJobs(jobs, profile, ['SQL'], { onlyRelevant: false }).map((job) => job.id), ['c', 'b', 'a']);
  assert.equal(rankInternationalJobs(jobs, profile, ['SQL'], { limit: 1 }).length, 1);
});

test('counts how many listings mention each skill', async () => {
  const { marketDemand, skillsInJob } = await import('./jobRecommendation.js');
  const jobs = [{ title: 'Data Analyst', description: 'SQL, Docker' }, { title: 'Engineer', description: 'Docker and Python' }, { title: 'Analyst', description: 'Excel' }];
  assert.deepEqual(marketDemand(jobs, ['Docker', 'SQL', 'Rust']), [{ name: 'Docker', count: 2 }, { name: 'SQL', count: 1 }]);
  assert.deepEqual(skillsInJob(jobs[1], ['Docker', 'SQL']), ['Docker']);
});
