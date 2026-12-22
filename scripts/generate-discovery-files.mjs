#!/usr/bin/env node
// Regenerate the machine-readable descriptions of the site from the shared
// catalogue.
//
// The catalogue in green-app/src/data/catalogue.ts is the single list of what
// the site holds. This script keeps four public representations of it in step:
//
//   sitemap.xml        — the URLs the site offers for indexing
//   llms.txt           — the short agent-facing index
//   llms-full.txt      — the long agent-facing background
//   agent-context.json — the structured profile
//
// Nothing else in those files is touched. The hand-written passages are
// preserved verbatim; the catalogue contributes marked sections, and the
// sitemap keeps the lastmod date of every URL that is still published.
//
// Usage: node scripts/generate-discovery-files.mjs [--check]

import { readFileSync, writeFileSync } from "node:fs";
import { register } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

// Node's resolver does not try TypeScript extensions for a relative import,
// but the site's own modules are written that way. Register the hook before
// the catalogue is loaded.
register("./lib/ts-resolve-hooks.mjs", import.meta.url);

const {
  CATALOGUE,
  KINDS,
  STAGES,
  TERRITORIES,
  absoluteUrl,
} = await import("../green-app/src/data/catalogue.ts");

const TODAY = process.env.SOURCE_DATE || new Date().toISOString().slice(0, 10);
const check = process.argv.includes("--check");

// The routes the site publishes that are not catalogue entries: the root and
// the machine-readable files themselves.
const CORE_ROUTES = [
  { url: "/", lastmod: TODAY, changefreq: "weekly", priority: "1.0" },
  { url: "/llms.txt", lastmod: TODAY, changefreq: "weekly", priority: "0.9" },
  { url: "/llms-full.txt", lastmod: TODAY, changefreq: "weekly", priority: "0.9" },
  {
    url: "/agent-context.json",
    lastmod: TODAY,
    changefreq: "weekly",
    priority: "0.9",
  },
];

function changefreqFor(stage) {
  switch (stage) {
    case "live-service":
    case "field-beta":
    case "interactive-model":
      return "weekly";
    case "policy":
      return "yearly";
    case "archive":
      return "yearly";
    default:
      return "monthly";
  }
}

function priorityFor(stage) {
  switch (stage) {
    case "live-service":
    case "field-beta":
    case "public-case-study":
      return "0.9";
    case "policy":
      return "0.3";
    case "archive":
      return "0.5";
    default:
      return "0.8";
  }
}

// ---------------------------------------------------------------------------
// sitemap.xml
// ---------------------------------------------------------------------------

const sitemapPath = join(root, "sitemap.xml");
const existingSitemap = readFileSync(sitemapPath, "utf-8");
const existingBlocks = new Map();
for (const block of existingSitemap.match(/[ \t]*<url>[\s\S]*?<\/url>/g) || []) {
  const loc = (block.match(/<loc>([^<]+)<\/loc>/) || [])[1];
  if (loc) existingBlocks.set(loc, block.trimEnd());
}

const wanted = new Map();
for (const route of CORE_ROUTES) {
  wanted.set(absoluteUrl(route.url), route);
}
for (const entry of CATALOGUE) {
  // A sitemap lists pages on this domain. Services hosted elsewhere are
  // listed in the catalogue and in the archive, but not here.
  if (!entry.discoverability.sitemap || entry.external) continue;
  if (!entry.discoverability.index) throw new Error("noindex in sitemap: " + entry.url);
  const loc = absoluteUrl(entry.url);
  if (wanted.has(loc)) continue;
  wanted.set(loc, {
    url: entry.url,
    lastmod:
      entry.date && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)
        ? entry.date
        : TODAY,
    changefreq: changefreqFor(entry.stage),
    priority: priorityFor(entry.stage),
  });
}

const sitemapBlocks = [];
for (const [loc, block] of existingBlocks) {
  // Keep the published lastmod of a URL that is still published.
  if (wanted.has(loc)) sitemapBlocks.push(block);
}
for (const [loc, route] of wanted) {
  if (existingBlocks.has(loc)) continue;
  sitemapBlocks.push(
    [
      "  <url>",
      `    <loc>${loc}</loc>`,
      `    <lastmod>${route.lastmod}</lastmod>`,
      `    <changefreq>${route.changefreq}</changefreq>`,
      `    <priority>${route.priority}</priority>`,
      "  </url>",
    ].join("\n")
  );
}

const sitemap =
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  sitemapBlocks.join("\n") +
  "\n</urlset>\n";

// ---------------------------------------------------------------------------
// Marked sections in the two text files
// ---------------------------------------------------------------------------

function sectionBlock(name, body) {
  return `<!-- catalogue:${name}:start -->\n${body.trim()}\n<!-- catalogue:${name}:end -->`;
}

// Replace the marked section if it is already there; otherwise insert it,
// marked, so that the next run updates it in place instead of adding a copy.
function replaceSection(text, name, body) {
  const start = `<!-- catalogue:${name}:start -->`;
  const end = `<!-- catalogue:${name}:end -->`;
  const block = sectionBlock(name, body);
  const from = text.indexOf(start);
  const to = text.indexOf(end);
  if (from !== -1 && to !== -1 && to > from) {
    return text.slice(0, from) + block + text.slice(to + end.length);
  }
  return null;
}

