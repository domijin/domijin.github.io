// The shared catalogue is the single list of what the site holds. These
// checks keep it honest, and keep the four machine-readable descriptions of
// the site — sitemap.xml, llms.txt, llms-full.txt and agent-context.json —
// in step with it.
//
// Run: cd green-app && node --test tests/catalogue.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  CATALOGUE,
  KINDS,
  STAGES,
  TERRITORIES,
  absoluteUrl,
} from "../src/data/catalogue.ts";
import { WRITINGS_DATA } from "../src/data/contextMapData.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (name) => readFileSync(join(root, name), "utf-8");

const sitemap = read("sitemap.xml");
const llms = read("llms.txt");
const llmsFull = read("llms-full.txt");
const agentContext = read("agent-context.json");

const TERRITORY_IDS = TERRITORIES.map((t) => t.id);

test("every catalogue entry is well formed", () => {
  const ids = new Set();
  const urls = new Set();
  for (const entry of CATALOGUE) {
    assert.ok(entry.id && !ids.has(entry.id), `duplicate id ${entry.id}`);
    ids.add(entry.id);
    assert.ok(entry.url && !urls.has(entry.url), `duplicate url ${entry.url}`);
    urls.add(entry.url);
    assert.ok(
      TERRITORY_IDS.includes(entry.territory),
      `${entry.id} has territory ${entry.territory}`,
    );
    assert.ok(entry.title.trim(), `${entry.id} has no title`);
    assert.ok(entry.summary.trim(), `${entry.id} has no summary`);
    assert.ok(KINDS[entry.kind], `${entry.id} has kind ${entry.kind}`);
    assert.ok(STAGES[entry.stage], `${entry.id} has stage ${entry.stage}`);
    assert.ok(
      entry.url.startsWith("/") || entry.url.startsWith("https://"),
      `${entry.id} has an unusable url`,
    );
    assert.equal(
      entry.external,
      entry.url.startsWith("https://"),
      `${entry.id} disagrees with itself about being external`,
    );
  }
});

test("the six territories are bilingual and each carries a question", () => {
  assert.equal(TERRITORIES.length, 6);
  for (const territory of TERRITORIES) {
    assert.ok(territory.title.en && territory.title.zh, territory.id);
    assert.ok(territory.question.en && territory.question.zh, territory.id);
    assert.ok(territory.lede.en && territory.lede.zh, territory.id);
    assert.ok(territory.narrative.title, territory.id);
  }
  assert.deepEqual(
    TERRITORIES.map((t) => t.id),
    [
      "the-universe",
      "making-decisions",
      "learning",
      "human-agency",
      "working-together",
      "things-worth-preserving",
    ],
  );
});

test("every essay mirrored on this site is in the catalogue exactly once", () => {
  const urls = CATALOGUE.map((e) => e.url);
  for (const writing of WRITINGS_DATA) {
    const hits = urls.filter((u) => u === writing.localUrl);
    assert.equal(hits.length, 1, `${writing.localUrl} appears ${hits.length}`);
  }
});

test("the sitemap holds exactly the entries that ask to be indexed", () => {
  const published = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const publishedSet = new Set(published);
  assert.equal(publishedSet.size, published.length, "duplicate sitemap url");
  for (const entry of CATALOGUE) {
    if (!entry.discoverability.sitemap) continue;
    // A sitemap lists pages on this domain only.
    if (entry.external) continue;
    assert.ok(
      publishedSet.has(absoluteUrl(entry.url)),
      `${entry.url} asks to be indexed but is not in the sitemap`,
    );
  }
  for (const loc of published) {
    const entry = CATALOGUE.find((e) => absoluteUrl(e.url) === loc);
    if (!entry) {
      // The root and the machine-readable files are not catalogue entries.
      assert.ok(
        [
          "https://domij.info/",
          "https://domij.info/llms.txt",
          "https://domij.info/llms-full.txt",
          "https://domij.info/agent-context.json",
        ].includes(loc),
        `${loc} is in the sitemap but not in the catalogue`,
      );
      continue;
    }
    assert.ok(
      entry.discoverability.sitemap,
      `${loc} is in the sitemap but does not ask to be indexed`,
    );
  }
});

