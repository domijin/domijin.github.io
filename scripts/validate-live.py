#!/usr/bin/env python3
"""Validate the deployed site.

Fetches every route the site publishes, follows every internal link it
finds, and checks the things that can silently break in a static export:
canonical and Open Graph metadata, the math renderer, the analytics tag,
the chapter titles, and assets referenced by the built HTML.

Usage:
  python3 scripts/validate-live.py [base_url]
"""
import collections
import html
import json
import re
import sys
import time
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from urllib.parse import quote, urljoin, urlparse, urlunparse

BASE = (sys.argv[1] if len(sys.argv) > 1 else "https://domij.info").rstrip("/")
TIMEOUT = 30

USER_AGENT = "domij-site-validator/1.0"

LINK_RE = re.compile(r'(?:href|src)=["\']([^"\']+)["\']')
ASSET_RE = re.compile(r'(?:src|href)=["\']((?:/_next/|/images/|/pdfs/|/css/|/js/)[^"\']+)["\']')
SCRIPT_BODY_RE = re.compile(r"(<script\b[^>]*>).*?(</script>)", re.S | re.I)
BAD_META_IMAGE_RE = re.compile(
    r'<meta\b[^>]*(?:property=["\']og:image["\']|name=["\']twitter:image["\'])[^>]*content=["\']None["\']'
    r'|<meta\b[^>]*content=["\']None["\'][^>]*(?:property=["\']og:image["\']|name=["\']twitter:image["\'])',
    re.I,
)
NON_HTML_EXTS = (
    ".pdf", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".ico",
    ".mp4", ".mp3", ".wav", ".zip", ".woff", ".woff2", ".json", ".txt",
    ".xml", ".css", ".js", ".map", ".webmanifest", ".eot", ".ttf", ".otf",
    ".gz", ".tar",
)
EXTERNAL_SUBAPP_PREFIXES = ("/HackerTube/",)

failures = []
warnings = []
checks = collections.Counter()


def encode_url(url):
    p = urlparse(url)
    path = quote(p.path, safe="/:@!$&'()*+,;=-._~%")
    query = quote(p.query, safe="=/?:@!$&'()*+,;-._~%")
    return urlunparse((p.scheme, p.netloc, path, p.params, query, ""))


def request_url(url, method="GET", attempts=4):
    """Fetch a URL, retrying transient failures.

    GitHub Pages answers 503 when its CDN is cold for a path or when a burst
    of requests trips its rate limit. Both are the CDN's state, not the
    site's, and a validator that reports them as failures is worse than
    useless — it teaches you to ignore it.
    """
    encoded = encode_url(url)
    last = None
    for attempt in range(attempts):
        req = urllib.request.Request(
            encoded, headers={"User-Agent": USER_AGENT}, method=method
        )
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
                body = b"" if method == "HEAD" else resp.read()
                return resp.status, body, dict(resp.headers)
        except urllib.error.HTTPError as e:
            if method == "HEAD" and e.code in (405, 501):
                return request_url(url, method="GET", attempts=attempts)
            if e.code in (502, 503, 504) and attempt < attempts - 1:
                last = e
                time.sleep(2 * (attempt + 1))
                continue
            raise
        except urllib.error.URLError as e:
            if attempt < attempts - 1:
                last = e
                time.sleep(2 * (attempt + 1))
                continue
            raise
    raise last


def get(url, attempts=4):
    return request_url(url, method="GET", attempts=attempts)


def head_or_get(url, attempts=4):
    status, _, headers = request_url(url, method="HEAD", attempts=attempts)
    return status, headers


def get_header(headers, name):
    target = name.lower()
    for k, v in headers.items():
        if k.lower() == target:
            return v
    return ""


def is_external_subapp(path):
    return path == "/HackerTube" or path.startswith(EXTERNAL_SUBAPP_PREFIXES)


def is_atom_feed(path):
    return path.startswith("/feeds/") and path.endswith(".xml")


def is_non_html_path(path):
    return path.lower().endswith(NON_HTML_EXTS)


def is_html_response(path, content_type=""):
    if content_type:
        return "text/html" in content_type.lower()
    return not is_non_html_path(path)


