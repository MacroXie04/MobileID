import { createRequire } from 'node:module';
import { fileURLToPath, URL } from 'node:url';

const require = createRequire(import.meta.url);
const aliasMap = require('./path-aliases.json');
const publicEntrypoints = new Set([
  '@auth',
  '@barcode',
  '@dashboard',
  '@home',
  '@mobile-id',
  '@profile',
  '@shared',
]);

export const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
const resolveFromPages = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

export const pathAlias = Object.entries(aliasMap).flatMap(([key, relativePath]) => {
  const featureRoot = resolveFromPages(relativePath);
  const nested = {
    find: new RegExp(`^${key}/`),
    replacement: `${featureRoot}/`,
  };
  if (!publicEntrypoints.has(key)) return [nested];
  return [{ find: new RegExp(`^${key}$`), replacement: `${featureRoot}/public/index.ts` }, nested];
});
