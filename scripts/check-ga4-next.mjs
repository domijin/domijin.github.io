#!/usr/bin/env node
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");
const outDir = join(repoRoot, "green-app/out");
const require = createRequire(join(repoRoot, "green-app/package.json"));
const puppeteer = require("puppeteer");

const PORT = 4311;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
};

const BLOCKED_GA_HOSTS = [
  "googletagmanager.com",
  "google-analytics.com",
  "doubleclick.net",
];

function isBlockedGaHost(hostname) {
  const host = hostname.toLowerCase();
  return BLOCKED_GA_HOSTS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function resolveStaticFile(urlPathname) {
  const cleanPath = decodeURIComponent(urlPathname.split("?")[0]);
  const relPath = cleanPath.replace(/^\/+/, "");
  const candidates = [];

  if (!relPath) {
    candidates.push(join(outDir, "index.html"));
  } else {
    const direct = resolve(outDir, relPath);
    if (direct.startsWith(outDir)) {
      candidates.push(direct);
      candidates.push(join(direct, "index.html"));
      candidates.push(`${direct}.html`);
    }
  }

  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function startStaticServer() {
  return new Promise((resolveServer, rejectServer) => {
    const server = createServer((req, res) => {
      const filePath = resolveStaticFile(req.url || "/");
      if (!filePath) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not found");
        return;
      }
      const ext = extname(filePath).toLowerCase();
      res.writeHead(200, {
        "Content-Type": MIME_TYPES[ext] || "application/octet-stream",
      });
      res.end(readFileSync(filePath));
    });
    server.on("error", rejectServer);
    server.listen(PORT, "127.0.0.1", () => resolveServer(server));
  });
}

async function createIsolatedPage(browser) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 860 });
  await page.setRequestInterception(true);
  page.on("request", (req) => {
    try {
      const parsed = new URL(req.url());
      if (isBlockedGaHost(parsed.hostname)) {
        req.abort();
        return;
      }
    } catch {
      // Ignore unparseable URLs (e.g., data:/blob:) and continue.
    }
    req.continue();
  });
  return page;
}

async function getTrackedEvents(page) {
  return page.evaluate(() => {
    const dl = Array.isArray(window.dataLayer) ? window.dataLayer : [];
    const out = [];
    for (const entry of dl) {
      if (entry && entry[0] === "event") {
        out.push({
          name: entry[1],
          params: entry[2] && typeof entry[2] === "object" ? { ...entry[2] } : {},
        });
      }
    }
    return out;
  });
}

function assertNoSensitiveParamValues(events, label) {
  for (const ev of events) {
    for (const [key, value] of Object.entries(ev.params)) {
      const str = String(value);
      assert.ok(
        !str.includes("?") && !str.includes("@") && !str.includes("://"),
        `${label}: event ${ev.name}.${key} has forbidden substring in "${str}"`
      );
    }
  }
}

if (!existsSync(outDir)) {
  console.error(`Missing static export directory: ${outDir}. Build green-app first.`);
  process.exit(2);
}

let server;
let browser;
let passed = 0;

function pass(name) {
  passed++;
  console.log(`PASS: ${name}`);
}