function insertBefore(text, marker, block) {
  const at = text.indexOf(marker);
  if (at === -1) throw new Error(`marker not found: ${marker}`);
  return text.slice(0, at) + block + "\n\n" + text.slice(at);
}

function territoryCounts() {
  const counts = {};
  for (const entry of CATALOGUE) {
    if (!entry.discoverability.llms) continue;
    counts[entry.territory] = (counts[entry.territory] || 0) + 1;
  }
  return counts;
}

const counts = territoryCounts();

const territoriesSection = `## Six territories

The site is organised into six territories. This list, the interactive map at
https://domij.info/#map, the searchable archive at https://domij.info/archive/
and the sitemap share a catalogue. Each has its own visibility settings.

${TERRITORIES.map((t) => {
  const names = CATALOGUE.filter(
    (e) => e.territory === t.id && e.discoverability.llms && e.discoverability.map,
  )
    .sort((a, b) => Number(b.stage === "public-case-study") - Number(a.stage === "public-case-study"))
    .slice(0, 6)
    .map((e) => (e.external ? e.url : `https://domij.info${e.url}`));
  const more = counts[t.id] - names.length;
  return [
    `- **${t.num} · ${t.title.en}** (${t.title.zh}) — ${t.question.en}`,
    `  ${t.lede.en}`,
    `  ${names.join(" · ")}${more > 0 ? ` · and ${more} more in the archive` : ""}`,
  ].join("\n");
}).join("\n")}`;

const catalogueSection = `## Catalogue — selected work by stage

Nothing below is a claim of a result. The stage is the useful part: a
published essay, a working draft, a proposed protocol, a design specification,
a field beta, a live service, a proposal, an index, an archive or a policy.

${TERRITORIES.map((t) => {
  const entries = CATALOGUE.filter((e) => e.territory === t.id && e.discoverability.llms);
  const lines = entries.map((e) => {
    const url = e.external ? e.url : `https://domij.info${e.url}`;
    const zh = e.titleZh ? ` / ${e.titleZh}` : "";
    return `- [${e.title}${zh}](${url}) — ${KINDS[e.kind].en}; ${STAGES[e.stage].en}${
      e.date ? `; ${e.date}` : ""
    }${e.discoverability.index ? "" : "; page requests noindex"}`;
  });
  return `### ${t.num} · ${t.title.en} / ${t.title.zh}\n\n${t.question.en}\n\n${lines.join(
    "\n",
  )}`;
}).join("\n\n")}`;

const llmsPath = join(root, "llms.txt");
let llms = readFileSync(llmsPath, "utf-8");
const llmsUpdated =
  replaceSection(llms, "territories", territoriesSection) ??
  insertBefore(
    llms,
    "## Three ways into the work",
    sectionBlock("territories", territoriesSection)
  );

const llmsFullPath = join(root, "llms-full.txt");
let llmsFull = readFileSync(llmsFullPath, "utf-8");
const llmsFullUpdated =
  replaceSection(llmsFull, "catalogue", catalogueSection) ??
  insertBefore(
    llmsFull,
    "## Correspondence",
    sectionBlock("catalogue", catalogueSection)
  );

// ---------------------------------------------------------------------------
// agent-context.json
// ---------------------------------------------------------------------------

const agentPath = join(root, "agent-context.json");
const agent = JSON.parse(readFileSync(agentPath, "utf-8"));
agent.narrativeArc = {
  from: "a million stars",
  to: "the person sitting next to you",
  summary:
    "Six territories, one conversation. The first is a complex adaptive system read from the outside in; the rest turn the same grammar of interaction and feedback on traffic, auctions, learning, household tools, teams and the record itself.",
  chapters: TERRITORIES.map((t) => ({
    num: t.num,
    title: t.narrative.title,
    scale: t.narrative.scale,
    period: t.narrative.period,
    summary: t.narrative.subtitle,
  })),
};
agent.catalogue = {
  note: "Generated from green-app/src/data/catalogue.ts. Placement on the map and search visibility are separate flags.",
  territories: TERRITORIES.map((t) => ({
    id: t.id,
    num: t.num,
    title: t.title,
    question: t.question,
    entryCount: counts[t.id],
  })),
  entries: CATALOGUE.filter((e) => e.discoverability.agent).map((e) => ({
    id: e.id,
    url: absoluteUrl(e.url),
    title: e.title,
    titleZh: e.titleZh,
    kind: e.kind,
    stage: e.stage,
    territory: e.territory,
    date: e.date,
    external: e.external,
    discoverability: e.discoverability,
  })),
};
const agentUpdated = JSON.stringify(agent, null, 2) + "\n";

// ---------------------------------------------------------------------------

const outputs = [
  ["sitemap.xml", sitemap],
  ["llms.txt", llmsUpdated],
  ["llms-full.txt", llmsFullUpdated],
  ["agent-context.json", agentUpdated],
];

if (check) {
  let stale = 0;
  for (const [name, content] of outputs) {
    const current = readFileSync(join(root, name), "utf-8");
    if (current !== content) {
      stale += 1;
      console.error(`stale: ${name}`);
    }
  }
  if (stale) {
    console.error(`${stale} file(s) are out of step with the catalogue`);
    process.exit(1);
  }
  console.log("discovery files match the catalogue");
} else {
  for (const [name, content] of outputs) {
    writeFileSync(join(root, name), content);
    console.log(`wrote ${name}`);
  }
}
