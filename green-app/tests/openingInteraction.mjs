// Run against the root export served with HTTP range support.
// SITE_URL=http://127.0.0.1:4178 node tests/openingInteraction.mjs
//
// The expected counts are read from the shared catalogue rather than written
// into this file, so the map, the archive and the machine-readable files stay
// in step with it.
import assert from "node:assert/strict";
import puppeteer from "puppeteer";
import { reading } from "../src/data/voiceNote.ts";
import {
  CATALOGUE,
  TERRITORIES,
  entriesInTerritory,
} from "../src/data/catalogue.ts";
import { letter } from "../src/data/letter.ts";
const base = process.env.SITE_URL || "http://127.0.0.1:4178";
const mapped = CATALOGUE.filter((e) => e.discoverability.map);
const browser = await puppeteer.launch({
  executablePath:
    process.env.CHROME_PATH ||
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.setRequestInterception(true);
  p.on("request", (r) =>
    r.url().startsWith("http") && !r.url().startsWith(base)
      ? r.abort()
      : r.continue(),
  );
  await p.emulateMediaFeatures([
    { name: "prefers-reduced-motion", value: "reduce" },
  ]);
  for (const width of [1366, 390, 320]) {
    await p.setViewport({ width, height: 844 });
    await p.goto(base);
    await p.waitForFunction(
      () => document.querySelector(".ridgePins a")?.style.transform,
    );
    const play = async () => {
      await p.click(".guide button");
      await p.waitForFunction(
        () =>
          !document.querySelector("audio").paused &&
          document.querySelector("audio").currentTime > 0.1,
      );
    };
    const paused = () =>
      p.waitForFunction(() => document.querySelector("audio").paused, {
        timeout: 2000,
      });
    await play();
    await p.mouse.wheel({ deltaY: -15 });
    await paused();
    await play();
    await p.evaluate(() => window.dispatchEvent(new Event("touchmove")));
    await paused();
    await play();
    await p.evaluate(() => window.scrollBy(0, 15));
    await paused();
    assert.equal(await p.$eval("audio", a => a.getAttribute("src")), reading.src);
    assert.ok(await p.$eval("audio", (a, d) => Math.abs(a.duration - d) < .1, reading.duration));
    for (const [time, caption] of reading.cues) {
      await p.$eval("audio", (a, t) => (a.currentTime = t + 0.12), time);
      await p.waitForFunction(
        (c) =>
          document.querySelector(".roll [aria-current]")?.textContent === c,
        { timeout: 2200 },
        caption,
      );
      assert(
        await p.evaluate(() => {
          const line = document
              .querySelector(".roll [aria-current]")
              .getBoundingClientRect(),
            box = document.querySelector(".prompt").getBoundingClientRect();
          return line.top >= box.top - 1 && line.bottom <= box.bottom + 1;
        }),
        "Clipped spoken cue " + caption,
      );
    }
    await p.$eval("audio", a => { a.currentTime = 32.5; });
    await p.waitForFunction(() => document.querySelector(".roll [aria-current]")?.textContent === "Do they go faster, or slower?");
    assert.equal(await p.$eval(".roll [aria-current] + p", el => getComputedStyle(el).opacity), "0");
    await p.focus(".twoStars input");
    await p.keyboard.press("Home");
    await p.waitForFunction(() => document.querySelector(".orbitReadout").textContent.includes("0.25 yr"));
    await p.keyboard.press("End");
    await p.waitForFunction(() => document.querySelector(".orbitReadout").textContent.includes("2.00 yr"));
    await p.click(".languages button:last-child");
    await p.waitForSelector(".opening[lang=zh-CN]");
    assert.equal(await p.$eval(".roll [aria-current]", el => el.textContent), "它们会转得更快，还是更慢？");
    await p.click(".guide button");
    await p.waitForFunction(
      () => document.querySelector(".guide input").valueAsNumber > 32.6,
    );
    await p.click(".languages button:first-child");
    await p.click(".downMap");
    await p.waitForSelector("#full-letter:target");
    await paused();
    assert.equal(await p.$eval(".unfold article", el => getComputedStyle(el).transform), "none");
    const paragraphs = () => p.$$eval("#full-letter p", els => els.map(el => el.textContent));
    assert.deepEqual(await paragraphs(), letter.map(row => row[0]));
    await p.click("#full-letter nav button");
    await p.waitForSelector(".opening[lang=zh-CN]");
    assert.deepEqual(await paragraphs(), letter.map(row => row[1]));
    await p.click("#full-letter nav button");
    await p.click("#full-letter nav a[href='#map']");
    await p.waitForSelector("#map:target");
    const items = () =>
      p.$$eval(".workRows a", (els) => els.map((a) => a.getAttribute("href")));
    const all = await items();
    assert.equal(new Set(all).size, mapped.length);
    // Every territory has a section on the page for its link to land on, and
    // the older anchors still resolve.
    const groups = [];
    for (let i = 1; i <= TERRITORIES.length; i++) {
      await p.click(".paths button:nth-child(" + i + ")");
      groups.push(...(await items()));
      assert(
        await p.$eval(".topicLink", (a) => !!document.querySelector(a.hash)),
      );
    }
    assert.deepEqual(groups.sort(), all.sort());
    // Each territory lists exactly the catalogue entries that belong to it.
    for (let i = 0; i < TERRITORIES.length; i++) {
      await p.click(".paths button:nth-child(" + (i + 1) + ")");
      const listed = await items();
      const expected = entriesInTerritory(TERRITORIES[i].id)
        .filter((e) => e.discoverability.map)
        .map((e) => e.url);
      assert.deepEqual(listed.sort(), expected.sort());
    }
    await p.click(".paths button:nth-child(1)");
    await p.type(".workIndex input", "wormholes");
    assert((await items()).includes("/wormholes/"));
    assert(
      await p.evaluate(
        () =>
          !!document.getElementById("stars-and-gravity") &&
          !!document.getElementById("realtime-decisions") &&
          !!document.getElementById("the-universe") &&
          !!document.getElementById("making-decisions") &&
          !!document.getElementById("learning") &&
          !!document.getElementById("human-agency") &&
          !!document.getElementById("working-together") &&
          !!document.getElementById("things-worth-preserving"),
      ),
      "Territory anchors and the older permalinks are all present",
    );
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    console.log(
      width,
      "audio, captions, scroll, language, territories and search passed",
    );
  }

  // Exercise the real touch path with animation on, including the hand-off.
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "no-preference" }]);
  await p.setViewport({ width: 390, height: 844, hasTouch: true, isMobile: true });
  await p.goto(base);
  await p.waitForFunction(() => document.querySelector(".ridgePins a")?.style.transform);
  await p.tap(".guide button");
  await p.waitForFunction(() => document.querySelector("audio").currentTime > 0.1);
  await p.$eval("audio", a => { a.currentTime = 29; });
  await p.waitForSelector(".twoStars svg");
  const sky = await p.$eval(".twoStars svg", el => {
    const b = el.getBoundingClientRect();
    return [b.left + b.width * 0.8, b.top + b.height / 2];
  });
  await p.touchscreen.touchStart(...sky);
  await p.touchscreen.touchMove(sky[0] - 55, sky[1]);
  await p.touchscreen.touchEnd();
  await p.waitForFunction(() => document.querySelector(".twoStars input").valueAsNumber < 1.6);
  assert.equal(await p.$eval("audio", a => a.paused), false);
  await p.$eval("audio", a => { a.currentTime = a.duration - 0.35; });
  await p.waitForFunction(() => Math.abs(document.querySelector("#full-letter").getBoundingClientRect().top) < 2);
  assert.equal(await p.evaluate(() => document.activeElement.id), "full-letter");
  assert.equal(await p.$eval("#full-letter p", el => el.textContent), letter[0][0]);
  const scrollToEnd = async (height) => p.evaluate(async fraction => {
    const box = document.querySelector("#full-letter").getBoundingClientRect();
    window.scrollBy({ top: box.bottom - innerHeight * fraction, behavior: "instant" });
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const css = getComputedStyle(document.querySelector("#full-letter article"));
    return { opacity: Number(css.opacity), transform: css.transform,
      mapTop: document.querySelector(".workMap").getBoundingClientRect().top / innerHeight };
  }, height);
  assert.equal((await scrollToEnd(1)).opacity, 1);
  const fold = await scrollToEnd(0.28);
  assert.ok(fold.opacity > 0 && fold.opacity < 1 && fold.transform !== "none");
  assert.ok(fold.mapTop > 0 && fold.mapTop < 0.28);
  assert.ok(Math.abs((await scrollToEnd(0)).mapTop) < .01);
  assert.equal((await scrollToEnd(1)).opacity, 1);
  console.log("Touch, narration, full letter, reversible fold and map passed");
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await p.goto(base + "/?lang=zh");
  await p.waitForSelector(".opening[lang=zh-CN]");
  await p.tap(".guide button");
  await p.waitForFunction(() => document.querySelector("audio").currentTime > .1);
  await p.$eval("audio", a => { a.currentTime = a.duration - 0.35; });
  await p.waitForFunction(() => document.activeElement.id === "full-letter");
  assert.equal(await p.$eval("#full-letter p", el => el.textContent), letter[0][1]);
  assert.equal((await scrollToEnd(.28)).opacity, 1);

  // The searchable archive lists entries marked for the archive and can be filtered.
  await p.setViewport({ width: 1366, height: 900 });
  await p.goto(base + "/archive/");
  await p.waitForSelector(".archiveList a");
  const archived = await p.$$eval(".archiveList a", (els) => els.length);
  assert.equal(archived, CATALOGUE.filter(e => e.discoverability.archive).length);
  await p.select("#archive-territory", "learning");
  await p.waitForFunction(
    (n) => document.querySelectorAll(".archiveList a").length === n,
    {},
    entriesInTerritory("learning").length,
  );
  await p.select("#archive-territory", "all");
  await p.type("#archive-search", "reconciliation");
  await p.waitForFunction(
    () => document.querySelectorAll(".archiveList a").length === 1,
  );
  await p.click(".archiveNav .languages button:last-child");
  await p.waitForSelector(".archiveWrap[lang=zh-CN]");
  await p.click(".archiveNav .languages button:first-child");
  console.log("archive: listing, filters and language passed");

  for (const width of [1366, 320]) {
    await p.setViewport({ width, height: 844 });
    await p.goto(base + "/projects/soar-finance/");
    assert.ok(await p.$eval("#approve", e => e.disabled));
    for (const [date, expected] of [[2, "0.00"], [3, "195.00"], [31, "520.00"]]) {
      await p.$eval("#check-date", (e, day) => {
        e.value = day;
        e.dispatchEvent(new Event("input"));
      }, date);
      assert.equal(await p.$eval("#stat-deposited", e => e.textContent), expected);
    }
    assert.match(await p.$eval("#deposits tbody tr:last-child", e => e.textContent), /after the check date/);
    for (const [rule, amount] of [["payment", "475.00"], ["deposit", "520.00"]]) {
      await p.click('[data-rule="' + rule + '"]');
      assert.equal(await p.$eval("#stat-total", e => e.textContent), amount);
    }
    assert.match(await p.$eval("#outcome-note", e => e.textContent), /difference of 0[.]00/);
    await p.click("#approve");
    assert.ok(await p.$eval("#check-date", e => e.disabled));
    for (const id of ["stage-by", "stage-ref", "stage-note"]) {
      await p.type("#" + id, "<b>example</b>");
    }
    await p.click("#record-btn");
    await p.click('[data-lang="zh"]');
    assert.equal(await p.$eval("#check-date-out", e => e.textContent), "2026 年 3 月 31 日");
    assert.ok(await p.$eval("#record", e =>
      !e.hidden && !e.querySelector("b") && e.textContent.includes("<b>example</b>") &&
      e.textContent.includes("手工记录")));
    assert.ok(await p.$eval("#example", e => e.scrollWidth <= e.clientWidth));
    console.log(width, "SOAR Finance review, freeze and manual record passed");
  }

  for (const route of ["/#gc-simulation", "/cluster/"]) {
    await p.setViewport({ width: 1440, height: 900 });
    await p.goto(base + route);
    await p.waitForSelector(".clusterScene canvas");
    for (const [width, height] of [
      [1440, 900],
      [1366, 768],
      [1280, 720],
      [1024, 768],
    ]) {
      await p.setViewport({ width, height });
      await p.evaluate(() =>
        document.querySelector("#gc-simulation,.clusterPage").scrollIntoView(),
      );
      await new Promise((r) => setTimeout(r, 320));
      const bounds = await p.evaluate(() =>
        [
          ".clusterScene canvas",
          ".clusterPanels",
          ".frequencyPlot svg",
          ".timePlot svg",
        ].map((s) => {
          const e = document.querySelector(s),
            b = e.getBoundingClientRect();
          return [
            Math.floor(b.top),
            Math.ceil(b.bottom),
            Math.floor(b.width),
            e.scrollHeight - e.clientHeight,
          ];
        }),
      );
      console.log(route, width, height, bounds);
      assert(
        bounds.every(
          ([y, b, w, extra]) => y >= 0 && b <= height && w > 200 && extra <= 1,
        ),
      );
    }
    await p.click(".binaryCatalogue button:nth-child(2)");
    await p.click(".researchObjective button");
    await p.waitForSelector(".researchObjective ol");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
