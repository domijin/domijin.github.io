(function () {
  "use strict";

  // Mirror of the static-article subset of green-app/src/lib/analytics.ts.
  // Plain ES2017 IIFE, no globals, no cookies, no localStorage, no PII.
  var SAFE_VALUE = /^[A-Za-z0-9._+-]{1,100}$/;

  var EVENT_PARAMS = {
    article_read: ["article_slug", "collection", "lang", "engaged_bucket"],
    attribution_click: ["article_slug", "link_domain"],
    profile_click: ["destination", "placement"],
    contact_click: ["placement"],
    machine_file_link_click: ["file"],
    project_click: ["node_slug", "action"],
    project_video: ["node_slug", "action"]
  };

  var COLLECTIONS = {
    substack: true,
    medium: true,
    blog: true,
    research: true,
    soar: true,
    github: true
  };

  var MACHINE_FILES = {
    "/llms.txt": "llms.txt",
    "/llms-full.txt": "llms-full.txt",
    "/agent-context.json": "agent-context.json"
  };

  function getGtag() {
    try {
      return typeof window.gtag === "function" ? window.gtag : null;
    } catch (e) {
      return null;
    }
  }

  function isDebug() {
    try {
      return new URLSearchParams(window.location.search).get("ga_debug") === "1";
    } catch (e) {
      return false;
    }
  }

  function sanitizeParams(name, params) {
    var allowed = Object.prototype.hasOwnProperty.call(EVENT_PARAMS, name) ? EVENT_PARAMS[name] : null;
    if (!allowed) return null;
    var src = params || {};
    var out = {};
    for (var i = 0; i < allowed.length; i++) {
      var key = allowed[i];
      var value = src[key];
      if (value === undefined || value === null) continue;
      if (typeof value === "boolean") {
        out[key] = value;
      } else if (typeof value === "number") {
        if (Number.isFinite(value)) out[key] = value;
      } else if (typeof value === "string" && SAFE_VALUE.test(value)) {
        out[key] = value;
      }
    }
    return out;
  }

  function track(name, params) {
    var gtag = getGtag();
    if (!gtag) return;
    var clean = sanitizeParams(name, params);
    if (!clean) return;
    if (isDebug()) clean.debug_mode = true;
    try {
      gtag("event", name, clean);
    } catch (e) {
      // Analytics must never break reading.
    }
  }

  function slugFromLocation() {
    try {
      var path = (window.location.pathname || "").replace(/\/+$/, "");
      var parts = path.split("/");
      var last = parts[parts.length - 1] || "";
      var slug = last.replace(/\.html?$/i, "");
      return SAFE_VALUE.test(slug) ? slug : undefined;
    } catch (e) {
      return undefined;
    }
  }

  function collectionFromLocation() {
    try {
      var m = (window.location.pathname || "").match(/\/articles\/([^/]+)(?:\/|$)/);
      if (!m) return undefined;
      return Object.prototype.hasOwnProperty.call(COLLECTIONS, m[1]) ? m[1] : undefined;
    } catch (e) {
      return undefined;
    }
  }

  function langFromDocument() {
    try {
      var raw = (document.documentElement && document.documentElement.getAttribute("lang")) || "";
      var m = raw.trim().toLowerCase().match(/^(en|zh)(?:-|_|$)/);
      return m ? m[1] : undefined;
    } catch (e) {
      return undefined;
    }
  }

  function getPlacement(el) {
    try {
      if (!el || typeof el.closest !== "function") return "page";
      var custom = el.closest("[data-ga-placement]");
      var explicit = custom ? (custom.getAttribute("data-ga-placement") || "").trim() : "";
      if (explicit) {
        return SAFE_VALUE.test(explicit) ? explicit : "page";
      }
      var landmark = el.closest("header, nav, footer, aside");
      if (landmark) {
        var tag = landmark.tagName.toLowerCase();
        return SAFE_VALUE.test(tag) ? tag : "page";
      }
      var section = el.closest("section[id]");
      if (section) {
        var id = (section.getAttribute("id") || "").trim();
        return SAFE_VALUE.test(id) ? id : "page";
      }
      return "page";
    } catch (e) {
      return "page";
    }
  }

  function getProfileDestination(url) {
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    var host = (url.hostname || "").toLowerCase();
    var pathname = url.pathname || "/";
    if (host === "domijin.substack.com") return "substack";
    if (host === "github.com" || host === "www.github.com") {
      var firstSeg = pathname.replace(/^\/+/, "").split("/")[0] || "";
      if (firstSeg.toLowerCase() === "domijin") return "github";
      return null;
    }
    if (host === "linkedin.com" || host === "www.linkedin.com") {
      var lowerPath = pathname.toLowerCase();
      if (lowerPath === "/in/domijin" || lowerPath.indexOf("/in/domijin/") === 0) {
        return "linkedin";
      }
      return null;
    }
    return null;
  }

  function getMachineFile(url) {
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    var host = (url.hostname || "").toLowerCase();
    var isAllowedOrigin =
      url.origin === window.location.origin ||
      host === "domij.info" ||
      host === "www.domij.info";
    if (!isAllowedOrigin) return null;
    return Object.prototype.hasOwnProperty.call(MACHINE_FILES, url.pathname)
      ? MACHINE_FILES[url.pathname]
      : null;
  }

  // Project cards on /projects/: the card id names the project, and a link can
  // name its own project or action with data-ga-project / data-ga-action.
  function getProjectSlug(el) {
    var named = el.closest("[data-ga-project]");
    if (named) return named.getAttribute("data-ga-project");
    var card = el.closest("article.project-card[id]");
    return card ? card.id : null;
  }

  function setupProjectVideos() {
    var videos = document.querySelectorAll("article.project-card[id] video");
    Array.prototype.forEach.call(videos, function (video) {
      var slug = getProjectSlug(video);
      video.addEventListener("play", function () {
        track("project_video", { node_slug: slug, action: "play" });
      }, { once: true });
      video.addEventListener("ended", function () {
        track("project_video", { node_slug: slug, action: "complete" });
      }, { once: true });
    });
  }

  function onLinkEvent(event) {
    try {
      if (event.type === "auxclick" && event.button !== 1) return;
      var target = event.target;
      var el = target && target.nodeType === 3 ? target.parentElement : target;
      var link = el && typeof el.closest === "function" ? el.closest("a[href]") : null;
      if (!link) return;
      var rawHref = link.getAttribute("href");
      if (!rawHref) return;

      var url;
      try {
        url = new URL(rawHref, window.location.href);
      } catch (e) {
        return;
      }

      if (url.protocol === "mailto:") {
        track("contact_click", { placement: getPlacement(link) });
        return;
      }

      var project = getProjectSlug(link);
      if (project) {
        track("project_click", {
          node_slug: project,
          action: link.getAttribute("data-ga-action") || "open"
        });
        return;
      }

      var attrEl = link.closest("[data-ga-attribution]");
      if (link.closest("footer.colophon") || attrEl) {
        var host = (url.hostname || "").toLowerCase();
        var locHost = (window.location.hostname || "").toLowerCase();
        var isExternal =
          (url.protocol === "http:" || url.protocol === "https:") &&
          Boolean(host) &&
          host !== locHost &&
          host !== "domij.info" &&
          host !== "www.domij.info";
        if (isExternal) {
          var attrVal = attrEl ? (attrEl.getAttribute("data-ga-attribution") || "").trim() : "";
          var slug = attrVal && SAFE_VALUE.test(attrVal) ? attrVal : slugFromLocation();
          var attrParams = { link_domain: host };
          if (slug) attrParams.article_slug = slug;
          track("attribution_click", attrParams);
          return;
        }
      }

      var destination = getProfileDestination(url);
      if (destination) {
        track("profile_click", {
          destination: destination,
          placement: getPlacement(link)
        });
        return;
      }

      // Human visitor clicking a visible link to a machine-readable file (not automated agent access).
      var machineFile = getMachineFile(url);
      if (machineFile) {
        track("machine_file_link_click", { file: machineFile });
      }
    } catch (e) {
      // Analytics must never break reading.
    }
  }

  function setupArticleRead() {
    // Project cards are <article> elements too; only essays count as reads.
    if (!collectionFromLocation()) return;
    var article = document.querySelector("main article");
    if (!article) return;

    var THRESHOLD_MS = 45000;
    var fired = false;
    var scrollReached = false;
    var visibleMs = 0;
    var visibleSince = document.visibilityState === "visible" ? Date.now() : null;
    var timerId = null;
    var scrollRaf = 0;
    var raf = typeof window.requestAnimationFrame === "function"
      ? window.requestAnimationFrame.bind(window)
      : function (fn) { return window.setTimeout(fn, 16); };
    var caf = typeof window.cancelAnimationFrame === "function"
      ? window.cancelAnimationFrame.bind(window)
      : window.clearTimeout.bind(window);

    function getVisibleMs() {
      if (visibleSince === null) return visibleMs;
      return visibleMs + Math.max(0, Date.now() - visibleSince);
    }

    function engagedBucket(sec) {
      if (sec < 120) return "45-120";
      if (sec < 300) return "120-300";
      return "300+";
    }

    function checkScroll() {
      if (scrollReached) return true;
      var rect = article.getBoundingClientRect();
      if (rect.height <= 0) return false;
      var vh = window.innerHeight || document.documentElement.clientHeight || 0;
      if (vh >= rect.top + 0.75 * rect.height || rect.height <= vh) {
        scrollReached = true;
        return true;
      }
      return false;
    }

    function cleanup() {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      if (scrollRaf) {
        caf(scrollRaf);
        scrollRaf = 0;
      }
    }

    function maybeFire() {
      if (fired) return;
      if (!checkScroll()) return;
      var totalMs = getVisibleMs();
      if (totalMs < THRESHOLD_MS) return;
      fired = true;
      cleanup();
      // engaged_bucket is the visible time when both thresholds were first met (not total dwell).
      var params = {
        engaged_bucket: engagedBucket(totalMs / 1000)
      };
      var slug = slugFromLocation();
      if (slug) params.article_slug = slug;
      var collection = collectionFromLocation();
      if (collection) params.collection = collection;
      var lang = langFromDocument();
      if (lang) params.lang = lang;
      track("article_read", params);
    }

    function scheduleTimer() {
      if (fired || visibleSince === null) return;
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      var remaining = Math.max(0, THRESHOLD_MS - getVisibleMs());
      timerId = window.setTimeout(function () {
        timerId = null;
        try {
          if (fired || visibleSince === null) return;
          if (getVisibleMs() < THRESHOLD_MS) {
            scheduleTimer();
            return;
          }
          maybeFire();
        } catch (e) {}
      }, remaining);
    }

    function onScroll() {
      if (fired || scrollRaf) return;
      scrollRaf = raf(function () {
        scrollRaf = 0;
        try {
          maybeFire();
        } catch (e) {}
      });
    }

    function onVisibilityChange() {
      try {
        if (fired) return;
        if (document.visibilityState === "visible") {
          if (visibleSince === null) visibleSince = Date.now();
          scheduleTimer();
          maybeFire();
        } else {
          if (visibleSince !== null) {
            visibleMs += Math.max(0, Date.now() - visibleSince);
            visibleSince = null;
          }
          if (timerId !== null) {
            window.clearTimeout(timerId);
            timerId = null;
          }
        }
      } catch (e) {}
    }

    checkScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);
    if (visibleSince !== null) {
      scheduleTimer();
    }
  }

  try {
    document.addEventListener("click", onLinkEvent, true);
    document.addEventListener("auxclick", onLinkEvent, true);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () {
        try {
          setupArticleRead();
          setupProjectVideos();
        } catch (e) {}
      });
    } else {
      setupArticleRead();
      setupProjectVideos();
    }
  } catch (e) {
    // Analytics must never break reading.
  }
})();
