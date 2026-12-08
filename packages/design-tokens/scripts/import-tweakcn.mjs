// Converts tweakcn registry JSON files (cssVars.light / cssVars.dark) into themes/upstream/<id>.css.
// The values are copied untouched. Only the selectors change: :root -> [data-theme="<id>"], .dark -> [data-theme="<id>"].dark.
// Font families are NOT copied: fonts are a separate axis (src/fonts.ts), a colour theme never dictates them.
//
// Usage:  node scripts/import-tweakcn.mjs <dir with amber-minimal.json caffeine.json candyland.json claude.json>
// Fetch the JSON with curl (https://tweakcn.com/r/themes/<id>.json) into a scratch folder. Do NOT run `shadcn add <theme>` in an app: it overwrites :root.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const source = process.argv[2];
if (!source) {
  console.error('usage: node scripts/import-tweakcn.mjs <dir with the four registry JSON files>');
  process.exit(1);
}
const IDS = ['amber-minimal', 'caffeine', 'candyland', 'claude'];

function block(selector, vars) {
  const lines = Object.entries(vars).filter(([name]) => !name.startsWith('font-')).map(([name, value]) => `  --${name}: ${value};`);
  return `${selector} {\n${lines.join('\n')}\n}\n`;
}

fs.mkdirSync(path.join(root, 'themes', 'upstream'), { recursive: true });
for (const id of IDS) {
  const file = path.join(source, id + '.json');
  const json = JSON.parse(fs.readFileSync(file, 'utf8'));
  const { light, dark } = json.cssVars ?? {};
  if (!light || !dark) throw new Error(id + ': the registry JSON has no cssVars.light / cssVars.dark');
  const header = `/* ${id}: tweakcn registry values (https://tweakcn.com/r/themes/${id}.json), untouched apart from the font families, which are left out. Only the selectors were changed from :root and .dark. Fixes live in ../overrides/${id}.css, never here. */\n`;
  const css = header + block(`[data-theme="${id}"]`, light) + '\n' + block(`[data-theme="${id}"].dark`, dark);
  fs.writeFileSync(path.join(root, 'themes', 'upstream', id + '.css'), css);
  console.log('wrote themes/upstream/' + id + '.css (' + Object.keys(light).length + ' light, ' + Object.keys(dark).length + ' dark variables)');
}
