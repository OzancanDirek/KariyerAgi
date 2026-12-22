import test from 'node:test';
import assert from 'node:assert/strict';
import { explainJob, marketDemand, rankInternationalJobs } from './jobRecommendation.js';

test('explains only profile facts that occur in the job', () => {
  const job = { title: 'Pazarlama Uzmanı', description: 'SEO ve kampanya analizi', workModel: 'hibrit', location: 'İstanbul' };
  const profile = { targetTitle: 'Pazarlama Uzmanı', workModels: ['hibrit'], preferredLocations: ['İstanbul'] };
  const reasons = explainJob(job, profile, ['SEO']);
  assert.equal(reasons.length, 4);
  assert.match(reasons.join(' '), /SEO/);
});

test('international jobs need a role or skill match and are ranked by it', () => {
  const jobs = ['a', 'b', 'c'].map((id) => ({ id }));
  const matches = new Map([['a', { matchedSkills: [], targetRoleMatch: false }], ['b', { matchedSkills: ['SQL', 'Python'], targetRoleMatch: false }], ['c', { matchedSkills: ['SQL'], targetRoleMatch: true }]]);
  const ids = (options) => rankInternationalJobs(jobs, matches, options).map((job) => job.id);
  assert.deepEqual(ids(), ['c', 'b']);
  assert.deepEqual(ids({ onlyRelevant: false }), ['c', 'b', 'a']);
  assert.deepEqual(ids({ sortByScore: false }), ['b', 'c']);
  assert.deepEqual(rankInternationalJobs(jobs, new Map()), []);
});

test('counts how many listings mention each skill', () => {
  const matches = [{ missingSkills: ['Docker', 'SQL'] }, { missingSkills: ['Docker'] }, { missingSkills: [] }];
  assert.deepEqual(marketDemand(matches, 'missingSkills'), [{ name: 'Docker', count: 2 }, { name: 'SQL', count: 1 }]);
});
