import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const secret = () => randomBytes(32).toString('base64');
const relayKey = secret();
const storefrontRevalidate = secret();
const landingRevalidate = secret();

const apps = {
  'app-server': {
    file: '.env',
    values: {
      JWT_SECRET: secret(),
      JWT_ACCESS_SECRET: secret(),
      REFRESH_TOKEN_PEPPER: secret(),
      STREAM_KEY_SECRET: secret(),
      ACADEMYOS_RELAY_KEY: relayKey,
      STOREFRONT_REVALIDATE_SECRET: storefrontRevalidate,
      LANDING_REVALIDATE_SECRET: landingRevalidate,
    },
  },
  'app-client': { file: '.env.local', values: { NEXTAUTH_SECRET: secret() } },
  'app-admin': { file: '.env.local', values: { NEXTAUTH_SECRET: secret() } },
  'app-storefront': {
    file: '.env.local',
    values: { ACADEMYOS_RELAY_KEY: relayKey, REVALIDATE_SECRET: storefrontRevalidate },
  },
  'app-landing': {
    file: '.env.local',
    values: { ACADEMYOS_RELAY_KEY: relayKey, REVALIDATE_SECRET: landingRevalidate },
  },
};

const pathOf = (app) => new URL(`../apps/${app}/${apps[app].file}`, import.meta.url);
const existing = Object.keys(apps).filter((app) => existsSync(pathOf(app)));

for (const [app, { file, values }] of Object.entries(apps)) {
  if (existing.includes(app)) {
    console.log(`= apps/${app}/${file} already exists, skipped`);
    continue;
  }

  let text = readFileSync(new URL(`../apps/${app}/.env.example`, import.meta.url), 'utf8');
  for (const [key, value] of Object.entries(values)) {
    text = text.replace(new RegExp(`^${key}=.*$`, 'm'), () => `${key}=${value}`);
  }
  writeFileSync(pathOf(app), text);
  console.log(`+ apps/${app}/${file}`);
}

if (existing.length && existing.length < Object.keys(apps).length) {
  console.warn('! Relay and revalidate secrets are shared: copy them between old and new env files.');
}
