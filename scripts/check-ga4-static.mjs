#!/usr/bin/env node
// Headless Chrome verification for /analytics.js on static article pages.
// Starts a local HTTP server for the repo root on port 4313, blocks real GA/GTM/
// DoubleClick network requests, and asserts on window.dataLayer events.
import { createRequire } from "node:module";
import http from "node:http";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const require = createRequire(join(root, "green-app/package.json"));
const puppeteer = require("puppeteer");

const PORT = 4313;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const CHROME_PATH = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const MIME = {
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
};

function startServer() {
  const server = http.createServer((req, res) => {
    try {
      const reqUrl = new URL(req.url || "/", BASE_URL);
      let rel = decodeURIComponent(reqUrl.pathname);
      if (rel.endsWith("/")) rel += "index.html";
      const filePath = resolve(root, "." + rel);
      if (!filePath.startsWith(root) || !existsSync(filePath) || !statSync(filePath).isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not Found");
        return;
      }
      const ext = extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      res.end(readFileSync(filePath));
    } catch (err) {
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end(String(err));
    }
  });
  return new Promise((resolveStart, rejectStart) => {
    server.once("error", rejectStart);
    server.listen(PORT, "127.0.0.1", () => resolveStart(server));
  });
}

let passed = 0;
let failed = 0;
const failures = [];

function assert(cond, label, detail) {
  if (cond) {
    passed += 1;
    console.log(`  PASS: ${label}`);
  } else {
    failed += 1;
    const msg = detail ? `${label} (${detail})` : label;
    failures.push(msg);
    console.error(`  FAIL: ${msg}`);
  }
}

function assertCleanParams(events, contextLabel) {
  for (const ev of events) {
    for (const [k, v] of Object.entries(ev.params || {})) {
      if (typeof v === "string") {
        const bad = v.includes("?") || v.includes("@") || v.includes("://") || v.includes(" ");
        assert(!bad, `${contextLabel}: param ${ev.name}.${k} free of ?, @, ://, space`, `got ${JSON.stringify(v)}`);
      }
    }
  }
}

async function openArticlePage(browser, pathWithQuery) {
  const page = await browser.newPage();
  const pageErrors = [];
  const blockedUrls = [];

  page.on("pageerror", (err) => pageErrors.push(String(err.message || err)));
  await page.setViewport({ width: 1280, height: 800 });
  await page.setRequestInterception(true);
  page.on("request", (req) => {
    const u = req.url();
    try {
      const host = new URL(u).hostname.toLowerCase();
      if (
        /(^|\.)(googletagmanager\.com|google-analytics\.com|doubleclick\.net)$/.test(host)
      ) {
        blockedUrls.push(u);
        req.abort();
        return;
      }
    } catch {}
    req.continue();
  });

  // Inject virtual clock and mock visibilityState ONLY for the test harness.
  await page.evaluateOnNewDocument(() => {
    let now = 1700000000000;
    let nextId = 1;
    const timers = new Map();
    const realSetTimeout = window.setTimeout.bind(window);
    const realClearTimeout = window.clearTimeout.bind(window);

    Date.now = () => now;

    window.setTimeout = (fn, delay = 0, ...args) => {
      const id = nextId++;
      const ms = Math.max(0, Number(delay) || 0);
      timers.set(id, { id, fn, args, runAt: now + ms, interval: null });
      return id;
    };
    window.clearTimeout = (id) => {
      timers.delete(id);
    };
    window.setInterval = (fn, delay = 0, ...args) => {
      const id = nextId++;
      const ms = Math.max(1, Number(delay) || 1);
      timers.set(id, { id, fn, args, runAt: now + ms, interval: ms });
      return id;
    };
    window.clearInterval = (id) => {
      timers.delete(id);
    };

    let mockVisibility = "visible";
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get() {
        return mockVisibility;
      },
    });
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get() {
        return mockVisibility !== "visible";
      },
    });

    window.__testHarness = {
      setVisibility(state) {
        mockVisibility = state;
        document.dispatchEvent(new Event("visibilitychange"));
      },
      advance(ms) {
        const target = now + ms;
        while (true) {
          let earliest = null;
          for (const t of timers.values()) {
            if (t.runAt <= target && (!earliest || t.runAt < earliest.runAt)) {
              earliest = t;
            }
          }
          if (!earliest) break;
          now = earliest.runAt;
          if (earliest.interval !== null) {
            earliest.runAt = now + earliest.interval;
          } else {
            timers.delete(earliest.id);
          }
          try {
            if (typeof earliest.fn === "function") {
              earliest.fn(...earliest.args);
            }
          } catch {}
        }
        now = target;
      },
      realTick() {
        return new Promise((r) => realSetTimeout(r, 40));
      },
      clearReal(id) {
        realClearTimeout(id);
      },
    };
  });

  await page.goto(`${BASE_URL}${pathWithQuery}`, { waitUntil: "domcontentloaded", timeout: 20000 });
  // Prevent any real navigation or new-tab opening when clicking test anchors.
  await page.evaluate(() => {
    const prevent = (e) => {
      const a = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (a) e.preventDefault();
    };
    document.addEventListener("click", prevent, false);
    document.addEventListener("auxclick", prevent, false);
  });

  async function readEvents() {
    return page.evaluate(() => {
      const dl = window.dataLayer || [];
      const out = [];
      for (const entry of dl) {
        if (entry && entry[0] === "event") {
          out.push({ name: entry[1], params: entry[2] || {} });
        }
      }
      return out;
    });
  }

  return { page, pageErrors, blockedUrls, readEvents };
}

