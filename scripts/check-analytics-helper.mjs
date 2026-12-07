#!/usr/bin/env node
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");
const require = createRequire(join(repoRoot, "green-app/package.json"));
const ts = require("typescript");

const sourcePath = join(repoRoot, "green-app/src/lib/analytics.ts");
const sourceText = readFileSync(sourcePath, "utf8");
const transpiled = ts.transpileModule(sourceText, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
  fileName: "analytics.ts",
});

const tempDir = mkdtempSync(join(tmpdir(), "ga4-helper-check-"));
const tempModulePath = join(tempDir, "analytics.mjs");
writeFileSync(tempModulePath, transpiled.outputText, "utf8");

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

const originalWindow = globalThis.window;

try {
  const analytics = await import(pathToFileURL(tempModulePath).href);
  const {
    EVENT_PARAMS,
    SAFE_VALUE,
    sanitizeParams,
    track,
    trackOnce,
    resetTrackOnceForTests,
    slugFromUrl,
  } = analytics;

  check("taxonomy defines all 10 events", () => {
    assert.equal(Object.keys(EVENT_PARAMS).length, 10);
    assert.ok(SAFE_VALUE instanceof RegExp);
  });

  check("sanitizeParams drops unknown events", () => {
    assert.equal(sanitizeParams("unknown_event", { placement: "page" }), null);
  });

  check("sanitizeParams drops unknown params", () => {
    const out = sanitizeParams("contact_click", {
      placement: "inquiries",
      email: "contact@domij.info",
      extra: "value",
    });
    assert.deepEqual(out, { placement: "inquiries" });
  });

  check("sanitizeParams drops strings with space, ?, @, /, :", () => {
    const badStrings = [
      "has space",
      "slug?query=1",
      "person@example.com",
      "/llms.txt",
      "https://domij.info",
      "",
      "a".repeat(101),
    ];
    for (const bad of badStrings) {
      const out = sanitizeParams("article_read", { article_slug: bad });
      assert.deepEqual(out, {}, `Expected "${bad}" to be dropped`);
    }
    const ok = sanitizeParams("article_read", {
      article_slug: "a.b_c-1+2",
    });
    assert.deepEqual(ok, { article_slug: "a.b_c-1+2" });
  });

  check("sanitizeParams passes finite numbers and booleans", () => {
    const out = sanitizeParams("cluster_figure_interact", {
      control: "speed",
      speed: 0.25,
    });
    assert.deepEqual(out, { control: "speed", speed: 0.25 });

    const nanOut = sanitizeParams("cluster_figure_interact", {
      control: "speed",
      speed: Number.NaN,
    });
    assert.deepEqual(nanOut, { control: "speed" });

    const boolOut = sanitizeParams("article_read", {
      article_slug: "test-slug",
      engaged_bucket: true,
    });
    assert.deepEqual(boolOut, { article_slug: "test-slug", engaged_bucket: true });
  });

  check("track is a no-op when window or window.gtag is missing", () => {
    delete globalThis.window;
    assert.doesNotThrow(() => track("contact_click", { placement: "page" }));

    globalThis.window = {
      location: { pathname: "/", search: "" },
    };
    assert.doesNotThrow(() => track("contact_click", { placement: "page" }));
  });

  check("track sends sanitized event when gtag exists and omits debug_mode without ?ga_debug=1", () => {
    const calls = [];
    globalThis.window = {
      location: { pathname: "/", search: "" },
      gtag: (...args) => calls.push(args),
    };

    track("unknown_event", { placement: "page" });
    assert.equal(calls.length, 0);

    track("profile_click", {
      destination: "github",
      placement: "inquiries",
      secret: "should_drop",
    });
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], [
      "event",
      "profile_click",
      { destination: "github", placement: "inquiries" },
    ]);
  });

  check("track adds debug_mode: true when URL has ?ga_debug=1", () => {
    const calls = [];
    globalThis.window = {
      location: { pathname: "/", search: "?foo=bar&ga_debug=1" },
      gtag: (...args) => calls.push(args),
    };

    track("contact_click", { placement: "footer" });
    assert.equal(calls.length, 1);
    assert.deepEqual(calls[0], [
      "event",
      "contact_click",
      { placement: "footer", debug_mode: true },
    ]);
  });

  check("trackOnce sends at most once per pathname + key and resets cleanly", () => {
    const calls = [];
    globalThis.window = {
      location: { pathname: "/wormholes/", search: "" },
      gtag: (...args) => calls.push(args),
    };
    resetTrackOnceForTests();

    trackOnce("wormhole:rotate", "wormhole_figure_interact", {
      control: "rotate",
      regime: "lorentzian",
    });
    trackOnce("wormhole:rotate", "wormhole_figure_interact", {
      control: "rotate",
      regime: "euclidean",
    });
    assert.equal(calls.length, 1);

    trackOnce("wormhole:reset", "wormhole_figure_interact", {
      control: "reset",
      regime: "lorentzian",
    });
    assert.equal(calls.length, 2);

    globalThis.window.location.pathname = "/cluster/";
    trackOnce("wormhole:rotate", "wormhole_figure_interact", {
      control: "rotate",
      regime: "lorentzian",
    });
    assert.equal(calls.length, 3);

    resetTrackOnceForTests();
    trackOnce("wormhole:rotate", "wormhole_figure_interact", {
      control: "rotate",
      regime: "lorentzian",
    });
    assert.equal(calls.length, 4);
  });

  check("slugFromUrl extracts safe slugs and rejects unsafe values", () => {
    assert.equal(
      slugFromUrl("/articles/substack/a-colorful-year-ahead.html"),
      "a-colorful-year-ahead"
    );
    assert.equal(
      slugFromUrl("/articles/substack/hello-world.html?utm_source=x#top"),
      "hello-world"
    );
    assert.equal(slugFromUrl("/articles/research/note.md/"), "note");
    assert.equal(slugFromUrl("/"), undefined);
    assert.equal(slugFromUrl("/bad slug.html"), undefined);
    assert.equal(slugFromUrl("/bad:slug.html"), undefined);
  });

  console.log(`\nAll ${passed} analytics helper checks passed.`);
} finally {
  if (originalWindow === undefined) {
    delete globalThis.window;
  } else {
    globalThis.window = originalWindow;
  }
  rmSync(tempDir, { recursive: true, force: true });
}
