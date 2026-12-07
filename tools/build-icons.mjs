// Builds site/icons.json: one entry per icon slug used in architecture.json.
//
//   cd tools && npm install && node build-icons.mjs
//
// Where a slug's logo comes from, first match wins:
//   1. tools/icons.map.json   { "slug": "file:name.svg" | "lobe:name" | "si:name" }
//   2. tools/logos/<slug>.svg or .png
//   3. @lobehub/icons-static-svg   <slug>-color.svg, then <slug>.svg (MIT)
//   4. simple-icons               <slug> (CC0)
// A slug with no logo anywhere is left out; the page then draws the product's initials.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as si from 'simple-icons';
import { fromFile } from '../skills/enterprise-ai-architecture/scripts/icon.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const site = join(here, '..', 'skills', 'enterprise-ai-architecture', 'site');
const lobe = join(here, 'node_modules', '@lobehub', 'icons-static-svg', 'icons');
const arch = JSON.parse(readFileSync(join(site, 'architecture.json'), 'utf8'));
const map = JSON.parse(readFileSync(join(here, 'icons.map.json'), 'utf8'));
const simple = new Map(Object.values(si).filter((v) => v && v.slug).map((v) => [v.slug, v]));

const file = (path) => (existsSync(path) ? fromFile(path) : null);
const fromLogos = (name) => file(join(here, 'logos', name));
function fromLobe(name) {
  const icon = file(join(lobe, name + '.svg'));
  return icon && { ...icon, mono: icon.mono && !name.endsWith('-color') };
}
function fromSimple(name) {
  const icon = simple.get(name);
  if (!icon) return null;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 24 24" fill="currentColor"><path d="${icon.path}"/></svg>`, mono: true, hex: '#' + icon.hex.toLowerCase(), ratio: 1 };
}
function resolve(slug) {
  const rule = map[slug];
  if (rule) {
    const [kind, name] = rule.split(':');
    const got = kind === 'file' ? fromLogos(name) : kind === 'lobe' ? fromLobe(name) : fromSimple(name);
    if (!got) throw new Error(`icons.map.json: ${slug} -> ${rule} was not found`);
    return got;
  }
  return fromLogos(slug + '.svg') || fromLogos(slug + '.png') || fromLobe(slug + '-color') || fromLobe(slug) || fromSimple(slug);
}

const slugs = new Set();
for (const layer of arch.layers) for (const zone of layer.zones) for (const item of zone.items) if (item.icon) slugs.add(item.icon);
const out = {}, missing = [];
for (const slug of [...slugs].sort()) {
  const icon = resolve(slug);
  if (icon) out[slug] = icon; else missing.push(slug);
}
writeFileSync(join(site, 'icons.json'), JSON.stringify(out) + '\n');
console.log(`${Object.keys(out).length} icons written to site/icons.json`);
if (missing.length) console.log('no logo found (the page draws initials): ' + missing.join(', '));