async function testExcludedPages(browser) {
  const prefixes = readFileSync(join(root, "scripts/data/analytics-excluded.txt"), "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
  for (const prefix of prefixes) {
    const dir = join(root, prefix);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).filter((n) => n.endsWith(".html")).sort()) {
      const path = "/" + prefix + name;
      console.log(`\nTesting excluded page (${path})`);
      const { page, blockedUrls, readEvents } = await openArticlePage(browser, path);
      const html = await page.content();
      assert(blockedUrls.length === 0, `${path}: no Google tag requests attempted`, `blocked=${JSON.stringify(blockedUrls)}`);
      assert(!html.includes("/analytics.js"), `${path}: no analytics.js script tag`);
      assert(!html.includes("G-MWRTXBB8DD"), `${path}: no GA4 measurement ID`);
      assert((await readEvents()).length === 0, `${path}: no dataLayer events`);
      await page.close();
    }
  }
}

// Standalone pages: tagged for page views and link clicks, never article_read
// (project cards are <article> elements inside <main>).
async function testStandalonePages(browser) {
  const paths = readFileSync(join(root, "scripts/data/analytics-standalone.txt"), "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"));
  assert(paths.length > 0, "standalone: page list is not empty");
  for (const rel of paths) {
    const path = "/" + rel;
    console.log(`\nTesting standalone page (${path})`);
    const { page, pageErrors, blockedUrls, readEvents } = await openArticlePage(browser, path);
    assert(
      blockedUrls.filter((u) => u.includes("googletagmanager.com/gtag/js?id=G-MWRTXBB8DD")).length === 1,
      `${path}: requests the Google tag exactly once`,
      `blocked=${JSON.stringify(blockedUrls)}`
    );
    const configs = await page.evaluate(
      () => (window.dataLayer || []).filter((e) => e && e[0] === "config" && e[1] === "G-MWRTXBB8DD").length
    );
    assert(configs === 1, `${path}: one GA4 config call, so one page view`, `got ${configs}`);
    await page.evaluate(() => {
      const a = document.createElement("a");
      a.href = "mailto:domi.secret@example.com";
      document.querySelector("main").appendChild(a);
      a.click();
      window.scrollTo(0, document.body.scrollHeight);
    });
    await page.evaluate(() => window.__testHarness.realTick());
    await page.evaluate(() => window.__testHarness.advance(60000));
    const events = await readEvents();
    assert(
      events.filter((e) => e.name === "contact_click").length === 1,
      `${path}: link tracking is active`,
      JSON.stringify(events)
    );
    assert(!events.some((e) => e.name === "article_read"), `${path}: never emits article_read`, JSON.stringify(events));
    assertCleanParams(events, path);
    assert(pageErrors.length === 0, `${path}: zero page errors`, JSON.stringify(pageErrors));
    await page.close();
  }
}