try {
  server = await startStaticServer();
  browser = await puppeteer.launch({
    headless: true,
    executablePath: existsSync(CHROME_PATH) ? CHROME_PATH : undefined,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });

  // 1. Home page link tracking
  {
    const page = await createIsolatedPage(browser);
    await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForSelector('#inquiries a[href="mailto:contact@domij.info"]', { timeout: 15000 });
    await page.waitForSelector('a[href="https://github.com/domijin"]', { timeout: 15000 });
    await page.waitForSelector('a[href="/llms.txt"]', { timeout: 15000 });
    // Wait briefly for client hydration & AnalyticsLinkTracker useEffect mount.
    await new Promise((r) => setTimeout(r, 400));

    // Prevent navigation/popups in bubble phase AFTER AnalyticsLinkTracker's capture listener runs.
    await page.evaluate(() => {
      document.addEventListener(
        "click",
        (e) => {
          if (e.target instanceof Element && e.target.closest("a[href]")) {
            e.preventDefault();
          }
        },
        false
      );
    });

    await page.click('#inquiries a[href="mailto:contact@domij.info"]');
    await page.click('a[href="https://github.com/domijin"]');
    await page.click('a[href="/llms.txt"]');
    await new Promise((r) => setTimeout(r, 150));

    let events = await getTrackedEvents(page);
    assertNoSensitiveParamValues(events, "/");

    assert.equal(events.length, 3, `Expected 3 events on /, got ${events.length}`);

    const contactEvents = events.filter((e) => e.name === "contact_click");
    assert.equal(contactEvents.length, 1, `Expected 1 contact_click event on /, got ${contactEvents.length}`);
    assert.equal(contactEvents[0].params.placement, "inquiries");
    assert.equal(Object.keys(contactEvents[0].params).length, 1);
    pass("home: mailto click emits exact 1 contact_click without address");

    const profileEvents = events.filter((e) => e.name === "profile_click");
    assert.equal(profileEvents.length, 1, `Expected 1 profile_click event on /, got ${profileEvents.length}`);
    assert.equal(profileEvents[0].params.destination, "github");
    assert.equal(profileEvents[0].params.placement, "inquiries");
    pass("home: GitHub profile click emits exact 1 profile_click");

    const machineFileEvents = events.filter((e) => e.name === "machine_file_link_click");
    assert.equal(machineFileEvents.length, 1, `Expected 1 machine_file_link_click event on /, got ${machineFileEvents.length}`);
    assert.equal(machineFileEvents[0].params.file, "llms.txt");
    pass("home: /llms.txt click emits exact 1 machine_file_link_click");

    // Negative cases: non-author GitHub, right-click mailto, /in/domijinx
    await page.evaluate(() => {
      const ghOther = document.createElement("a");
      ghOther.id = "ga-test-other-gh";
      ghOther.href = "https://github.com/otheruser/some-repo";
      ghOther.textContent = "Other GitHub";
      document.body.appendChild(ghOther);
      ghOther.click();

      const mailto = document.querySelector('#inquiries a[href="mailto:contact@domij.info"]');
      mailto?.dispatchEvent(new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 2 }));

      const liOther = document.createElement("a");
      liOther.id = "ga-test-other-li";
      liOther.href = "https://www.linkedin.com/in/domijinx";
      liOther.textContent = "Other LinkedIn";
      document.body.appendChild(liOther);
      liOther.click();
    });
    await new Promise((r) => setTimeout(r, 150));

    events = await getTrackedEvents(page);
    assert.equal(
      events.length,
      3,
      `Expected no new events from negative link clicks, got ${events.length}`
    );
    pass("home: non-author GitHub, right-click mailto, and /in/domijinx emit 0 events");

    // In-app reader originalUrl link -> exactly 1 attribution_click and 0 profile_click
    await page.click('section#reader-paths ol a[href="/articles/substack/starting-a-new-venture.html"]');
    await page.waitForSelector('dialog[open] footer a[data-ga-attribution]', { timeout: 5000 });
    await page.click('dialog[open] footer a[data-ga-attribution]');
    await new Promise((r) => setTimeout(r, 150));

    const afterReader = (await getTrackedEvents(page)).slice(3);
    const opens = afterReader.filter((e) => e.name === "essay_open");
    assert.deepEqual(opens.map((e) => e.params), [
      { article_slug: "starting-a-new-venture", collection: "substack", lang: "en" },
    ]);
    pass("home: opening an essay in the reader emits exact 1 essay_open");
    const afterReaderAttr = afterReader.filter((e) => e.name !== "essay_open");
    assertNoSensitiveParamValues(afterReaderAttr, "/ (reader attribution)");
    const attrEvents = afterReaderAttr.filter((e) => e.name === "attribution_click");
    const readerProfileEvents = afterReaderAttr.filter((e) => e.name === "profile_click");
    assert.equal(attrEvents.length, 1, `Expected 1 attribution_click in reader, got ${attrEvents.length}`);
    assert.equal(attrEvents[0].params.article_slug, "starting-a-new-venture");
    assert.equal(attrEvents[0].params.link_domain, "domijin.substack.com");
    assert.equal(readerProfileEvents.length, 0, `Expected 0 profile_click in reader, got ${readerProfileEvents.length}`);
    assert.equal(afterReaderAttr.length, 1, `Expected 1 total new event from reader originalUrl click, got ${afterReaderAttr.length}`);
    pass("home: in-app reader originalUrl emits exact 1 attribution_click and 0 profile_click");

    await page.close();
  }

  // 1b. Opening letter and work map
  {
    const page = await createIsolatedPage(browser);
    await page.goto(`${BASE_URL}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForSelector(".guide button", { timeout: 15000 });
    await new Promise((r) => setTimeout(r, 600));
    assert.equal((await getTrackedEvents(page)).length, 0, "Expected no events before any interaction");
    await page.evaluate(() => {
      document.querySelector(".guide button").click();
    });
    await new Promise((r) => setTimeout(r, 200));
    await page.evaluate(() => document.querySelector(".guide button").click());
    await page.evaluate(() => document.querySelector("#full-letter").scrollIntoView({ behavior: "instant" }));
    await new Promise((r) => setTimeout(r, 1500));
    assert.equal(
      (await getTrackedEvents(page)).filter((e) => e.params.control === "full_letter").length, 0,
      "full_letter must not fire on a brief pass"
    );
    await new Promise((r) => setTimeout(r, 9500));
    await page.evaluate(() => {
      document.addEventListener("click", (e) => { if (e.target.closest?.("a[href]")) e.preventDefault(); });
      document.querySelector(".paths button").click();
    });
    await new Promise((r) => setTimeout(r, 200));
    await page.evaluate(() => {
      document.querySelector(".paths button").click(); // deselecting is not a selection
      document.querySelector(".workRows a").click();
    });
    const events = await getTrackedEvents(page);
    assertNoSensitiveParamValues(events, "/ (opening)");
    const letter = events.filter((e) => e.name === "letter_interact").map((e) => e.params);
    assert.deepEqual(letter, [{ control: "listen", lang: "en" }, { control: "full_letter" }]);
    pass("home: Listen and ten seconds on the full letter are each recorded once");
    const map = events.filter((e) => e.name === "work_map_interact").map((e) => e.params);
    assert.equal(map.length, 2, `Expected 2 work_map_interact events, got ${JSON.stringify(map)}`);
    assert.deepEqual(map[0], { action: "select_territory", node_type: "territory", node_slug: "the-universe" });
    assert.equal(map[1].action, "open_work");
    assert.ok(map[1].node_slug && map[1].node_type);
    pass("home: choosing a territory and opening a work are each recorded once");
    await page.close();
  }

  // 2. Wormholes page controls (deduplicated per control via trackOnce)
  {
    const page = await createIsolatedPage(browser);
    await page.goto(`${BASE_URL}/wormholes/`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForSelector('.wh-toolbar button', { timeout: 15000 });
    await page.waitForSelector('.wh-observer-tabs [role="tab"]', { timeout: 15000 });
    await new Promise((r) => setTimeout(r, 400));

    // Click connect/disconnect twice
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll(".wh-toolbar button")];
      buttons.find((b) => b.textContent?.includes("Disconnected geometry"))?.click();
      buttons.find((b) => b.textContent?.includes("Connected geometry"))?.click();
    });

    // Click rotate twice
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll(".wh-view-controls button")].find((b) =>
        b.textContent?.includes("Rotate automatically")
      );
      btn?.click();
      btn?.click();
    });

    // Click reset twice
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll(".wh-view-controls button")].find((b) =>
        b.textContent?.trim() === "Reset view"
      );
      btn?.click();
      btn?.click();
    });

    // Click regime tabs twice
    await page.evaluate(() => {
      const tabs = [...document.querySelectorAll('.wh-observer-tabs [role="tab"]')];
      tabs[1]?.click();
      tabs[2]?.click();
    });

    // Enable fixed alpha sector, then click two sector buttons
    await page.evaluate(() => {
      const fixedBtn = [...document.querySelectorAll(".wh-toolbar button")].find((b) =>
        b.textContent?.includes("Fixed α sector")
      );
      fixedBtn?.click();
    });
    await new Promise((r) => setTimeout(r, 100));
    await page.evaluate(() => {
      const sectorButtons = [...document.querySelectorAll(".wh-sector-picker button")];
      sectorButtons[0]?.click();
      sectorButtons[2]?.click();
    });

    await new Promise((r) => setTimeout(r, 150));
    const events = await getTrackedEvents(page);
    assertNoSensitiveParamValues(events, "/wormholes/");

    const wormholeEvents = events.filter((e) => e.name === "wormhole_figure_interact");
    for (const control of ["connect", "rotate", "reset", "regime", "sector"]) {
      const matches = wormholeEvents.filter((e) => e.params.control === control);
      assert.equal(
        matches.length,
        1,
        `Expected exactly 1 wormhole_figure_interact event for control=${control}, got ${matches.length}`
      );
      assert.ok(matches[0].params.regime, `Expected regime param for control=${control}`);
    }
    const regimeEvent = wormholeEvents.find((e) => e.params.control === "regime");
    assert.equal(regimeEvent?.params.regime, "euclidean");
    pass("wormholes: all 5 controls emit exactly one wormhole_figure_interact event each");

    await page.close();
  }

  // 3. Cluster page controls
  {
    const page = await createIsolatedPage(browser);
    await page.goto(`${BASE_URL}/cluster/`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForFunction(
      () => [...document.querySelectorAll("button")].some((b) => /Pause|Play/.test(b.textContent || "")),
      { timeout: 20000 }
    );
    await new Promise((r) => setTimeout(r, 400));

    // Pause, then Play, then Pause again (expect 1 pause and 1 play)
    for (let i = 0; i < 3; i++) {
      await page.evaluate(() => {
        const btn = [...document.querySelectorAll("button")].find((b) =>
          /^(Pause|Play)/.test(b.textContent?.trim() || "")
        );
        btn?.click();
      });
      await new Promise((r) => setTimeout(r, 60));
    }

    // Speed 0.25x twice and 4x twice
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll("button")];
      const s025 = buttons.find((b) => b.textContent?.trim() === "0.25×");
      const s4 = buttons.find((b) => b.textContent?.trim() === "4×");
      s025?.click();
      s025?.click();
      s4?.click();
      s4?.click();
    });

    await new Promise((r) => setTimeout(r, 150));
    const events = await getTrackedEvents(page);
    assertNoSensitiveParamValues(events, "/cluster/");

    const clusterEvents = events.filter((e) => e.name === "cluster_figure_interact");
    const pauses = clusterEvents.filter((e) => e.params.control === "pause");
    const plays = clusterEvents.filter((e) => e.params.control === "play");
    const speed025 = clusterEvents.filter(
      (e) => e.params.control === "speed" && e.params.speed === 0.25
    );
    const speed4 = clusterEvents.filter(
      (e) => e.params.control === "speed" && e.params.speed === 4
    );

    assert.equal(pauses.length, 1, `Expected 1 pause event, got ${pauses.length}`);
    assert.equal(plays.length, 1, `Expected 1 play event, got ${plays.length}`);
    assert.equal(speed025.length, 1, `Expected 1 speed=0.25 event, got ${speed025.length}`);
    assert.equal(speed4.length, 1, `Expected 1 speed=4 event, got ${speed4.length}`);
    assert.equal(clusterEvents.length, 4, `Expected 4 total cluster events, got ${clusterEvents.length}`);
    pass("cluster: play, pause, and speed buttons emit expected deduplicated events");

    await page.close();
  }

  console.log(`\nAll ${passed} headless GA4 assertions passed.`);
} finally {
  if (browser) {
    await browser.close().catch(() => {});
  }
  if (server) {
    await new Promise((resolveClose) => server.close(resolveClose));
  }
}
