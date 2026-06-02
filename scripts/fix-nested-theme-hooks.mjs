import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOOK = `  const { colors } = useTheme();\n  const styles = useThemedStyles(createStyles);\n`;

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory() && name !== 'node_modules') walk(p, acc);
    else if (/\.tsx$/.test(name)) acc.push(p);
  }
  return acc;
}

function patchFile(file) {
  let c = fs.readFileSync(file, 'utf8');
  if (!c.includes('useThemedStyles(createStyles)')) return false;
  if (!c.includes('function createStyles')) return false;

  const fnRegex = /function (\w+)\([^)]*\)[^{]*\{/g;
  let m;
  let changed = false;
  while ((m = fnRegex.exec(c)) !== null) {
    const name = m[1];
    if (name === 'createStyles') continue;
    const start = m.index + m[0].length;
    const slice = c.slice(start, start + 200);
    if (!slice.includes('styles.') && !slice.includes('colors.')) continue;
    if (slice.includes('useThemedStyles')) continue;
    c = c.slice(0, start) + '\n' + HOOK + c.slice(start);
    fnRegex.lastIndex = start + HOOK.length + 20;
    changed = true;
  }
  if (changed) fs.writeFileSync(file, c);
  return changed;
}

let n = 0;
for (const dir of ['app', 'components']) {
  for (const file of walk(path.join(root, dir))) {
    if (patchFile(file)) {
      n++;
      console.log(path.relative(root, file));
    }
  }
}
console.log('patched', n);