async function testOptOut(browser) {
  console.log("\nTesting analytics opt-out");
  const state = (page) => page.evaluate(() => [window["ga-disable-G-MWRTXBB8DD"], /ga_optout=1/.test(document.cookie)]);
  // The home page is exported by Next.js, the others are static or legacy.
  const steps = [
    ["/privacy/", false],
    ["/privacy/?ga_optout=1", true],
    ["/", true],
    ["/bash-commands.html", true],
    ["/articles/blog/open-learning.html", true],
    ["/privacy/?ga_optout=0", false],
    ["/projects/", false],
  ];
  for (const [path, off] of steps) {
    const { page } = await openArticlePage(browser, path);
    const got = await state(page);
    assert(got[0] === off && got[1] === off, `opt-out: ${path} has analytics ${off ? "off" : "on"}`, JSON.stringify(got));
    await page.close();
  }
}

async function testProjectEvents(browser) {
  console.log("\nTesting project cards (/projects/)");
  const { page, pageErrors, readEvents } = await openArticlePage(browser, "/projects/index.html");
  const cards = await page.evaluate(() => [...document.querySelectorAll("article.project-card")].map((c) => c.id));
  assert(cards.length === 9 && cards.every(Boolean), "projects: every card has an id", JSON.stringify(cards));
  await page.evaluate(() => document.querySelectorAll("article.project-card a.btn-primary").forEach((a) => a.click()));
  let events = await readEvents();
  assert(
    JSON.stringify(events.map((e) => [e.name, e.params.node_slug, e.params.action])) ===
      JSON.stringify(cards.map((id) => ["project_click", id, "open"])),
    "projects: each main button emits one project_click naming its card",
    JSON.stringify(events)
  );
  const clicks = [
    ['#space-y a[href$="/live"]', "space-y", "watch_live"],
    ['#hackwing a[href$="/connect"]', "hackwing", "connect_agent"],
    ['#tasteswipe a[href$="-script.md"]', "tasteswipe", "read_script"],
    ['.jump-pills a[href="#cdt"]', "cdt", "jump"],
    ['a[href="/projects/soar-finance/"]', "soar-finance", "open"],
  ];
  for (const [selector, slug, action] of clicks) {
    const before = (await readEvents()).length;
    await page.evaluate((s) => document.querySelector(s).click(), selector);
    const added = (await readEvents()).slice(before);
    assert(
      added.length === 1 && added[0].name === "project_click" && added[0].params.node_slug === slug && added[0].params.action === action,
      `projects: ${slug} ${action} is recorded once`,
      JSON.stringify(added)
    );
  }
  const beforeVideo = (await readEvents()).length;
  await page.evaluate(() => {
    const video = document.querySelector("#space-y video");
    for (const type of ["play", "pause", "play", "ended", "ended"]) video.dispatchEvent(new Event(type));
  });
  events = (await readEvents()).slice(beforeVideo);
  assert(
    JSON.stringify(events.map((e) => [e.name, e.params.node_slug, e.params.action])) ===
      JSON.stringify([["project_video", "space-y", "play"], ["project_video", "space-y", "complete"]]),
    "projects: video play and completion are each recorded once",
    JSON.stringify(events)
  );
  assertCleanParams(await readEvents(), "projects");
  assert(pageErrors.length === 0, "projects: zero page errors", JSON.stringify(pageErrors));
  await page.close();
}

