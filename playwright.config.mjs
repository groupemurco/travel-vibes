// Contrôle visuel sur deux téléphones : iPhone avec WebKit, le moteur de Safari, et Android avec Chromium, le moteur de Chrome.
// Lancer : npm run test:mobile, ou npm run test:iphone et npm run test:android séparément.
import { defineConfig, devices } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/mobile', outputDir: 'test-results', timeout: 30_000, fullyParallel: true, workers: process.env.CI ? 2 : 3, reporter: [...(process.env.CI ? [["github"]] : []), ["list"], ["html", { open: "never" }]],
  use: { baseURL: 'http://localhost:4174', locale: 'fr-CA', timezoneId: 'America/Cancun', serviceWorkers: 'block', geolocation: { latitude: 20.2114, longitude: -87.4654 }, permissions: ['geolocation'] },
  projects: [{ name: 'iphone', use: devices['iPhone 15'] }, { name: 'android', use: devices['Pixel 7'] }],
  webServer: { command: 'node scripts/serveur.mjs 4174', url: 'http://localhost:4174', reuseExistingServer: true },
});
