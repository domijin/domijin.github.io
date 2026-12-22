// Run against the root export served with HTTP range support.
// SITE_URL=http://127.0.0.1:4178 node tests/openingInteraction.mjs
import assert from "node:assert/strict";
import puppeteer from "puppeteer";
import { cues } from "../src/data/voiceNote.ts";
const base = process.env.SITE_URL || "http://127.0.0.1:4178";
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
    for (const [time, caption] of cues) {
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
    await p.click(".languages button:last-child");
    await p.waitForSelector(".opening[lang=zh-CN]");
    await p.click(".guide button");
    await p.waitForFunction(
      () => document.querySelector(".guide input").valueAsNumber > 0,
    );
    await p.click(".languages button:first-child");
    await p.click(".downMap");
    const items = () =>
      p.$$eval(".workRows a", (els) => els.map((a) => a.getAttribute("href")));
    const all = await items();
    assert.equal(new Set(all).size, 37);
    const groups = [];
    for (let i = 1; i <= 4; i++) {
      await p.click(".paths button:nth-child(" + i + ")");
      groups.push(...(await items()));
      assert(
        await p.$eval(".topicLink", (a) => !!document.querySelector(a.hash)),
      );
    }
    assert.deepEqual(groups.sort(), all.sort());
    await p.type(".workIndex input", "wormholes");
    assert((await items()).includes("/wormholes/"));
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    console.log(
      width,
      "audio, captions, scroll, language, topics and search passed",
    );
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