async function testArticleSuite(browser, { label, path, expectedSlug, expectedCollection, expectedLang, expectedColophonDomain }) {
  console.log(`\nTesting ${label} (${path})`);
  const { page, pageErrors, blockedUrls, readEvents } = await openArticlePage(browser, path);

  assert(
    blockedUrls.some((u) => u.includes("googletagmanager.com/gtag/js")),
    `${label}: blocked real gtag.js network request`,
    `blocked=${JSON.stringify(blockedUrls)}`
  );

  // 1. Colophon click -> right-click (button 2) emits NO event; left-click checks external vs internal
  const beforeRightClick = (await readEvents()).length;
  await page.evaluate(() => {
    const link = document.querySelector("footer.colophon a[href]");
    if (!link) throw new Error("No colophon link found");
    link.dispatchEvent(new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 2 }));
  });
  const afterRightClick = (await readEvents()).slice(beforeRightClick);
  assert(
    afterRightClick.length === 0,
    `${label}: right-click (button 2) on colophon link emits no event`,
    `got ${JSON.stringify(afterRightClick)}`
  );

  const beforeColophon = (await readEvents()).length;
  await page.evaluate(() => {
    const link = document.querySelector("footer.colophon a[href]");
    if (!link) throw new Error("No colophon link found");
    link.click();
  });
  const afterColophon = (await readEvents()).slice(beforeColophon);
  if (expectedColophonDomain) {
    assert(
      afterColophon.length === 1 && afterColophon[0].name === "attribution_click",
      `${label}: external colophon click emits exactly one attribution_click`,
      `got ${JSON.stringify(afterColophon)}`
    );
    assert(
      afterColophon[0]?.params?.article_slug === expectedSlug &&
        afterColophon[0]?.params?.link_domain === expectedColophonDomain,
      `${label}: attribution_click has expected article_slug and link_domain`,
      `got ${JSON.stringify(afterColophon[0]?.params)}`
    );
    assert(
      !afterColophon.some((e) => e.name === "profile_click"),
      `${label}: colophon click emits no profile_click`
    );
  } else {
    assert(
      afterColophon.length === 0 && !afterColophon.some((e) => e.name === "attribution_click"),
      `${label}: internal colophon click emits no attribution_click`,
      `got ${JSON.stringify(afterColophon)}`
    );
  }

  // 2. Mailto click -> contact_click without address
  const beforeMailto = (await readEvents()).length;
  await page.evaluate(() => {
    const a = document.createElement("a");
    a.id = "ga-test-mailto";
    a.href = "mailto:domi.secret@example.com";
    a.textContent = "Email";
    document.querySelector("main article").appendChild(a);
    a.click();
  });
  const afterMailto = (await readEvents()).slice(beforeMailto);
  assert(
    afterMailto.length === 1 &&
      afterMailto[0].name === "contact_click" &&
      afterMailto[0].params.placement === "page",
    `${label}: mailto click emits contact_click with placement=page`,
    `got ${JSON.stringify(afterMailto)}`
  );
  assert(
    !JSON.stringify(afterMailto).includes("domi.secret") && !JSON.stringify(afterMailto).includes("@"),
    `${label}: contact_click does not leak email address`
  );

  // 3. Profile click (inject a test anchor if none outside colophon) -> profile_click
  const beforeProfile = (await readEvents()).length;
  await page.evaluate(() => {
    const a = document.createElement("a");
    a.id = "ga-test-profile";
    a.href = "https://github.com/DomiJin/open-learning-lab";
    a.textContent = "GitHub";
    document.querySelector("header")?.appendChild(a) || document.body.appendChild(a);
    a.click();
  });
  const afterProfile = (await readEvents()).slice(beforeProfile);
  assert(
    afterProfile.length === 1 &&
      afterProfile[0].name === "profile_click" &&
      afterProfile[0].params.destination === "github",
    `${label}: author GitHub link emits profile_click(destination=github)`,
    `got ${JSON.stringify(afterProfile)}`
  );

  // 4. article_read: scroll to 76% of main article, wait 10s -> must NOT fire
  await page.evaluate(() => {
    const article = document.querySelector("main article");
    const rect = article.getBoundingClientRect();
    const articleTop = rect.top + window.scrollY;
    const targetScrollY = Math.max(0, articleTop + 0.76 * rect.height - window.innerHeight + 4);
    window.scrollTo(0, targetScrollY);
  });
  // Allow real rAF to process scroll event.
  await page.evaluate(() => window.__testHarness.realTick());
  await page.evaluate(() => window.__testHarness.advance(10000));
  const at10s = (await readEvents()).filter((e) => e.name === "article_read");
  assert(at10s.length === 0, `${label}: article_read does NOT fire at 76% scroll after 10s`, `got ${at10s.length}`);

  // 5. Hide tab for 60s -> must NOT accumulate visible time
  await page.evaluate(() => {
    window.__testHarness.setVisibility("hidden");
    window.__testHarness.advance(60000);
  });
  const whileHidden = (await readEvents()).filter((e) => e.name === "article_read");
  assert(
    whileHidden.length === 0,
    `${label}: article_read does NOT accumulate time while hidden`,
    `got ${whileHidden.length}`
  );

  // Show tab again, advance 34s (total visible = 44s < 45s) -> still must NOT fire
  await page.evaluate(() => {
    window.__testHarness.setVisibility("visible");
    window.__testHarness.advance(34000);
  });
  const at44s = (await readEvents()).filter((e) => e.name === "article_read");
  assert(
    at44s.length === 0,
    `${label}: article_read does NOT fire at 44s visible time`,
    `got ${at44s.length}`
  );

  // Advance 2s (total visible = 46s >= 45s) -> MUST fire once
  await page.evaluate(() => {
    window.__testHarness.advance(2000);
  });
  const at46s = (await readEvents()).filter((e) => e.name === "article_read");
  assert(at46s.length === 1, `${label}: article_read fires once after 45s visible threshold`, `got ${at46s.length}`);
  assert(
    at46s[0]?.params?.article_slug === expectedSlug &&
      at46s[0]?.params?.collection === expectedCollection &&
      at46s[0]?.params?.lang === expectedLang &&
      at46s[0]?.params?.engaged_bucket === "45-120",
    `${label}: article_read params match`,
    `got ${JSON.stringify(at46s[0]?.params)}`
  );

  // Advance another 120s and scroll -> must NOT fire twice
  await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
    window.__testHarness.advance(120000);
  });
  await page.evaluate(() => window.__testHarness.realTick());
  const afterExtra = (await readEvents()).filter((e) => e.name === "article_read");
  assert(afterExtra.length === 1, `${label}: article_read does NOT fire twice`, `got ${afterExtra.length}`);

  const allEvents = await readEvents();
  assertCleanParams(allEvents, label);
  assert(pageErrors.length === 0, `${label}: zero page errors`, JSON.stringify(pageErrors));

  await page.close();
}

