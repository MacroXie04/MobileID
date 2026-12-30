const fs = require('node:fs');
const path = require('node:path');
const { isBuiltin } = require('node:module');
const aliasMap = require('../build/path-aliases.json');

const pagesRoot = path.resolve(__dirname, '../..');
const publicAliases = new Set([
  '@auth',
  '@barcode',
  '@dashboard',
  '@home',
  '@mobile-id',
  '@profile',
  '@shared',
]);
const extensions = ['', '.ts', '.vue', '.json'];

function existingFile(base) {
  for (const extension of extensions) {
    const candidate = `${base}${extension}`;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  if (fs.existsSync(base) && fs.statSync(base).isDirectory()) {
    return existingFile(path.join(base, 'index'));
  }
  return null;
}

exports.interfaceVersion = 2;
exports.resolve = (modulePath, sourceFile) => {
  if (isBuiltin(modulePath)) return { found: true, path: null };
  let resolved = modulePath;
  if (modulePath.startsWith('.')) {
    resolved = path.resolve(path.dirname(sourceFile), modulePath);
  } else {
    for (const [alias, relativeRoot] of Object.entries(aliasMap)) {
      const root = path.resolve(pagesRoot, relativeRoot);
      if (modulePath === alias && publicAliases.has(alias)) {
        resolved = path.join(root, 'public/index.ts');
        break;
      }
      if (modulePath.startsWith(`${alias}/`)) {
        resolved = path.join(root, modulePath.slice(alias.length + 1));
        break;
      }
    }
  }
  if (path.isAbsolute(resolved)) {
    const found = existingFile(resolved);
    if (found) return { found: true, path: found };
  }
  try {
    return {
      found: true,
      path: require.resolve(modulePath, { paths: [path.dirname(sourceFile), pagesRoot] }),
    };
  } catch {
    return { found: false };
  }
};
