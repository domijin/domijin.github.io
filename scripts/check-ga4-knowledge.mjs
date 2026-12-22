#!/usr/bin/env node
// Headless Chrome verification for GA4 Package B events against green-app/out.
// Starts an ephemeral HTTP server on 127.0.0.1:4312, blocks GA4 and model CDN
// downloads via Puppeteer request interception, and asserts on window.dataLayer.
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, readFileSync, statSync } from "node:fs";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");
const outDir = join(repoRoot, "green-app", "out");
const require = createRequire(join(repoRoot, "green-app", "package.json"));
const puppeteer = require("puppeteer");

const PORT = 4312;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".pdf": "application/pdf",
};

function startStaticServer(rootDir, port) {
  const server = createServer((req, res) => {
    const reqPath = (req.url || "/").split("?")[0].split("#")[0];
    let decoded;
    try {
      decoded = decodeURIComponent(reqPath);
    } catch {
      res.writeHead(400);
      res.end("Bad request");
      return;
    }
    const rel = decoded.replace(/^\/+/, "");
    let filePath = resolve(rootDir, rel);
    if (!filePath.startsWith(rootDir)) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    if (existsSync(filePath) && statSync(filePath).isDirectory()) {
      filePath = join(filePath, "index.html");
    } else if (!existsSync(filePath) && existsSync(`${filePath}.html`)) {
      filePath = `${filePath}.html`;
    } else if (!existsSync(filePath) && existsSync(join(filePath, "index.html"))) {
      filePath = join(filePath, "index.html");
    }
    if (!existsSync(filePath) || !statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
    res.end(readFileSync(filePath));
  });
  return new Promise((resolvePromise, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => resolvePromise(server));
  });
}

function shouldBlockUrl(urlStr) {
  if (urlStr.startsWith(ORIGIN) || urlStr.startsWith("data:") || urlStr.startsWith("blob:")) {
    return false;
  }
  let host = "";
  let path = "";
  try {
    const u = new URL(urlStr);
    host = u.hostname.toLowerCase();
    path = u.pathname.toLowerCase();
  } catch {
    return true;
  }
  if (
    host.endsWith("googletagmanager.com") ||
    host.endsWith("google-analytics.com") ||
    host.endsWith("doubleclick.net")
  ) {
    return true;
  }
  if (
    host.endsWith("huggingface.co") ||
    host.endsWith("hf.co") ||
    host.endsWith("mlc.ai") ||
    host.includes("webllm") ||
    host === "raw.githubusercontent.com"
  ) {
    return true;
  }
  if (host === "cdn.jsdelivr.net") {
    // Allow KaTeX stylesheets/scripts if requested, block model/wasm/ML bundles.
    if (
      path.includes("transformers") ||
      path.includes("onnx") ||
      path.includes("web-llm") ||
      path.includes("mlc") ||
      path.endsWith(".wasm") ||
      path.endsWith(".onnx")
    ) {
      return true;
    }
  }
  return false;
}

async function setupInterception(page, blockedLog, leakedLog) {
  await page.setRequestInterception(true);
  page.on("request", (req) => {
    const url = req.url();
    if (shouldBlockUrl(url)) {
      blockedLog.push(url);
      void req.abort("blockedbyclient");
    } else {
      void req.continue();
    }
  });
  page.on("requestfinished", (req) => {
    if (shouldBlockUrl(req.url())) {
      leakedLog.push(`finished:${req.url()}`);
    }
  });
  page.on("response", (res) => {
    if (shouldBlockUrl(res.url())) {
      leakedLog.push(`response:${res.status()}:${res.url()}`);
    }
  });
}

