import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './e2e', testMatch: '*.spec.mjs', timeout: 90_000, workers: Number(process.env.WORKERS ?? 4), fullyParallel: true, retries: 1,
  reporter: [['list'], ['json', { outputFile: 'results/e2e.json' }]], outputDir: 'results/e2e',
  use: { baseURL: process.env.WEB_URL ?? 'http://localhost:4173', locale: 'tr-TR', timezoneId: 'Europe/Istanbul', screenshot: 'only-on-failure', actionTimeout: 10_000, launchOptions: process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM, args: ['--no-proxy-server'] } : { args: ['--no-proxy-server'] } },
});
