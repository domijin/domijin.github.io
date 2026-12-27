/**
 * GA4 event helper for the Next.js pages.
 *
 * The gtag snippet in `app/layout.tsx` already loads the measurement stream.
 * This module only sends a small, fixed taxonomy of events (documented in
 * docs/ga4-measurement.md). Anything outside the allow-list is
 * dropped rather than sent, so a typo or a stray value cannot leak free text,
 * query strings or personal data into analytics.
 *
 * - `track()` is a no-op during SSR and when `window.gtag` is missing
 *   (blocked script, local tests without the tag).
 * - String values must match SAFE_VALUE: short identifiers such as slugs,
 *   domains or bucket labels. Values with spaces, `?`, `@`, `/` or `:` are
 *   dropped, which excludes URLs, e-mail addresses and multi-word strings
 *   (the protection against prompt text is that no caller passes user input).
 * - `?ga_debug=1` on the page URL adds `debug_mode: true` so events appear in
 *   GA4 DebugView.
 */

export type AnalyticsEventName =
  | "article_read"
  | "attribution_click"
  | "profile_click"
  | "contact_click"
  | "reader_path_next"
  | "wormhole_figure_interact"
  | "cluster_figure_interact"
  | "knowledge_map_interact"
  | "knowledge_model_mode"
  | "machine_file_link_click"
  | "essay_open"
  | "letter_interact"
  | "work_map_interact"
  | "project_click"
  | "project_video";

export type AnalyticsParamValue = string | number | boolean;
export type AnalyticsParams = Record<string, AnalyticsParamValue | undefined>;

/** Parameter names allowed for each event. Nothing else is sent. */
export const EVENT_PARAMS: Readonly<Record<AnalyticsEventName, readonly string[]>> = {
  article_read: ["article_slug", "collection", "lang", "engaged_bucket"],
  attribution_click: ["article_slug", "link_domain"],
  profile_click: ["destination", "placement"],
  contact_click: ["placement"],
  reader_path_next: ["from_slug", "to_slug"],
  wormhole_figure_interact: ["control", "regime"],
  cluster_figure_interact: ["control", "speed"],
  knowledge_map_interact: ["action", "node_type", "node_slug"],
  knowledge_model_mode: ["mode", "outcome"],
  machine_file_link_click: ["file"],
  essay_open: ["article_slug", "collection", "lang"],
  letter_interact: ["control", "lang"],
  work_map_interact: ["action", "node_type", "node_slug"],
  // Sent only by the static /analytics.js on /projects/.
  project_click: ["node_slug", "action"],
  project_video: ["node_slug", "action"],
};

/** Short identifier: letters, digits and `. _ - +`, at most 100 characters. */
export const SAFE_VALUE = /^[A-Za-z0-9._+-]{1,100}$/;

type GtagFn = (command: "event", name: string, params: Record<string, AnalyticsParamValue>) => void;

function getGtag(): GtagFn | null {
  if (typeof window === "undefined") return null;
  const g = (window as unknown as { gtag?: unknown }).gtag;
  return typeof g === "function" ? (g as GtagFn) : null;
}

function isDebug(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return new URLSearchParams(window.location.search).get("ga_debug") === "1";
  } catch {
    return false;
  }
}

/**
 * Filter parameters against the allow-list. Exported for the unit check.
 * Returns null when the event name is not in the taxonomy.
 */
export function sanitizeParams(
  name: string,
  params: AnalyticsParams = {}
): Record<string, AnalyticsParamValue> | null {
  const allowed = (EVENT_PARAMS as Record<string, readonly string[] | undefined>)[name];
  if (!allowed) return null;
  const out: Record<string, AnalyticsParamValue> = {};
  for (const key of allowed) {
    const value = params[key];
    if (value === undefined) continue;
    if (typeof value === "boolean") out[key] = value;
    else if (typeof value === "number") {
      if (Number.isFinite(value)) out[key] = value;
    } else if (typeof value === "string" && SAFE_VALUE.test(value)) out[key] = value;
  }
  return out;
}

/** Send one event. Safe to call anywhere; does nothing on the server. */
export function track(name: AnalyticsEventName, params: AnalyticsParams = {}): void {
  const gtag = getGtag();
  if (!gtag) return;
  const clean = sanitizeParams(name, params);
  if (!clean) return;
  if (isDebug()) clean.debug_mode = true;
  try {
    gtag("event", name, clean);
  } catch {
    // Analytics must never break the page.
  }
}

const sentThisView = new Set<string>();

/**
 * Send an event at most once for the given key (for example `wormhole:rotate`).
 * Keys persist for the document's lifetime and are scoped by
 * `window.location.pathname` (the site has no client-side routing today).
 */
export function trackOnce(key: string, name: AnalyticsEventName, params: AnalyticsParams = {}): void {
  if (typeof window === "undefined") return;
  const scoped = `${window.location.pathname}|${key}`;
  if (sentThisView.has(scoped)) return;
  sentThisView.add(scoped);
  track(name, params);
}

/** Test hook: forget which once-per-view events have been sent. */
export function resetTrackOnceForTests(): void {
  sentThisView.clear();
}

/**
 * Derive a slug from an article URL such as `/articles/substack/a-colorful-year-ahead.html`
 * → `a-colorful-year-ahead`. Returns undefined when nothing safe remains.
 */
export function slugFromUrl(url: string): string | undefined {
  const path = url.split(/[?#]/)[0].replace(/\/+$/, "");
  const last = path.split("/").pop() || "";
  const slug = last.replace(/\.(html?|md)$/i, "");
  return SAFE_VALUE.test(slug) ? slug : undefined;
}
