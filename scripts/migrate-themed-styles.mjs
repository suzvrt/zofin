/**
 * Migrates files that import `colors` from theme and use module-level StyleSheet.create.
 * Run: node scripts/migrate-themed-styles.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dirs = ['app', 'components', 'hooks'];
const SKIP = [
  'list/grouped-list-styles',
  'themed-styles',
  'useTheme.ts',
  'useFormStyles.ts',
  'useGlassScreen.ts',
  'Button.tsx',
  'ScreenDepthBackground',
  'GlassCard.tsx',
  'Card.tsx',
  'FormField',
  'FormInput',
];

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory() && name !== 'node_modules') walk(p, acc);
    else if (/\.tsx$/.test(name)) acc.push(p);
  }
  return acc;
}

function migrate(content) {
  if (!content.includes("from '@/constants/theme'")) return null;
  if (!/\bcolors\b/.test(content)) return null;
  if (content.includes('useThemedStyles')) return null;
  if (!/const styles = StyleSheet\.create/.test(content)) return null;
  if (!/import\s*\{[^}]*\bcolors\b/.test(content)) return null;

  let next = content;

  next = next.replace(
    /import\s*\{([^}]*)\}\s*from\s*'@\/constants\/theme';/,
    (m, imports) => {
      const parts = imports.split(',').map((s) => s.trim()).filter(Boolean);
      const withoutColors = parts.filter((p) => !/^colors\b/.test(p) && p !== 'colors');
      const typeLine = "import type { ThemeColors } from '@/constants/theme';\n";
      const themeLine = withoutColors.length
        ? `import { ${withoutColors.join(', ')} } from '@/constants/theme';\n`
        : '';
      return `${typeLine}${themeLine}import { useTheme } from '@/hooks/useTheme';\nimport { useThemedStyles } from '@/utils/themed-styles';`;
    }
  );

  const styleMatch = next.match(
    /const styles = StyleSheet\.create\(\{([\s\S]*?)\}\);/
  );
  if (!styleMatch) return null;

  const styleBody = styleMatch[1].replace(/\bcolors\./g, 'c.');
  const createFn = `function createStyles(c: ThemeColors) {\n  return StyleSheet.create({${styleBody}});\n}\n\n`;

  next = next.replace(/const styles = StyleSheet\.create\(\{[\s\S]*?\}\);\n?/, createFn);

  const fnRegex = /export (?:default )?function (\w+)\([^)]*\)\s*\{/g;
  let match;
  let fnName = null;
  while ((match = fnRegex.exec(next)) !== null) {
    fnName = match[1];
  }
  if (!fnName) return null;

  const hookLines =
    '  const { colors } = useTheme();\n  const styles = useThemedStyles(createStyles);\n';

  const fnStart = next.lastIndexOf(`function ${fnName}(`);
  const brace = next.indexOf('{', fnStart);
  if (brace === -1) return null;

  const afterBrace = next.slice(brace + 1, brace + 80);
  if (afterBrace.includes('useThemedStyles')) return null;

  next = next.slice(0, brace + 1) + '\n' + hookLines + next.slice(brace + 1);

  return next;
}

let changed = 0;
for (const dir of dirs) {
  const full = path.join(root, dir);
  if (!fs.existsSync(full)) continue;
  for (const file of walk(full)) {
    const rel = path.relative(root, file).replace(/\\/g, '/');
    if (SKIP.some((s) => rel.includes(s))) continue;
    const content = fs.readFileSync(file, 'utf8');
    const migrated = migrate(content);
    if (migrated && migrated !== content) {
      fs.writeFileSync(file, migrated);
      console.log('migrated:', rel);
      changed++;
    }
  }
}
console.log('done,', changed, 'files');