def extract_atom_links(route, text, base_url):
    links = []
    try:
        root = ET.fromstring(text)
    except ET.ParseError as e:
        failures.append(f"{route}: invalid Atom XML: {e}")
        return links

    feed_base = f"{base_url}{route}"
    for child in root:
        tag = child.tag.rsplit("}", 1)[-1]
        if tag == "link" and child.attrib.get("href"):
            links.append((feed_base, child.attrib["href"]))
        elif tag == "entry":
            entry_base = f"{base_url}/"
            for el in child:
                etag = el.tag.rsplit("}", 1)[-1]
                if etag == "link" and el.attrib.get("href"):
                    href = el.attrib["href"]
                    links.append((feed_base, href))
                    if el.attrib.get("rel", "alternate") == "alternate":
                        entry_base = href
            for el in child:
                etag = el.tag.rsplit("}", 1)[-1]
                if etag in ("summary", "content") and el.text:
                    for raw in LINK_RE.findall(el.text):
                        links.append((entry_base, raw))
    return links


def rel_url(url):
    p = urlparse(url)
    return p.path + (("?" + p.query) if p.query else "")


def main():
    print(f"validating {BASE}\n")

    # --- 1. the routes the site publishes -------------------------------
    routes = ["/", "/cluster/", "/knowledge/", "/articles/",
              "/articles/index.html", "/llms.txt", "/llms-full.txt",
              "/agent-context.json", "/sitemap.xml", "/404.html",
              "/classic/"]

    # every article page, straight from the deployed archive index
    status, body, _ = get(f"{BASE}/articles/")
    archive = body.decode("utf-8", "replace")
    for m in re.finditer(r'href="(/articles/[^"]+\.html)"', archive):
        routes.append(m.group(1))

    base_parsed = urlparse(BASE)
    allowed_hosts = {base_parsed.netloc}
    if base_parsed.netloc in ("domij.info", "www.domij.info"):
        allowed_hosts.update({"domij.info", "www.domij.info"})

    # every URL the sitemap publishes, so the legacy archive is covered too
    try:
        _, sm_body, _ = get(f"{BASE}/sitemap.xml")
        sm = sm_body.decode("utf-8", "replace")
        for m in re.finditer(r"<loc>(.*?)</loc>", sm):
            loc = m.group(1).strip()
            loc_u = urlparse(loc)
            if loc_u.netloc in allowed_hosts or loc_u.netloc in ("domij.info", "www.domij.info"):
                routes.append(loc_u.path or "/")
    except Exception:
        pass

    seen_routes = sorted(set(routes))
    print(f"checking {len(seen_routes)} routes\n")

    page_bodies = {}
    page_content_types = {}
    for route in seen_routes:
        url = f"{BASE}{route}"
        try:
            status, body, headers = get(url)
        except urllib.error.HTTPError as e:
            failures.append(f"{route}: HTTP {e.code}")
            continue
        except Exception as e:
            failures.append(f"{route}: {type(e).__name__} {e}")
            continue
        text = body.decode("utf-8", "replace")
        page_bodies[route] = text
        page_content_types[route] = get_header(headers, "Content-Type")
        checks["routes ok"] += 1
        if status != 200:
            failures.append(f"{route}: status {status}")

    # --- 2. per-page checks ---------------------------------------------
    article_pages = [r for r in page_bodies if r.startswith("/articles/") and r.endswith(".html")]
    app_pages = ["/", "/cluster/"]
    agent_pages = ["/llms.txt", "/llms-full.txt", "/agent-context.json", "/sitemap.xml"]

    for route, text in sorted(page_bodies.items()):
        # canonical
        if route.endswith((".html", "/")) and "canonical" in text:
            m = re.search(r'<link rel="canonical" href="([^"]+)"', text)
            if not m:
                failures.append(f"{route}: no canonical")
            elif not m.group(1).startswith("https://domij.info"):
                failures.append(f"{route}: canonical not absolute on domij.info -> {m.group(1)}")
            else:
                checks["canonical"] += 1
        # open graph
        if route in app_pages or route in article_pages:
            for prop in ("og:title", "og:description", "og:url", "og:image"):
                if prop not in text:
                    failures.append(f"{route}: missing {prop}")
        # json-ld
        if route in app_pages:
            if "application/ld+json" not in text:
                failures.append(f"{route}: missing JSON-LD")
            else:
                m = re.search(
                    r'<script type="application/ld\+json">(.*?)</script>', text, re.S)
                try:
                    json.loads(m.group(1))
                    checks["json-ld parses"] += 1
                except Exception as e:
                    failures.append(f"{route}: JSON-LD does not parse: {e}")

        # math renderer on pages that can carry math
        if route in article_pages:
            if "katex.min.css" not in text:
                failures.append(f"{route}: no KaTeX stylesheet")
            elif "auto-render.min.js" not in text:
                failures.append(f"{route}: no KaTeX auto-render")
            else:
                checks["katex present"] += 1
            # untypeset $...$ left behind
            body_m = re.search(r"<article.*?</article>", text, re.S)
            if body_m and re.search(r"(?<!\\)\$(?!\s)[^$\n]{1,120}?(?<!\s)\$", body_m.group(0)):
                failures.append(f"{route}: untypeset $...$ math in body")

        # analytics
        if route in app_pages or route in article_pages:
            if "G-MWRTXBB8DD" not in text:
                failures.append(f"{route}: no GA4 measurement ID")
            else:
                checks["ga4 present"] += 1

        # chapter titles
        if route in ("/", "/articles/"):
            if "The Story of a Million Stars: a Complex Adaptive System" not in text:
                failures.append(f"{route}: new chapter 01 title missing")
            else:
                checks["chapter 01 title"] += 1
            for old in ("Slow Systems", "Patient Systems", "slow baseline"):
                if old in text:
                    failures.append(f"{route}: stale phrase {old!r} still present")

    if any("/analytics.js" in page_bodies[r] for r in article_pages):
        try:
            status, a_body, _ = get(f"{BASE}/analytics.js")
            a_text = a_body.decode("utf-8", "replace")
            if status != 200:
                failures.append(f"/analytics.js: status {status}")
            elif "article_read" not in a_text:
                failures.append("/analytics.js: missing article_read")
            else:
                checks["analytics.js ok"] += 1
        except urllib.error.HTTPError as e:
            failures.append(f"/analytics.js: HTTP {e.code}")
        except Exception as e:
            failures.append(f"/analytics.js: {type(e).__name__} {e}")

    # --- 3. the agent-facing surfaces agree ---------------------------
    if "/agent-context.json" in page_bodies:
        try:
            ctx = json.loads(page_bodies["/agent-context.json"])
            arc = ctx.get("narrativeArc")
            if not arc:
                failures.append("agent-context.json: no narrativeArc")
            else:
                titles = [c["title"] for c in arc["chapters"]]
                if titles[0] != "The Story of a Million Stars: a Complex Adaptive System":
                    failures.append(f"agent-context.json: chapter 01 title mismatch -> {titles[0]!r}")
                checks["narrativeArc"] += 1
        except Exception as e:
            failures.append(f"agent-context.json: does not parse: {e}")

    # --- 4. sitemap coverage --------------------------------------------
    if "/sitemap.xml" in page_bodies:
        sm = page_bodies["/sitemap.xml"]
        for needed in ("/cluster/", "/articles/"):
            if f"https://domij.info{needed}" not in sm:
                failures.append(f"sitemap.xml: missing {needed}")
            else:
                checks["sitemap"] += 1

    # --- 5. crawl every internal link -----------------------------------
    print("crawling internal links...")
    queue = collections.deque((r, "<seed>") for r in sorted(page_bodies))
    queued = set(page_bodies)
    bad_links = []
    while queue:
        route, src = queue.popleft()
        if is_external_subapp(route):
            check_route = f"{route}/" if route == "/HackerTube" else route
            try:
                status, _ = head_or_get(f"{BASE}{check_route}")
                if status != 200:
                    bad_links.append((src, route, f"status {status}"))
                else:
                    checks["subapp ok"] += 1
            except urllib.error.HTTPError as e:
                bad_links.append((src, route, f"HTTP {e.code}"))
            except Exception as e:
                bad_links.append((src, route, f"{type(e).__name__}: {e}"))
            continue

        extracted = []
        if is_atom_feed(route):
            text = page_bodies.get(route)
            if text is None:
                try:
                    status, body, headers = get(f"{BASE}{route}")
                    if status != 200:
                        bad_links.append((src, route, f"status {status}"))
                        continue
                    text = body.decode("utf-8", "replace")
                    page_bodies[route] = text
                    page_content_types[route] = get_header(headers, "Content-Type")
                    checks["feeds ok"] += 1
                except urllib.error.HTTPError as e:
                    bad_links.append((src, route, f"HTTP {e.code}"))
                    continue
                except Exception as e:
                    bad_links.append((src, route, f"{type(e).__name__}: {e}"))
                    continue
            extracted = extract_atom_links(route, text, BASE)
        elif route in page_bodies:
            if not is_html_response(route, page_content_types.get(route, "")):
                continue
            html_no_scripts = SCRIPT_BODY_RE.sub(r"\1\2", page_bodies[route])
            extracted = [(f"{BASE}{route}", raw) for raw in LINK_RE.findall(html_no_scripts)]
        elif is_non_html_path(route):
            try:
                status, _ = head_or_get(f"{BASE}{route}")
                if status != 200:
                    bad_links.append((src, route, f"status {status}"))
                else:
                    checks["crawled asset ok"] += 1
            except urllib.error.HTTPError as e:
                bad_links.append((src, route, f"HTTP {e.code}"))
            except Exception as e:
                bad_links.append((src, route, f"{type(e).__name__}: {e}"))
            continue
        else:
            try:
                status, body, headers = get(f"{BASE}{route}")
                if status != 200:
                    bad_links.append((src, route, f"status {status}"))
                    continue
                ct = get_header(headers, "Content-Type")
                checks["crawled ok"] += 1
                if not is_html_response(route, ct):
                    continue
                text = body.decode("utf-8", "replace")
                page_bodies[route] = text
                page_content_types[route] = ct
            except urllib.error.HTTPError as e:
                bad_links.append((src, route, f"HTTP {e.code}"))
                continue
            except Exception as e:
                bad_links.append((src, route, f"{type(e).__name__}: {e}"))
                continue
            html_no_scripts = SCRIPT_BODY_RE.sub(r"\1\2", text)
            extracted = [(f"{BASE}{route}", raw) for raw in LINK_RE.findall(html_no_scripts)]

        for link_base, raw in extracted:
            raw = html.unescape(raw).strip()
            if not raw or raw.lower().startswith(("mailto:", "data:", "javascript:", "tel:", "#", "//")):
                continue
            # Resolve against the page it was found on, so relative links
            # like "styles.css" inside /beta/ point at /beta/styles.css.
            absolute = urljoin(link_base, raw)
            u = urlparse(absolute)
            if u.scheme not in ("http", "https") or u.netloc not in allowed_hosts:
                continue
            target = u.path or "/"
            if target.startswith("/_next/"):
                continue
            if target not in queued:
                queued.add(target)
                queue.append((target, route))

    # verify no crawled or seeded HTML page has og:image/twitter:image="None"
    for route, text in sorted(page_bodies.items()):
        if not is_html_response(route, page_content_types.get(route, "")):
            continue
        if BAD_META_IMAGE_RE.search(text):
            failures.append(f"{route}: og:image or twitter:image has content='None'")
        elif "og:image" in text or "twitter:image" in text:
            checks["meta image ok"] += 1

    # --- 6. every referenced asset exists --------------------------------
    missing_assets = []
    asset_cache = {}
    for route, text in page_bodies.items():
        if not is_html_response(route, page_content_types.get(route, "")):
            continue
        for asset in set(ASSET_RE.findall(text)):
            if asset in asset_cache:
                status_or_err = asset_cache[asset]
            else:
                try:
                    status, _ = head_or_get(f"{BASE}{asset}")
                    status_or_err = status
                except urllib.error.HTTPError as e:
                    status_or_err = e.code
                except Exception as e:
                    status_or_err = str(e)
                asset_cache[asset] = status_or_err
            if status_or_err != 200:
                missing_assets.append((route, asset, status_or_err))
            else:
                checks["assets ok"] += 1

    for src, target, why in bad_links:
        failures.append(f"broken internal link: {src} -> {target} ({why})")
    for route, asset, code in missing_assets:
        failures.append(f"missing asset: {route} -> {asset} ({code})")

    # --- report -----------------------------------------------------------
    print("\nchecks passed:")
    for k in sorted(checks):
        print(f"  {checks[k]:5d}  {k}")

    if missing_assets:
        print(f"\nmissing assets ({len(missing_assets)}):")
        for route, asset, code in missing_assets[:20]:
            print(f"  {route} -> {asset}  ({code})")
    else:
        print("\nmissing assets: 0")

    if bad_links:
        print(f"\nbroken internal links ({len(bad_links)}):")
        for src, target, why in bad_links[:30]:
            print(f"  {src} -> {target}  ({why})")
    else:
        print("broken internal links: 0")

    if warnings:
        print(f"\nwarnings ({len(warnings)}):")
        for w in warnings[:20]:
            print("  -", w)

    if failures:
        print(f"\nFAILURES ({len(failures)}):")
        for f in failures[:40]:
            print("  -", f)
        sys.exit(1)

    print("\nall checks passed")
    sys.exit(0)


if __name__ == "__main__":
    main()
