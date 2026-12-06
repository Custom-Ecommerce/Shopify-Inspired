// pnpm --filter @markaz/design-tokens check:contrast
// Fails (exit 1) if any of the 4 themes x light/dark misses a required token or a contrast target. Reads the real theme files; there is no copy of the numbers here.
import { runChecks } from './checks.mjs';

const { rows, failures, checked } = runChecks();
const table = process.argv.includes('--table');
if (table) {
  console.log('| theme | mode | pair | ratio | needs |');
  console.log('|---|---|---|---|---|');
  for (const r of rows.filter((x) => x.kind !== 'distinct')) {
    const need = r.kind === 'band' ? `${r.min}–${r.max}` : String(r.min);
    console.log(`| ${r.theme} | ${r.mode} | ${r.fg} on ${r.bg} | ${r.ratio.toFixed(2)} | ${need} ${r.ok ? '' : 'FAIL'} |`);
  }
}
if (failures.length > 0) {
  console.error(`check:contrast FAILED: ${failures.length} problem(s) in ${checked} checks`);
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log(`check:contrast OK: ${checked} checks, 4 themes x light/dark`);