async function getDataLayerEvents(page) {
  return page.evaluate(() => {
    const dl = Array.isArray(window.dataLayer) ? window.dataLayer : [];
    const out = [];
    for (const entry of dl) {
      if (entry && entry[0] === "event") {
        out.push({ name: entry[1], params: entry[2] || {} });
      }
    }
    return out;
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

if (!existsSync(outDir)) {
  console.error(`Missing static export at ${outDir}. Run next build first.`);
  process.exit(2);
}

const assertions = [];
function check(name, condition, detail = "") {
  assertions.push({ name, pass: Boolean(condition), detail });
  if (!condition) {
    console.error(`FAIL: ${name}${detail ? ` — ${detail}` : ""}`);
  } else {
    console.log(`PASS: ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

function validateSafeParams(events, label) {
  const bad = [];
  for (const ev of events) {
    for (const [k, v] of Object.entries(ev.params || {})) {
      if (typeof v === "string" && /[?@:\s]|\/\//.test(v)) {
        bad.push(`${ev.name}.${k}=${JSON.stringify(v)}`);
      }
    }
  }
  check(`${label}: no unsafe param characters (?, @, ://, whitespace)`, bad.length === 0, bad.join(", "));
}

const server = await startStaticServer(outDir, PORT);
let browser;

try {
  browser = await puppeteer.launch({
    headless: true,
    executablePath: existsSync(CHROME_PATH) ? CHROME_PATH : undefined,
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
  });

  const blockedRequests = [];
  const leakedRequests = [];
  const allEvents = [];

  // -------------------------------------------------------------------------
  // 1. Home page (/): ReaderPaths follow + In-app reader + Map
  // -------------------------------------------------------------------------
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    await setupInterception(page, blockedRequests, leakedRequests);

    await page.goto(`${ORIGIN}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForSelector('section#reader-paths [role="group"][aria-label="Reader paths"] button', {
      timeout: 15000,
    });

    // Click "Back an idea" reader path button
    const clickedPath = await page.evaluate(() => {
      const btn = [...document.querySelectorAll('section#reader-paths [role="group"] button')].find(
        (b) => b.textContent && b.textContent.includes("Back an idea")
      );
      if (!btn) return false;
      btn.click();
      return true;
    });
    check("home: click Back an idea reader path", clickedPath);

    await page.waitForSelector('section#reader-paths aside[aria-label="Suggested next piece"] a', {
      timeout: 5000,
    });
    await page.click('section#reader-paths aside[aria-label="Suggested next piece"] a');
    await page.waitForSelector("dialog[open] #essay-reader-title", { timeout: 5000 });

    let events = await getDataLayerEvents(page);
    const homeFollows = events.filter((e) => e.name === "reader_path_next");
    check(
      "home: reader_path_next on ReaderPaths explicit recommendation click uses path.<id>",
      homeFollows.length === 1 &&
        homeFollows[0].params.from_slug === "path.back-an-idea" &&
        homeFollows[0].params.to_slug === "starting-a-new-venture",
      JSON.stringify(homeFollows)
    );

    // Inside reader, click "Next Post ->" button (sequential navigation, must NOT emit reader_path_next)
    const beforeNextPostCount = homeFollows.length;
    const titleBeforeNext = await page.$eval("dialog[open] #essay-reader-title", (el) => el.textContent || "");
    const nextBtnClicked = await page.evaluate(() => {
      const btn = [...document.querySelectorAll("dialog[open] button")].find(
        (b) => b.textContent && b.textContent.includes("Next Post")
      );
      if (!btn) return false;
      btn.click();
      return true;
    });
    check("home: click Next Post inside reader", nextBtnClicked);
    await sleep(150);
    const titleAfterNext = await page.$eval("dialog[open] #essay-reader-title", (el) => el.textContent || "");
    events = await getDataLayerEvents(page);
    const afterNextPostFollows = events.filter((e) => e.name === "reader_path_next");
    check(
      "home: Next Post advances reader without emitting reader_path_next",
      titleAfterNext !== titleBeforeNext && afterNextPostFollows.length === beforeNextPostCount,
      `titleBefore=${JSON.stringify(titleBeforeNext)} titleAfter=${JSON.stringify(titleAfterNext)} events=${JSON.stringify(afterNextPostFollows)}`
    );

    // Inside reader, click the suggested next piece link -> always uses current essay's slug as from_slug.
    // The slug is read before the click, because the reader moves on to the
    // recommended essay as soon as it is followed. The essay sequence follows
    // the six territories, so it is read from the page rather than written
    // into this check.
    const readerUrl = await page.$eval(
      'dialog[open] a[href*="/articles/"]',
      (el) => el.getAttribute("href") || ""
    );
    const expectedFrom = readerUrl
      .split(/[?#]/)[0]
      .replace(/\/+$/, "")
      .split("/")
      .pop()
      .replace(/\.(html?|md)$/i, "");
    await page.click('dialog[open] aside[aria-label="Suggested next piece"] a');
    await sleep(150);
    events = await getDataLayerEvents(page);
    const readerRecFollows = events.filter((e) => e.name === "reader_path_next");
    const lastReaderRec = readerRecFollows[readerRecFollows.length - 1];
    check(
      "home: in-reader recommendation uses current essay slug as from_slug",
      readerRecFollows.length === beforeNextPostCount + 1 &&
        lastReaderRec?.params?.from_slug === expectedFrom &&
        typeof lastReaderRec?.params?.to_slug === "string" &&
        lastReaderRec.params.to_slug !== expectedFrom,
      `from=${expectedFrom} events=${JSON.stringify(readerRecFollows)}`
    );

    // Close reader
    await page.evaluate(() => {
      const closeBtn = [...document.querySelectorAll("dialog[open] button")].find(
        (b) => b.textContent && b.textContent.includes("Close")
      );
      closeBtn?.click();
    });
    await sleep(100);

    // Test modified click (metaKey) on ReaderPaths recommendation link (mode is still explicit -> path.back-an-idea)
    const beforeCount = (await getDataLayerEvents(page)).filter((e) => e.name === "reader_path_next").length;
    await page.evaluate(() => {
      const a = document.querySelector('section#reader-paths aside[aria-label="Suggested next piece"] a');
      if (a) {
        a.addEventListener("click", (ev) => ev.preventDefault(), { once: true });
        a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: true }));
      }
    });
    await sleep(100);
    const modFollows = (await getDataLayerEvents(page)).filter((e) => e.name === "reader_path_next");
    check(
      "home: reader_path_next counts modified click once with path.<id>",
      modFollows.length === beforeCount + 1 &&
        modFollows[modFollows.length - 1]?.params?.from_slug === "path.back-an-idea",
      `${beforeCount} -> ${modFollows.length}, last=${JSON.stringify(modFollows[modFollows.length - 1])}`
    );

    // Interactive Idea Constellation (#constellation)
    await page.evaluate(() => {
      document.querySelector("#constellation")?.scrollIntoView({ behavior: "instant" });
    });
    await page.waitForSelector("#constellation canvas", { timeout: 15000 });
    await sleep(1000);

    // Click "Human Potential" pillar filter pill so featured writing Html overlays appear if WebGL projected them
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll("#constellation button")].find(
        (b) => b.textContent && b.textContent.trim() === "Human Potential"
      );
      btn?.click();
    });
    await sleep(800);

    // Try clicking a featured writing <Html> button inside ConstellationCanvas (excluding already-selected Open Learning)
    const clickedMapHtmlNode = await page.evaluate(() => {
      const container = document.querySelector("#constellation canvas")?.parentElement?.parentElement;
      if (!container) return null;
      const htmlBtns = [...container.querySelectorAll("button")].filter((b) => {
        const t = b.textContent || "";
        return t.includes("Reclaiming Play") || t.includes("Beyond the Fluency Illusion");
      });
      if (htmlBtns.length === 0) return null;
      htmlBtns[0].click();
      return htmlBtns[0].textContent?.trim() || "clicked";
    });

    if (clickedMapHtmlNode) {
      await sleep(150);
      events = await getDataLayerEvents(page);
      const selectEv = events.find(
        (e) =>
          e.name === "knowledge_map_interact" &&
          e.params.action === "select_node" &&
          e.params.node_type === "writing" &&
          Boolean(e.params.node_slug)
      );
      check(
        "home: knowledge_map_interact select_node from ConstellationCanvas overlay",
        Boolean(selectEv),
        JSON.stringify(events.filter((e) => e.name === "knowledge_map_interact"))
      );
    } else {
      console.log("INFO: ConstellationCanvas <Html> writing overlay buttons did not render/project in headless SwiftShader; testing inspector open_essay path.");
    }

    // Click "Read essay ->" in the Constellation inspector sidebar
    const readFromMapClicked = await page.evaluate(() => {
      const btn = [...document.querySelectorAll("#constellation button")].find(
        (b) => b.textContent && b.textContent.includes("Read essay")
      );
      if (!btn) return false;
      btn.click();
      return true;
    });
    check("home: click Read essay in constellation inspector", readFromMapClicked);
    await sleep(150);

    events = await getDataLayerEvents(page);
    const openMapEv = events.find(
      (e) =>
        e.name === "knowledge_map_interact" &&
        e.params.action === "open_essay" &&
        e.params.node_type === "writing" &&
        Boolean(e.params.node_slug)
    );
    check(
      "home: knowledge_map_interact open_essay from map inspector",
      Boolean(openMapEv),
      JSON.stringify(events.filter((e) => e.name === "knowledge_map_interact"))
    );

    allEvents.push(...events);
    validateSafeParams(events, "home");
    await page.close();
  }

  // -------------------------------------------------------------------------
  // 2. Home page (/): article_read scroll (>=75%) + visible-time (>=45s)
  // -------------------------------------------------------------------------
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    await setupInterception(page, blockedRequests, leakedRequests);

    // Install controllable clock + visibilityState before page scripts run
    await page.evaluateOnNewDocument(() => {
      let nowMs = 1_700_000_000_000;
      let nextTimerId = 1;
      const timers = new Map();
      const origDateNow = Date.now.bind(Date);
      const origSetTimeout = window.setTimeout.bind(window);
      const origClearTimeout = window.clearTimeout.bind(window);

      Date.now = () => nowMs;
      window.setTimeout = (fn, delay = 0, ...args) => {
        // Intercept reader timers (>= 1000ms); pass short UI/React timers through
        if (typeof delay === "number" && delay >= 1000) {
          const id = 900_000 + nextTimerId++;
          timers.set(id, { fn, at: nowMs + delay, args });
          return id;
        }
        return origSetTimeout(fn, delay, ...args);
      };
      window.clearTimeout = (id) => {
        if (timers.has(id)) {
          timers.delete(id);
          return;
        }
        origClearTimeout(id);
      };

      let visState = "visible";
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => visState,
      });

      window.__ga4TestClock = {
        advance(ms) {
          nowMs += ms;
          // Fire any due timers in chronological order
          let firedAny = true;
          while (firedAny) {
            firedAny = false;
            const due = [...timers.entries()]
              .filter(([, t]) => t.at <= nowMs)
              .sort((a, b) => a[1].at - b[1].at);
            if (due.length > 0) {
              const [id, t] = due[0];
              timers.delete(id);
              t.fn(...t.args);
              firedAny = true;
            }
          }
        },
        setVisibility(state) {
          visState = state;
          document.dispatchEvent(new Event("visibilitychange"));
        },
        realNow: origDateNow,
      };
    });

    await page.goto(`${ORIGIN}/`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForSelector("section#making-decisions article", { timeout: 15000 });

    // Open an essay via ReaderPaths ("Back an idea" -> "Starting a New Venture")
    await page.waitForSelector('section#reader-paths [role="group"] button', { timeout: 10000 });
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll('section#reader-paths [role="group"] button')].find(
        (b) => b.textContent && b.textContent.includes("Back an idea")
      );
      btn?.click();
    });
    await page.waitForSelector('section#reader-paths aside[aria-label="Suggested next piece"] a', { timeout: 5000 });
    await page.click('section#reader-paths aside[aria-label="Suggested next piece"] a');
    await page.waitForSelector("dialog[open] article", { timeout: 5000 });
    await sleep(100);

    // 20s visible, not scrolled -> should NOT fire
    await page.evaluate(() => window.__ga4TestClock.advance(20_000));
    let readEvents = (await getDataLayerEvents(page)).filter((e) => e.name === "article_read");
    check("article_read: does not fire at 20s visible without scroll", readEvents.length === 0);

    // Tab hidden for 60s -> should pause and NOT count toward visible time
    await page.evaluate(() => {
      window.__ga4TestClock.setVisibility("hidden");
      window.__ga4TestClock.advance(60_000);
    });
    readEvents = (await getDataLayerEvents(page)).filter((e) => e.name === "article_read");
    check("article_read: pauses while tab is hidden", readEvents.length === 0);

    // Tab visible for 25s more (total visible = 45s), still at top (not >=75% scrolled) -> should NOT fire
    await page.evaluate(() => {
      window.__ga4TestClock.setVisibility("visible");
      window.__ga4TestClock.advance(25_000);
    });
    readEvents = (await getDataLayerEvents(page)).filter((e) => e.name === "article_read");
    check("article_read: waits for >=75% scroll even after 45s visible", readEvents.length === 0);

    // Scroll reader scroll container to >=75% (bottom) -> should fire immediately!
    await page.evaluate(() => {
      const scroller = document.querySelector("dialog[open] > div");
      if (scroller) {
        scroller.scrollTop = scroller.scrollHeight;
        scroller.dispatchEvent(new Event("scroll"));
      }
    });
    await sleep(100);

    readEvents = (await getDataLayerEvents(page)).filter((e) => e.name === "article_read");
    const ar = readEvents[0];
    check(
      "article_read: fires once when >=75% scrolled and >=45s visible",
      readEvents.length === 1 &&
        ar.params.article_slug === "starting-a-new-venture" &&
        ar.params.collection === "substack" &&
        ar.params.lang === "en" &&
        ar.params.engaged_bucket === "45-120",
      JSON.stringify(readEvents)
    );

    // Re-open same essay in same page view -> trackOnce should prevent a second article_read
    await page.evaluate(() => {
      const closeBtn = [...document.querySelectorAll("dialog[open] button")].find(
        (b) => b.textContent && b.textContent.includes("Close")
      );
      closeBtn?.click();
    });
    await sleep(100);
    await page.click('section#reader-paths a[href="/articles/substack/starting-a-new-venture.html"]');
    await page.waitForSelector("dialog[open] article", { timeout: 5000 });
    await page.evaluate(() => {
      const scroller = document.querySelector("dialog[open] > div");
      if (scroller) {
        scroller.scrollTop = scroller.scrollHeight;
        scroller.dispatchEvent(new Event("scroll"));
      }
      window.__ga4TestClock.advance(50_000);
    });
    await sleep(100);
    readEvents = (await getDataLayerEvents(page)).filter((e) => e.name === "article_read");
    check("article_read: trackOnce prevents duplicate fire per essay+lang per page view", readEvents.length === 1, JSON.stringify(readEvents));

    const evs = await getDataLayerEvents(page);
    allEvents.push(...evs);
    validateSafeParams(evs, "article_read");
    await page.close();
  }

  // -------------------------------------------------------------------------
  // 3. Knowledge page (/knowledge/): embedding & generated failure paths
  // -------------------------------------------------------------------------
  {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 900 });
    await setupInterception(page, blockedRequests, leakedRequests);

    await page.goto(`${ORIGIN}/knowledge/`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForSelector('button[type="submit"]', { timeout: 15000 });

    // Trigger embedding download ("Ask"), which fails because model/CDN downloads are blocked
    await page.click('button[type="submit"]');
    await page.waitForFunction(
      () => {
        const statuses = [...document.querySelectorAll('[role="status"]')];
        return statuses.some((el) => (el.textContent || "").includes("could not load"));
      },
      { timeout: 15000 }
    );

    let events = await getDataLayerEvents(page);
    const hasEmbedStarted = events.some(
      (e) => e.name === "knowledge_model_mode" && e.params.mode === "embedding" && e.params.outcome === "started"
    );
    const hasEmbedFailed = events.some(
      (e) => e.name === "knowledge_model_mode" && e.params.mode === "embedding" && e.params.outcome === "failed"
    );
    const hasLexicalFallback = events.some(
      (e) => e.name === "knowledge_model_mode" && e.params.mode === "lexical" && e.params.outcome === "ready"
    );
    check("knowledge: embedding started emitted", hasEmbedStarted);
    check("knowledge: embedding failed emitted on blocked download", hasEmbedFailed);
    check("knowledge: lexical ready emitted on embedding failure fallback", hasLexicalFallback);

    // Click Ask a second time -> trackOnce prevents duplicate embedding started/failed
    const embedStartedBefore = events.filter(
      (e) => e.name === "knowledge_model_mode" && e.params.mode === "embedding" && e.params.outcome === "started"
    ).length;
    await page.click('button[type="submit"]');
    await sleep(400);
    events = await getDataLayerEvents(page);
    const embedStartedAfter = events.filter(
      (e) => e.name === "knowledge_model_mode" && e.params.mode === "embedding" && e.params.outcome === "started"
    ).length;
    check("knowledge: trackOnce prevents duplicate embedding started", embedStartedAfter === embedStartedBefore);

    // Open "Extend the graph with a local LLM" and click "Propose concepts for this prompt"
    await page.evaluate(() => {
      const summary = [...document.querySelectorAll("details summary")].find(
        (s) => s.textContent && s.textContent.includes("local LLM")
      );
      summary?.click();
    });
    await sleep(100);
    await page.evaluate(() => {
      const btn = [...document.querySelectorAll("button")].find(
        (b) => b.textContent && b.textContent.includes("Propose concepts")
      );
      btn?.click();
    });
    await page.waitForFunction(
      () => {
        const dl = Array.isArray(window.dataLayer) ? window.dataLayer : [];
        return dl.some(
          (entry) =>
            entry &&
            entry[0] === "event" &&
            entry[1] === "knowledge_model_mode" &&
            entry[2]?.mode === "generated" &&
            entry[2]?.outcome === "failed"
        );
      },
      { timeout: 15000 }
    );

    events = await getDataLayerEvents(page);
    const hasGenStarted = events.some(
      (e) => e.name === "knowledge_model_mode" && e.params.mode === "generated" && e.params.outcome === "started"
    );
    const hasGenFailed = events.some(
      (e) => e.name === "knowledge_model_mode" && e.params.mode === "generated" && e.params.outcome === "failed"
    );
    check("knowledge: generated started emitted", hasGenStarted);
    check("knowledge: generated failed emitted on missing WebGPU / blocked download", hasGenFailed);

    allEvents.push(...events);
    validateSafeParams(events, "knowledge");
    await page.close();
  }

  check(
    "interception: blocked analytics/model hosts and zero blocked-host requests completed",
    blockedRequests.some((u) => u.includes("googletagmanager.com")) &&
      leakedRequests.length === 0,
    `blocked ${blockedRequests.length} external requests, leaked=${leakedRequests.length}`
  );

  const passed = assertions.filter((a) => a.pass).length;
  const failed = assertions.filter((a) => !a.pass).length;
  console.log(`\nSummary: ${passed} passed, ${failed} failed (total ${assertions.length}).`);
  console.log(`Captured ${allEvents.length} dataLayer event entries.`);

  if (failed > 0) process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.close();
}