async function testExtras(browser) {
  console.log("\nTesting extra cases (?ga_debug=1, open-learning colophon, parity, articles/index.html)");
  // Real colophon mailto + internal "More writing" link on /articles/blog/open-learning.html
  const ol = await openArticlePage(browser, "/articles/blog/open-learning.html");
  await ol.page.evaluate(() => {
    const mailto = document.querySelector('footer.colophon a[href^="mailto:"]');
    if (!mailto) throw new Error("No colophon mailto found on open-learning.html");
    mailto.click();
  });
  const olAfterMailto = await ol.readEvents();
  assert(
    olAfterMailto.length === 1 &&
      olAfterMailto[0].name === "contact_click" &&
      olAfterMailto[0].params.placement === "footer" &&
      !olAfterMailto.some((e) => e.name === "attribution_click"),
    "open-learning: real colophon mailto emits exactly one contact_click(placement=footer) and no attribution_click",
    JSON.stringify(olAfterMailto)
  );
  const olBeforeInternal = olAfterMailto.length;
  await ol.page.evaluate(() => {
    const more = document.querySelector('footer.colophon a[href="/articles/"]');
    if (!more) throw new Error("No internal /articles/ colophon link found on open-learning.html");
    more.click();
  });
  const olAfterInternal = (await ol.readEvents()).slice(olBeforeInternal);
  assert(
    olAfterInternal.length === 0,
    "open-learning: internal colophon link (/articles/) emits no attribution_click",
    JSON.stringify(olAfterInternal)
  );
  assert(ol.pageErrors.length === 0, "open-learning: zero page errors", JSON.stringify(ol.pageErrors));
  await ol.page.close();

  // Debug mode + machine file link + LinkedIn/Substack profile + negative filters + auxclick
  const { page, pageErrors, readEvents } = await openArticlePage(
    browser,
    "/articles/substack/a-colorful-year-ahead.html?ga_debug=1"
  );
  await page.evaluate(() => {
    const art = document.querySelector("main article");
    const add = (id, href, placement) => {
      const a = document.createElement("a");
      a.id = id;
      a.href = href;
      if (placement !== undefined) a.setAttribute("data-ga-placement", placement);
      a.textContent = id;
      art.appendChild(a);
      return a;
    };
    add("ga-llms", "/llms.txt").click();
    add("ga-llms-nested", "/foo/llms.txt").click();
    add("ga-li", "https://www.linkedin.com/in/domijin/", "bio_card").click();
    add("ga-li-other", "https://www.linkedin.com/in/domijinx").click();
    add("ga-other", "https://github.com/otheruser/repo").click();
    const blankFooterLink = document.createElement("a");
    blankFooterLink.id = "ga-blank-placement";
    blankFooterLink.href = "https://www.github.com/DomiJin";
    blankFooterLink.setAttribute("data-ga-placement", "   ");
    document.querySelector("footer.colophon")?.appendChild(blankFooterLink);
    // Note: footer.colophon link to external github.com emits attribution_click; test blank placement outside colophon in <footer>
    const plainFooter = document.createElement("footer");
    const plainFooterLink = document.createElement("a");
    plainFooterLink.href = "https://www.github.com/DomiJin";
    plainFooterLink.setAttribute("data-ga-placement", "   ");
    plainFooterLink.textContent = "gh";
    plainFooter.appendChild(plainFooterLink);
    document.body.appendChild(plainFooter);
    plainFooterLink.click();

    const aux = add("ga-aux", "https://domijin.substack.com/p/hello-world");
    aux.dispatchEvent(new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 1 }));
    aux.dispatchEvent(new MouseEvent("auxclick", { bubbles: true, cancelable: true, button: 2 }));
  });
  const events = await readEvents();
  const machineEvents = events.filter((e) => e.name === "machine_file_link_click");
  assert(
    machineEvents.length === 1 &&
      machineEvents[0].params.file === "llms.txt" &&
      machineEvents[0].params.debug_mode === true,
    "extras: exact /llms.txt emits 1 machine_file_link_click (nested /foo/llms.txt ignored)",
    JSON.stringify(machineEvents)
  );
  const liEvents = events.filter((e) => e.name === "profile_click" && e.params.destination === "linkedin");
  assert(
    liEvents.length === 1 && liEvents[0].params.placement === "bio_card",
    "extras: LinkedIn /in/domijin/ emits 1 profile_click (/in/domijinx ignored)",
    JSON.stringify(liEvents)
  );
  const ghEvents = events.filter((e) => e.name === "profile_click" && e.params.destination === "github");
  assert(
    ghEvents.length === 1 && ghEvents[0].params.placement === "footer",
    "extras: whitespace data-ga-placement falls through to footer landmark; non-author GitHub ignored",
    JSON.stringify(ghEvents)
  );
  const subEvents = events.filter((e) => e.name === "profile_click" && e.params.destination === "substack");
  assert(
    subEvents.length === 1,
    "extras: middle-click auxclick emits 1 substack profile_click; right-click emits 0",
    JSON.stringify(subEvents)
  );
  assertCleanParams(events, "extras");
  assert(pageErrors.length === 0, "extras: zero page errors", JSON.stringify(pageErrors));
  await page.close();

  // Archive index has no main article -> article_read must NOT fire
  const idx = await openArticlePage(browser, "/articles/index.html");
  await idx.page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight);
  });
  await idx.page.evaluate(() => window.__testHarness.realTick());
  await idx.page.evaluate(() => window.__testHarness.advance(60000));
  const idxReads = (await idx.readEvents()).filter((e) => e.name === "article_read");
  assert(idxReads.length === 0, "articles/index.html: article_read does NOT fire without main article", `got ${idxReads.length}`);
  assert(idx.pageErrors.length === 0, "articles/index.html: zero page errors", JSON.stringify(idx.pageErrors));
  await idx.page.close();
}

