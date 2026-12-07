"use client";

import { useEffect } from "react";
import { SAFE_VALUE, slugFromUrl, track } from "@/lib/analytics";

function getPlacement(anchor: Element): string {
  const explicit = anchor
    .closest("[data-ga-placement]")
    ?.getAttribute("data-ga-placement")
    ?.trim();
  if (explicit) {
    return SAFE_VALUE.test(explicit) ? explicit : "page";
  }

  const landmark = anchor.closest("header, nav, footer, aside");
  if (landmark) {
    const tag = landmark.tagName.toLowerCase();
    return SAFE_VALUE.test(tag) ? tag : "page";
  }

  const section = anchor.closest("section[id]");
  if (section) {
    const id = section.getAttribute("id")?.trim() || "";
    return SAFE_VALUE.test(id) ? id : "page";
  }

  return "page";
}

function getProfileDestination(parsed: URL): "substack" | "github" | "linkedin" | undefined {
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return undefined;
  const host = parsed.hostname.toLowerCase();
  const pathname = parsed.pathname;

  if (host === "domijin.substack.com") {
    return "substack";
  }

  if (host === "github.com" || host === "www.github.com") {
    const firstSegment = pathname.split("/").filter(Boolean)[0]?.toLowerCase();
    if (firstSegment === "domijin") {
      return "github";
    }
    return undefined;
  }

  if (host === "linkedin.com" || host === "www.linkedin.com") {
    const lowerPath = pathname.toLowerCase();
    if (lowerPath === "/in/domijin" || lowerPath.startsWith("/in/domijin/")) {
      return "linkedin";
    }
    return undefined;
  }

  return undefined;
}

const MACHINE_FILES: Readonly<Record<string, string>> = {
  "/llms.txt": "llms.txt",
  "/llms-full.txt": "llms-full.txt",
  "/agent-context.json": "agent-context.json",
};

function getMachineFileName(parsed: URL): string | undefined {
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return undefined;
  const host = parsed.hostname.toLowerCase();
  const sameOriginOrProd =
    parsed.origin === window.location.origin ||
    host === "domij.info" ||
    host === "www.domij.info";
  if (!sameOriginOrProd) return undefined;

  return Object.prototype.hasOwnProperty.call(MACHINE_FILES, parsed.pathname)
    ? MACHINE_FILES[parsed.pathname]
    : undefined;
}

/**
 * Delegated link click tracker for outbound author profiles, contact links,
 * article colophon attributions, and visible machine-readable link clicks.
 */
export default function AnalyticsLinkTracker() {
  useEffect(() => {
    const handleLinkActivation = (event: Event) => {
      if (
        event.type === "auxclick" &&
        event instanceof MouseEvent &&
        event.button !== 1
      ) {
        return;
      }

      const target = event.target;
      const element =
        target instanceof Element
          ? target
          : target instanceof Node
            ? target.parentElement
            : null;
      if (!element) return;

      const anchor = element.closest("a[href]");
      if (!anchor) return;

      const rawHref = anchor.getAttribute("href");
      if (!rawHref) return;

      let parsed: URL;
      try {
        parsed = new URL(rawHref, window.location.href);
      } catch {
        return;
      }

      if (parsed.protocol === "mailto:") {
        track("contact_click", {
          placement: getPlacement(anchor),
        });
        return;
      }

      const attrEl = anchor.closest("[data-ga-attribution]");
      if (anchor.closest("footer.colophon") || attrEl) {
        const host = parsed.hostname.toLowerCase();
        const locHost = window.location.hostname.toLowerCase();
        const isExternal =
          (parsed.protocol === "http:" || parsed.protocol === "https:") &&
          Boolean(host) &&
          host !== locHost &&
          host !== "domij.info" &&
          host !== "www.domij.info";
        if (isExternal) {
          const attrSlug = attrEl?.getAttribute("data-ga-attribution")?.trim() || "";
          const articleSlug =
            attrSlug && SAFE_VALUE.test(attrSlug)
              ? attrSlug
              : slugFromUrl(window.location.pathname);
          track("attribution_click", {
            article_slug: articleSlug,
            link_domain: host,
          });
          return;
        }
      }

      const destination = getProfileDestination(parsed);
      if (destination) {
        track("profile_click", {
          destination,
          placement: getPlacement(anchor),
        });
        return;
      }

      const machineFile = getMachineFileName(parsed);
      if (machineFile) {
        // Measures a PERSON clicking a visible link to a machine-readable file,
        // not automated agent or crawler access.
        track("machine_file_link_click", {
          file: machineFile,
        });
      }
    };

    document.addEventListener("click", handleLinkActivation, true);
    document.addEventListener("auxclick", handleLinkActivation, true);
    return () => {
      document.removeEventListener("click", handleLinkActivation, true);
      document.removeEventListener("auxclick", handleLinkActivation, true);
    };
  }, []);

  return null;
}
