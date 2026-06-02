import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BAD = /^\s*const formStyles = useFormStyles\(\);\s*\n/m;

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory() && name !== 'node_modules') walk(p, acc);
    else if (/\.tsx$/.test(name)) acc.push(p);
  }
  return acc;
}

let n = 0;
for (const file of walk(path.join(root, 'app')).concat(walk(path.join(root, 'components')))) {
  let c = fs.readFileSync(file, 'utf8');
  if (!c.includes('const formStyles = useFormStyles()')) continue;

  const fnMatch = c.match(/export (?:default )?function \w+\(\{([\s\S]*?)\}: [^)]+\) \{/);
  if (!fnMatch || !fnMatch[1].includes('useFormStyles')) continue;

  const cleaned = fnMatch[1].replace(BAD, '');
  const replacement = fnMatch[0].replace(fnMatch[1], cleaned);
  let next = c.replace(fnMatch[0], replacement);
  if (!next.includes('const formStyles = useFormStyles()')) {
    next = next.replace(
      /(\}: [^)]+\) \{)\n/,
      '$1\n  const formStyles = useFormStyles();\n'
    );
  }
  fs.writeFileSync(file, next);
  n++;
  console.log(path.relative(root, file));
}
console.log('fixed', n);
