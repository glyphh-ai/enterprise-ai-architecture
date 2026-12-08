// The MCP app panel's own script: it learns which architecture to show from the tool's result, then shows it three
// ways: the 3D world (the page's viewer, started only when its tab is open), the layers flat, and the traced request
// as a sequence. A project's architecture comes through the connector's own `project` tool; with no project, the
// reference architecture that ships in the panel is shown.
const $ = (id) => document.getElementById(id);
const read = (id) => JSON.parse($(id).textContent);
const ICONS = read('icons'), REFERENCE = read('reference');
const app = new window.McpApp({ name: 'glyphh-architecture', version: '1' }, {}, { autoResize: true });
const BRIDGE = ['#ff9f43', '#ffd9a8', '#9b8cff'];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');
let arch = null, view = null, booted = false;

async function call(name, args = {}) {
  const r = await app.callServerTool({ name, arguments: args });
  if (r?.isError) throw new Error(r.structuredContent?.error?.message || r.content?.[0]?.text || `${name} failed`);
  return r?.structuredContent || {};
}

function say(text) {
  $('state').textContent = text;
  $('state').hidden = !text;
}

// Colours: a layer's place on the orange-to-purple gradient, and a logo tint that reads on the ink ground.
function mix(a, b, t) {
  const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = n(a), B = n(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function layerColor(L, i) {
  const t = i / Math.max(1, arch.layers.length - 1);
  return L.color || (t < 0.5 ? mix(BRIDGE[0], BRIDGE[1], t * 2) : mix(BRIDGE[1], BRIDGE[2], (t - 0.5) * 2));
}
function readable(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.25 ? mix(hex, '#ffffff', 0.6) : hex;
}
const inView = (it) => (it.in || [arch.views[0].id]).includes(view);

function title(name) {
  const words = String(name).trim().split(/\s+/);
  const last = words.pop();
  $('title').innerHTML = (words.length ? `<span class="line">${esc(words.join(' '))}</span> ` : '') + `<span class="line bridge glow">${esc(last)}</span>`;
}

// ------------------------------------------------------------------ tabs

function showTab(tab) {
  document.body.dataset.tab = tab;
  for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.tab === tab);
  $('sheet').hidden = tab === '3d';
  if (tab === '3d') start3d();
  else if (tab === 'layers') drawLayers();
  else drawSequence();
}

// The viewer is the page's own script: it reads what to draw from window.GLYPHH_VIEWER and builds the world once.
function start3d() {
  if (booted) return;
  booted = true;
  window.GLYPHH_VIEWER = { architecture: structuredClone(arch), icons: ICONS };
  const s = document.createElement('script');
  s.textContent = $('viewer').textContent;
  document.body.append(s);
}

function viewsHtml() {
  if (arch.views.length < 2) return '';
  return `<div class="views" role="group" aria-label="Which view to show">${arch.views.map((v) =>
    `<button type="button" data-view="${esc(v.id)}" aria-pressed="${v.id === view}">${esc(v.name)}</button>`).join('')}</div>`;
}

function chip(it, color) {
  const icon = ICONS[it.icon];
  const tint = readable(it.color || icon?.hex || color);
  const mark = icon
    ? `<img alt="" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(icon.mono ? icon.svg.replaceAll('currentColor', tint) : icon.svg)}">`
    : `<span class="mono" style="--c:${tint}">${esc(it.mono || it.name.slice(0, 1))}</span>`;
  const inner = `${mark}${esc(it.name)}`;
  return it.url ? `<a class="chip" href="${esc(it.url)}" title="${esc(it.about || '')}">${inner}</a>` : `<span class="chip" title="${esc(it.about || '')}">${inner}</span>`;
}

// Layers, flat: the top of the stack first, as the 3D world stands.
function drawLayers() {
  const bands = [...arch.layers].map((L, i) => ({ L, i })).reverse().map(({ L, i }) => {
    const zones = L.zones.map((z) => ({ z, items: z.items.filter(inView) })).filter((q) => q.items.length);
    if (!zones.length) return '';
    const c = layerColor(L, i);
    return `<section class="band" style="--c:${c}"><header><span class="num">${pad2(i + 1)}</span><h3>${esc(L.name)}</h3><p>${esc(L.tagline || '')}</p></header>
      <div class="zones">${zones.map((q) => `<div class="zone"><p class="zlabel">${esc(q.z.name)}</p><div class="tiles">${q.items.map((it) => chip(it, c)).join('')}</div></div>`).join('')}</div></section>`;
  }).filter(Boolean);
  $('sheet').innerHTML = `${viewsHtml()}${bands.join('<div class="stands" aria-hidden="true"></div>')}
    <p class="sub">Product names and logos belong to their owners; showing them is not an endorsement.</p>`;
}

// The traced request: a lifeline for each layer it passes through, the frontier on the left, data on the right.
function drawSequence() {
  const steps = (arch.trace || []).map((s) => ({ ...s, at: arch.layers.findIndex((L) => L.id === s.layer) })).filter((s) => s.at >= 0);
  if (!steps.length) { $('sheet').innerHTML = '<p class="sub">This architecture has no traced request yet. Ask for one to be added to it.</p>'; return; }
  const cols = [...new Set(steps.map((s) => s.at))].sort((a, b) => b - a);
  const colW = Math.max(120, Math.min(190, (window.innerWidth - 60) / cols.length)), row = 50, top = 64;
  const x = (at) => 60 + cols.indexOf(at) * colW, y = (k) => top + 34 + k * row;
  const w = 60 + cols.length * colW, h = y(steps.length) + 10;
  let svg = `<defs><marker id="tip" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#f3efe9"/></marker></defs>`;
  for (const at of cols) {
    const L = arch.layers[at], c = layerColor(L, at), words = L.name.split(' ');
    const half = Math.ceil(words.length / 2), lines = words.length > 2 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [L.name];
    svg += `<line x1="${x(at)}" y1="${top}" x2="${x(at)}" y2="${h}" stroke="${c}" stroke-opacity="0.45" stroke-width="2" stroke-dasharray="4 5"/>`;
    svg += `<text class="who" text-anchor="middle" fill="${c}" x="${x(at)}" y="16"><tspan fill="${c}">${pad2(at + 1)}</tspan></text>`;
    lines.forEach((line, i) => { svg += `<text class="who" text-anchor="middle" x="${x(at)}" y="${32 + i * 14}">${esc(line)}</text>`; });
  }
  steps.forEach((s, k) => {
    const c = layerColor(arch.layers[s.at], s.at), to = x(s.at), from = k ? x(steps[k - 1].at) : to, yy = y(k);
    const label = `<text class="lab" x="${Math.min(from, to) + 10}" y="${yy - 9}">${k + 1}. ${esc(s.title)}</text>`;
    if (from === to) svg += `<circle cx="${to}" cy="${yy}" r="6" fill="${c}"/>${label}`;
    else svg += `<line x1="${from}" y1="${yy}" x2="${to}" y2="${yy}" stroke="#f3efe9" stroke-width="2" marker-end="url(#tip)"/><circle cx="${from}" cy="${yy}" r="4" fill="${c}"/>${label}`;
  });
  $('sheet').innerHTML = `<h2>One request, traced</h2><p class="sub">Each step is where the request is, top of the stack on the left.</p>
    <div class="seq"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="The traced request as a sequence diagram">${svg}</svg></div>
    <ol class="steps-list">${steps.map((s) => `<li><span>${esc(arch.layers[s.at].name)}</span><br><b>${esc(s.title)}</b><br>${esc(s.say)}</li>`).join('')}</ol>`;
}

// ------------------------------------------------------------------ what to show

async function show(data) {
  if (arch) return; // a panel shows the architecture it was opened for
  try {
    let project = data?.project || null;
    if (project && !project.architecture && project.slug) project = (await call('project', { slug: project.slug })).project;
    if (project && !project.architecture) {
      say(`${project.name} has no architecture yet. Ask Claude to design it from the requirements, and it will be drawn here.`);
      return;
    }
    // An entry of Glyphh's catalogue, read through the connector like a project is.
    const entry = !project && data?.catalogue?.id ? (await call('catalogue_entry', { id: data.catalogue.id })).entry : null;
    if (entry && !entry.architecture) {
      say(`${entry.title} has no architecture to draw: it is a method, kept in the catalogue as a plan.`);
      return;
    }
    arch = project ? project.architecture : entry ? entry.architecture : REFERENCE;
    view = arch.views[0].id;
    title(project ? project.name : entry ? entry.title : 'The Enterprise AI Architecture');
    if (project?.url) { $('open').href = project.url; $('open').hidden = false; }
    $('tabs').querySelector('[data-tab="sequence"]').disabled = !(arch.trace || []).length;
    say('');
    const tab = ['3d', 'layers', 'sequence'].includes(data?.view) ? data.view : '3d';
    showTab(tab === 'sequence' && !(arch.trace || []).length ? 'layers' : tab);
  } catch (err) {
    say('The architecture could not be shown: ' + (err?.message || err));
  }
}

$('tabs').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b && !b.disabled && arch) showTab(b.dataset.tab);
});
$('sheet').addEventListener('click', (e) => {
  const b = e.target.closest('[data-view]');
  if (b) { view = b.dataset.view; drawLayers(); }
});
// A panel cannot open a window itself: links go through the host.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="http"]');
  if (!a) return;
  e.preventDefault();
  app.openLink({ url: a.href }).catch(() => {});
});

app.ontoolresult = (result) => show(result?.structuredContent);
app.connect().catch((err) => say('The panel could not connect: ' + (err?.message || err)));