test("a page kept out of the index is not offered to a crawler", () => {
  // These are the pages the review said should stay out: the unlisted SOAR
  // articles, the memorial pages, and the hosts that no longer resolve or
  // have been retired.
  const excluded = [
    "/articles/soar/",
    "/lovingmemory/",
    "projects.domij.info",
    "radio.domij.info",
    "social-contract.domij.info",
    "lsst.domij.info",
    "future.domij.info",
    "nextjs-dashboard-weld-iota.vercel.app",
    "zhe-li-xiao-zhong-hai-wai-xiao-you",
    "404.html",
    "scripts/templates/working-draft",
    "docs/reading-the-landscape",
  ];
  const files = {
    "sitemap.xml": sitemap,
    "llms.txt": llms,
    "llms-full.txt": llmsFull,
    "agent-context.json": agentContext,
  };
  for (const [name, text] of Object.entries(files)) {
    for (const needle of excluded) {
      assert.ok(
        !text.includes(needle),
        `${name} still advertises ${needle}`,
      );
    }
  }
});

test("local noindex flags match robots directives and stay out of XML", () => {
  for (const e of CATALOGUE.filter(e => !e.external && !e.discoverability.index)) {
    const html = readFileSync(join(root, e.url, e.url.endsWith("/") ? "index.html" : ""), "utf8");
    assert.match(html, /<meta[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i);
    assert.equal(e.discoverability.sitemap, false);
  }
});

test("the portfolio and film index remain on the map", () => {
  const byUrl = (url) => CATALOGUE.find((e) => e.url === url);
  for (const url of ["/psa-videos/", "/projects/"]) {
    const entry = byUrl(url);
    assert.ok(entry, `${url} is not in the catalogue`);
    assert.equal(entry.discoverability.index, false, `${url} should be noindex`);
    assert.equal(
      entry.discoverability.sitemap,
      false,
      `${url} should not be in the sitemap`,
    );
    assert.equal(entry.discoverability.map, true, `${url} should be on the map`);
  }
  // The PSA index carries its rights warning with it.
  const psa = byUrl("/psa-videos/");
  assert.match(psa.summary, /rights/i);
  assert.match(psa.summaryZh, /版权/);
});

test("the SOAR case study claims no result and keeps private things out", () => {
  const soar = CATALOGUE.find((e) => e.url === "/projects/soar-finance/");
  assert.ok(soar, "the SOAR case study is not in the catalogue");
  assert.equal(soar.stage, "public-case-study");
  assert.equal(soar.discoverability.index, true);
  assert.match(soar.summary, /synthetic/i);
  assert.match(soar.summaryZh, /合成/);
  // The sign-in destination is reachable but is not a public page to index.
  const app = CATALOGUE.find((e) => e.url === "https://soar.domij.info/");
  assert.ok(app);
  assert.equal(app.discoverability.index, false);
  assert.equal(app.discoverability.map, false);
  assert.equal(app.discoverability.archive, false);
  assert.equal(soar.territory, "working-together");
  for (const file of [llms, llmsFull, agentContext]) {
    assert.ok(file.includes(soar.url));
    assert.ok(!file.includes(app.url));
  }
});

test("the agent context respects catalogue visibility", () => {
  const parsed = JSON.parse(agentContext);
  assert.ok(parsed.catalogue, "agent-context.json has no catalogue");
  assert.deepEqual(parsed.catalogue.entries.map(e => e.id), CATALOGUE.filter(e => e.discoverability.agent).map(e => e.id));
  assert.equal(parsed.catalogue.territories.length, TERRITORIES.length);
  assert.equal(parsed.narrativeArc.chapters.length, TERRITORIES.length);
  for (const entry of parsed.catalogue.entries) {
    const source = CATALOGUE.find((e) => e.id === entry.id);
    assert.ok(source, `${entry.id} is not in the catalogue`);
    assert.equal(entry.stage, source.stage);
    assert.equal(entry.territory, source.territory);
    assert.deepEqual(entry.discoverability, source.discoverability);
  }
});

test("the two text files describe every territory", () => {
  for (const territory of TERRITORIES) {
    assert.ok(
      llms.includes(territory.title.en),
      `llms.txt does not mention ${territory.title.en}`,
    );
    assert.ok(
      llmsFull.includes(territory.title.en),
      `llms-full.txt does not mention ${territory.title.en}`,
    );
    assert.ok(
      llmsFull.includes(absoluteUrl("/archive/")),
      "llms-full.txt does not point at the searchable archive",
    );
  }
});

test("the published files are in step with the catalogue", () => {
  // The generator refuses to leave a stale description behind.
  execFileSync(
    process.execPath,
    ["--no-warnings", join(root, "scripts", "generate-discovery-files.mjs"), "--check"],
    { cwd: root, stdio: "pipe" },
  );
});
