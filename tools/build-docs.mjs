// Writes the architecture out in words, from the same architecture.json the page draws:
// skills/enterprise-ai-architecture/references/architecture.md (what the skill reads, and what the README links to).
//
//   node tools/build-docs.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const skill = join(here, '..', 'skills', 'enterprise-ai-architecture');
const arch = JSON.parse(readFileSync(join(skill, 'site', 'architecture.json'), 'utf8'));
const first = arch.views[0].id;
const pad = (n) => String(n).padStart(2, '0');
const viewName = Object.fromEntries(arch.views.map((v) => [v.id, v.name]));

const out = [];
out.push(`# ${arch.title}, written out`, '');
out.push(`Everything the 3D page shows, as text. Product names were checked on ${arch.checked}; this field moves fast, so check a name before you rely on it.`, '');
out.push('Generated from `site/architecture.json` by `tools/build-docs.mjs`. Edit the JSON, not this file.', '');
out.push('## The stack at a glance', '');
out.push('Read it bottom to top: each layer stands on the one below it.', '');
out.push('```');
[...arch.layers].reverse().forEach((L) => {
  const i = arch.layers.indexOf(L);
  out.push(`${pad(i + 1)}  ${L.name.toUpperCase().padEnd(28)} ${L.tagline}`);
});
out.push('```', '');
out.push('## The views', '');
for (const v of arch.views) out.push(`- **${v.name}**: ${v.about}`);
out.push('');

arch.layers.forEach((L, i) => {
  out.push(`## ${pad(i + 1)} · ${L.name}`, '', `**${L.tagline}**`, '', L.about, '');
  for (const z of L.zones) {
    out.push(`### ${z.name}`, '', '| Product | From | What it does | In |', '| --- | --- | --- | --- |');
    for (const it of z.items) {
      const name = it.url ? `[${it.name}](${it.url})` : it.name;
      out.push(`| ${name} | ${it.by || ''} | ${it.about || ''} | ${(it.in || [first]).map((v) => viewName[v]).join(', ')} |`);
    }
    out.push('');
  }
});

out.push('## One request, traced through the stack', '');
arch.trace.forEach((s, i) => {
  const L = arch.layers.find((l) => l.id === s.layer);
  out.push(`${i + 1}. **${s.title}** (${L.name}). ${s.say}`);
});
out.push('');
writeFileSync(join(skill, 'references', 'architecture.md'), out.join('\n'));
console.log('references/architecture.md written');
