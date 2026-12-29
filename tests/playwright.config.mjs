import { defineConfig } from '@playwright/test';
// 3D sahneler ekran kartı olmayan makinede yavaştır; testler resimli hâli dener. 3D’nin kendisi 07-tasarim.spec.mjs dosyasında açılır.
const args = ['--no-proxy-server', '--disable-3d-apis'];
export default defineConfig({
  testDir: './e2e', testMatch: '*.spec.mjs', timeout: 90_000, workers: Number(process.env.WORKERS ?? 4), fullyParallel: true, retries: 1,
  reporter: [['list'], ...(process.env.GITHUB_ACTIONS ? [['github']] : []), ['json', { outputFile: 'results/e2e.json' }]], outputDir: 'results/e2e',
  use: { baseURL: process.env.WEB_URL ?? 'http://localhost:4173', locale: 'tr-TR', timezoneId: 'Europe/Istanbul', screenshot: 'only-on-failure', actionTimeout: 10_000, launchOptions: process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM, args } : { args } },
});
