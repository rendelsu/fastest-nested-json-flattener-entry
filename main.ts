import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
process.umask(0o022);

const files = readdirSync(inDir);
let name = '';
for (let i = 0; i < files.length; i++) {
  if (files[i].endsWith('.in')) { name = files[i]; break; }
}
const rows = JSON.parse(readFileSync(inDir + '/' + name, 'utf8'));

const SPECIAL = /[",\n\r]/;
function quote(s) {
  if (!SPECIAL.test(s)) return s;
  return '"' + (s.indexOf('"') === -1 ? s : s.replaceAll('"', '""')) + '"';
}

const cols = Object.create(null);
function collect(obj, prefix) {
  for (const k in obj) {
    const v = obj[k];
    const col = prefix + k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) collect(v, col + '.');
    else cols[col] = 1;
  }
}
for (let i = 0; i < rows.length; i++) collect(rows[i], '');

const names = Object.keys(cols).sort();
const n = names.length;
const index = Object.create(null);
for (let i = 0; i < n; i++) index[names[i]] = i;

const parts = new Array(rows.length + 1);
const header = new Array(n);
for (let i = 0; i < n; i++) header[i] = quote(names[i]);
parts[0] = header.join(',');

function fill(obj, prefix, arr) {
  for (const k in obj) {
    const v = obj[k];
    const col = prefix + k;
    if (v !== null && typeof v === 'object') {
      if (Array.isArray(v)) arr[index[col]] = quote(JSON.stringify(v));
      else fill(v, col + '.', arr);
    } else {
      arr[index[col]] = v === null ? '' : typeof v === 'string' ? quote(v) : '' + v;
    }
  }
}
for (let r = 0; r < rows.length; r++) {
  const arr = new Array(n).fill('');
  fill(rows[r], '', arr);
  parts[r + 1] = arr.join(',');
}

mkdirSync(outDir, { recursive: true, mode: 0o755 });
writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', parts.join('\n') + '\n', { mode: 0o644 });
