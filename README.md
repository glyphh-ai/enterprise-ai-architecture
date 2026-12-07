# The Enterprise AI Architecture

The modern enterprise AI stack as a 3D world you can ride: seven layers, from the systems of record up to the
frontier labs, with the products that matter in each. A free resource from the YouTube channel
[Bridging Business & Technology](https://www.youtube.com/@crtimmerman) and [Glyphh Labs](https://glyphh.ai).

**Open it: https://glyphh-ai.github.io/enterprise-ai-architecture/**

[![The Enterprise AI Architecture](skills/enterprise-ai-architecture/site/assets/og.png)](https://glyphh-ai.github.io/enterprise-ai-architecture/)

Drag to turn the stack, tap a layer to ride in, tap a product to read what it does. Switch between the full
landscape, an AWS stack and an open-source stack. Press **Trace a request** to follow one question down through
every layer and back.

## The seven layers

Read it bottom to top: each layer stands on the one below.

```
07  FRONTIER LABS & HARNESSES   The models, and the harnesses people and agents work in
06  AGENT PLATFORMS             Where agents are built, run and managed
05  MODELS & HOSTING            Where models are served, tuned and routed to, and where apps run
04  TRUST LAYER                 Every call is identified, checked, routed and logged
03  SEMANTIC & CONTEXT LAYER    What the data means, in words an agent can use
02  INTEGRATION  |  ETL         How data and actions move between systems
01  DATA                        Where the business actually lives
```

Everything on the page is also written out as text, product by product:
[the architecture, written out](skills/enterprise-ai-architecture/references/architecture.md).

## Get it as a Claude skill

The skill gives Claude the architecture as a reference, a way to map your own company's stack onto it and find the
gaps, and the page itself as a template, so Claude can build an interactive diagram of *your* stack.

**Claude Code**

```
/plugin marketplace add glyphh-ai/enterprise-ai-architecture
/plugin install enterprise-ai-architecture@enterprise-ai-architecture
```

**Claude apps** (claude.ai, desktop): download
[enterprise-ai-architecture.skill](https://github.com/glyphh-ai/enterprise-ai-architecture/releases/latest/download/enterprise-ai-architecture.skill)
and add it under Settings → Capabilities → Skills.

Then ask, for example:

- "Where does an MCP gateway sit, and what is it for?"
- "We run Salesforce, SAP, Snowflake and Boomi, and we are starting with Claude. Map our AI stack and tell me what is missing."
- "Build me the interactive page for our stack, with a 'today' view and a 'target' view."

## Make your own

The page is a static site with no build step. All of its content is one file,
[`architecture.json`](skills/enterprise-ai-architecture/site/architecture.json): layers, zones, products, views
and the traced request. Change the file and the world changes. The format is in
[`references/schema.md`](skills/enterprise-ai-architecture/references/schema.md).

```
skills/enterprise-ai-architecture/
  SKILL.md                 what Claude reads
  references/              the architecture in words, and the format of architecture.json
  scripts/check.mjs        checks an architecture.json           node scripts/check.mjs site
  scripts/add-icon.mjs     adds a logo to icons.json
  site/                    the page: index.html, app.css, app.js, architecture.json, icons.json
tools/                     only for this repo: rebuilds icons.json, the three.js bundle and the written-out doc
test/                      node --test
```

Fork it, edit `architecture.json`, and publish the `site/` folder on any static host. It takes two query
parameters: `?view=aws` opens on a view, and `?reel` hides the controls and plays itself, for recording a short.

To work on this repo:

```
npm test                                  # checks the data, the files and the written-out doc
cd tools && npm install && npm run icons  # after adding a product with a new logo
node tools/build-docs.mjs                 # after changing architecture.json
```

## Corrections

This field renames itself monthly. Product names were last checked on the date in `architecture.json`
(`checked`). If something is wrong, out of date or missing, open an issue or a pull request against
`architecture.json`; that one file is the source for the page, the skill and the doc.

## Credits and licence

Code and content: Apache-2.0, © 2026 Glyphh AI LLC. See [LICENSE](LICENSE) and [NOTICE](NOTICE).

The page is drawn with [three.js](https://threejs.org) (MIT). Logos come from
[Simple Icons](https://simpleicons.org) (CC0), [Lobe Icons](https://github.com/lobehub/lobe-icons) (MIT),
[gilbarbara/logos](https://github.com/gilbarbara/logos) (CC0) and Wikimedia Commons. **Product names and logos are
trademarks of their owners.** They are shown to identify the products, and showing them is not an endorsement by
or of anyone. An owner who wants a logo changed or removed: open an issue or write to support@glyphh.ai.
