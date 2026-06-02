import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOOK_LINES =
  /^\s*const \{ colors \} = useTheme\(\);\s*\n\s*const styles = useThemedStyles\(createStyles\);\s*\n?/m;

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory() && name !== 'node_modules') walk(p, acc);
    else if (/\.tsx$/.test(name)) acc.push(p);
  }
  return acc;
}

const HOOK_BLOCK = `  const { colors } = useTheme();\n  const styles = useThemedStyles(createStyles);\n\n`;

let fixed = 0;
for (const dir of ['app', 'components']) {
  for (const file of walk(path.join(root, dir))) {
    let c = fs.readFileSync(file, 'utf8');
    if (!c.includes('useThemedStyles(createStyles)')) continue;

    const fnMatch = c.match(/export (?:default )?function \w+\(\{([\s\S]*?)\}: [^)]+\) \{/);
    if (!fnMatch) continue;
    const paramsBlock = fnMatch[1];
    if (!paramsBlock.includes('useTheme()')) continue;

    const cleanedParams = paramsBlock.replace(HOOK_LINES, '').replace(/^\s*\n/, '');
    c = c.replace(fnMatch[0], (full) => {
      const header = full.slice(0, full.indexOf('{') + 1);
      const tail = full.slice(full.lastIndexOf('}:'));
      return `${header}${cleanedParams}${tail}\n${HOOK_BLOCK}`;
    });

    fs.writeFileSync(file, c);
    fixed++;
    console.log('fixed:', path.relative(root, file));
  }
}
console.log('fixed', fixed);
