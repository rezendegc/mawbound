/** Size report of the release build. Fails if the first load would break the browser rule. */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIR = 'dist';
const LIMIT = 10 * 1024 * 1024;

const files = readdirSync(DIR, { recursive: true })
  .map((name) => join(DIR, String(name)))
  .filter((path) => statSync(path).isFile());

const groups = {};
let total = 0;
let packed = 0;
for (const path of files) {
  const data = readFileSync(path);
  const type = path.slice(path.lastIndexOf('.') + 1);
  const group = (groups[type] ??= { files: 0, bytes: 0, sent: 0 });
  const sent = type === 'png' ? data.length : gzipSync(data).length;
  group.files++;
  group.bytes += data.length;
  group.sent += sent;
  total += data.length;
  packed += sent;
}

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
console.log('\nSize report (everything loads at the start)');
for (const [type, g] of Object.entries(groups)) console.log(`  ${type}: ${g.files} files, ${kb(g.bytes)}, ${kb(g.sent)} gzipped`);
console.log(`  total: ${files.length} files, ${kb(total)}, ${kb(packed)} gzipped (first load limit ${kb(LIMIT)})`);
if (total > LIMIT) {
  console.error('Over the first load limit.');
  process.exit(1);
}
