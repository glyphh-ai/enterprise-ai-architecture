// Builds the MCP app panel that the Glyphh server serves (ui://glyphh/architecture/<n>): one HTML file holding the
// viewer (site/app.js with three.js, bundled), the page's styles, the logos and the reference architecture.
//
//   cd tools && npm install && node build-panel.mjs [out.html]
//
// The default output is ../../server/src/glyphh_server/mcp/panel/architecture.html (the server's checkout beside this
// one). The server puts the MCP Apps client where __APP_JS__ stands when it serves the page.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = dirname(fileURLToPath(import.meta.url));
const site = join(here, '..', 'skills', 'enterprise-ai-architecture', 'site');
const out = resolve(process.argv[2] || join(here, '..', '..', 'server', 'src', 'glyphh_server', 'mcp', 'panel', 'architecture.html'));
const text = (...p) => readFileSync(join(...p), 'utf8');

const bundled = await build({ entryPoints: [join(site, 'app.js')], bundle: true, format: 'iife', minify: true, write: false, legalComments: 'none' });
const viewer = bundled.outputFiles[0].text;
if (viewer.includes('__APP_JS__')) throw new Error('the viewer holds the placeholder the server replaces');

// Inside a <script> element only "</script" ends it early: JSON takes "<\/" for every "</", code only for that tag.
const json = (s) => JSON.stringify(JSON.parse(s)).replaceAll('</', '<\\/');
const code = (s) => s.replace(/<\/script/gi, '<\\/script');

const page = text(here, 'panel', 'panel.html')
  .replace('/*__CSS__*/', () => text(site, 'app.css') + '\n' + text(here, 'panel', 'panel.css'))
  .replace('__ICONS__', () => json(text(site, 'icons.json')))
  .replace('__REFERENCE__', () => json(text(site, 'architecture.json')))
  .replace('__VIEWER__', () => code(viewer))
  .replace('__PANEL_JS__', () => code(text(here, 'panel', 'panel.js')));
writeFileSync(out, page);
console.log(`${out}: ${(page.length / 1024).toFixed(0)} KB`);