let server;
let browser;
try {
  server = await startServer();
  browser = await puppeteer.launch({
    headless: true,
    executablePath: existsSync(CHROME_PATH) ? CHROME_PATH : undefined,
    args: ["--no-sandbox"],
  });

  await testArticleSuite(browser, {
    label: "substack",
    path: "/articles/substack/a-colorful-year-ahead.html",
    expectedSlug: "a-colorful-year-ahead",
    expectedCollection: "substack",
    expectedLang: "en",
    expectedColophonDomain: "domijin.substack.com",
  });

  // A listed article whose colophon has only internal links and a zh/en toggle.
  await testArticleSuite(browser, {
    label: "blog",
    path: "/articles/blog/open-learning.html",
    expectedSlug: "open-learning",
    expectedCollection: "blog",
    expectedLang: "en",
    expectedColophonDomain: null,
  });

  // Unlisted pages (scripts/data/analytics-excluded.txt) must stay untracked.
  await testExcludedPages(browser);

  await testStandalonePages(browser);

  await testProjectEvents(browser);

  await testOptOut(browser);

  await testExtras(browser);
} finally {
  if (browser) await browser.close().catch(() => {});
  if (server) await new Promise((r) => server.close(() => r()));
}

console.log(`\nSummary: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.error("Failures:", failures);
  process.exit(1);
}
