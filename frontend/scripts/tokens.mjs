// Erzeugt src/styles/tokens.css aus design/tokens.json (Quelle: Brand Kit "EDC CRM").
// Hell ist :root, Dunkel greift über [data-theme="dark"].
import { readFileSync, writeFileSync } from 'node:fs';

const t = JSON.parse(readFileSync(new URL('../design/tokens.json', import.meta.url), 'utf8'));
const ref = (v) => String(v).replace(/\{([\w-]+)\}/g, 'var(--$1)');
const themed = [...t.color.tokens, ...t.shadow.tokens];
const vars = (theme) =>
  themed.map((x) => `  --${x.name}: ${ref(typeof x.value === 'object' ? x.value[theme] : x.value)};`).join('\n');
const flat = [...t.spacing.tokens, ...t.radius.tokens].map((x) => `  --${x.name}: ${x.value};`).join('\n');

const css = `/* Generiert von scripts/tokens.mjs – nicht von Hand ändern. */
:root {
${vars('light')}
${flat}
}

[data-theme="dark"] {
${vars('dark')}
}
`;
writeFileSync(new URL('../src/styles/tokens.css', import.meta.url), css);
console.log(`tokens.css: ${themed.length} Farb-/Schatten-Tokens, ${t.spacing.tokens.length + t.radius.tokens.length} feste Tokens`);
