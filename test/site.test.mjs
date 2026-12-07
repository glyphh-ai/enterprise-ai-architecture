// What must hold for the page, the skill and the written-out doc to agree with each other.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check } from '../skills/enterprise-ai-architecture/scripts/check.mjs';
import { clean } from '../skills/enterprise-ai-architecture/scripts/icon.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const skill = join(root, 'skills', 'enterprise-ai-architecture');
const site = join(skill, 'site');
const read = (...p) => readFileSync(join(...p), 'utf8');
const arch = JSON.parse(read(site, 'architecture.json'));
const icons = JSON.parse(read(site, 'icons.json'));
const items = arch.layers.flatMap((L) => L.zones.flatMap((z) => z.items));

test('architecture.json is sound', () => {
  const { problems } = check(arch, icons);
  assert.deepEqual(problems, []);
});

test('the check catches what it says it catches', () => {
  const broken = structuredClone(arch);
  broken.layers[0].zones[0].items.push({ ...broken.layers[0].zones[0].items[0] });
  broken.layers[1].zones[0].items[0].in = ['nowhere'];
  broken.trace[0].layer = 'missing';
  const { problems } = check(broken, icons);
  assert.equal(problems.length, 3);
});

test('seven layers, bottom to top, data first and the frontier last', () => {
  assert.deepEqual(arch.layers.map((L) => L.id), ['data', 'movement', 'semantic', 'trust', 'compute', 'agents', 'frontier']);
});

test('every view shows something in every layer', () => {
  for (const v of arch.views) {
    for (const L of arch.layers) {
      const n = L.zones.flatMap((z) => z.items).filter((it) => (it.in || [arch.views[0].id]).includes(v.id)).length;
      assert.ok(n > 0, `view ${v.id} has nothing in layer ${L.id}`);
    }
  }
});

test('every item says what it is, who makes it and where to read more', () => {
  for (const it of items) {
    assert.ok(it.about && it.about.length > 10, `${it.id} has no about`);
    assert.ok(it.by, `${it.id} has no by`);
    assert.match(it.url || '', /^https:\/\//, `${it.id} has no https url`);
  }
});

test('every item has a logo in icons.json or letters to draw', () => {
  for (const it of items) assert.ok(it.icon ? icons[it.icon] : it.mono, `${it.id} has neither a known icon nor mono letters`);
});

test('every logo is an svg with a size the page can draw', () => {
  for (const [slug, icon] of Object.entries(icons)) {
    assert.match(icon.svg, /^<svg [^>]*width="\d+" height="\d+"/, slug);
    assert.ok(icon.ratio > 0, slug);
  }
});

test('the trace works in every view', () => {
  for (const v of arch.views) {
    for (const s of arch.trace) {
      const L = arch.layers.find((l) => l.id === s.layer);
      const live = L.zones.filter((z) => !s.zone || z.id === s.zone).flatMap((z) => z.items).filter((it) => (it.in || [arch.views[0].id]).includes(v.id));
      assert.ok(live.length, `view ${v.id}: trace step "${s.title}" finds no item`);
    }
  }
});

test('the page loads only files that are there', () => {
  const html = read(site, 'index.html');
  for (const [, ref] of html.matchAll(/(?:src|href)="((?!https?:|mailto:|#)[^"]+)"/g)) {
    assert.ok(existsSync(join(site, ref.split('?')[0])), `index.html points to ${ref}, which is missing`);
  }
  for (const f of ['app.js', 'app.css', 'vendor/three.bundle.js', 'assets/og.png']) assert.ok(existsSync(join(site, f)), f);
});

test('the written-out doc matches architecture.json', () => {
  const doc = read(skill, 'references', 'architecture.md');
  for (const it of items) assert.ok(doc.includes(it.name), `references/architecture.md does not mention ${it.name}: run node tools/build-docs.mjs`);
  for (const s of arch.trace) assert.ok(doc.includes(s.title), `the doc is missing trace step "${s.title}"`);
});

test('the skill is a skill', () => {
  const md = read(skill, 'SKILL.md');
  const front = md.match(/^---\n([\s\S]*?)\n---/)[1];
  assert.match(front, /^name: enterprise-ai-architecture$/m);
  const description = front.match(/^description: (.*)$/m)[1];
  assert.ok(description.length > 80 && description.length <= 1024);
  for (const L of arch.layers) assert.ok(md.toLowerCase().includes(L.name.toLowerCase().split(' & ')[0]), `SKILL.md does not name the layer ${L.name}`);
  const plugin = JSON.parse(read(root, '.claude-plugin', 'plugin.json'));
  assert.equal(plugin.name, 'enterprise-ai-architecture');
});

test('a logo file is cleaned into something drawable', () => {
  const out = clean('<?xml version="1.0"?><!-- x --><svg viewBox="0 0 200 100" class="a"><path d="M0 0"/></svg>');
  assert.equal(out.ratio, 2);
  assert.match(out.svg, /^<svg width="128" height="64" xmlns="http:\/\/www.w3.org\/2000\/svg" viewBox="0 0 200 100">/);
});
