#!/usr/bin/env python3
"""Read-only GA4 weekly digest for domij.info.

Builds GA4 Data API runReport request bodies (filtered to hostName domij.info
and www.domij.info), writes each to a 0600 temporary file, and invokes the local
ga4.py tool via `uv run` with read-only OAuth scope.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
from typing import Any

DEFAULT_GA4_TOOL = Path("~/.config/domij-ga4/ga4.py")
ALLOWED_HOSTS = ["domij.info", "www.domij.info"]
CUSTOM_EVENTS = [
    "article_read",
    "attribution_click",
    "profile_click",
    "contact_click",
    "reader_path_next",
    "wormhole_figure_interact",
    "cluster_figure_interact",
    "knowledge_map_interact",
    "knowledge_model_mode",
    "machine_file_link_click",
]

RELATIVE_DATE_RE = re.compile(r"^(?:today|yesterday|\d+daysAgo)$")
ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def validate_ga_date(value: str, flag_name: str) -> str:
    """Validate YYYY-MM-DD calendar date or GA relative date expression."""
    if RELATIVE_DATE_RE.match(value):
        return value
    if ISO_DATE_RE.match(value):
        try:
            dt.date.fromisoformat(value)
        except ValueError as exc:
            raise SystemExit(f"Invalid {flag_name} date {value!r}: {exc}") from None
        return value
    raise SystemExit(
        f"Invalid {flag_name} value {value!r}. Expected YYYY-MM-DD, 'today', 'yesterday', or '<N>daysAgo'."
    )


def host_filter_expr() -> dict[str, Any]:
    return {
        "filter": {
            "fieldName": "hostName",
            "inListFilter": {"values": ALLOWED_HOSTS},
        }
    }


def event_in_list_filter(events: list[str]) -> dict[str, Any]:
    return {
        "andGroup": {
            "expressions": [
                host_filter_expr(),
                {
                    "filter": {
                        "fieldName": "eventName",
                        "inListFilter": {"values": events},
                    }
                },
            ]
        }
    }


def event_exact_filter(event_name: str) -> dict[str, Any]:
    return {
        "andGroup": {
            "expressions": [
                host_filter_expr(),
                {
                    "filter": {
                        "fieldName": "eventName",
                        "stringFilter": {
                            "matchType": "EXACT",
                            "value": event_name,
                        },
                    }
                },
            ]
        }
    }


def build_report_specs(start_date: str, end_date: str) -> list[dict[str, Any]]:
    date_ranges = [{"startDate": start_date, "endDate": end_date}]
    return [
        {
            "id": "daily_traffic",
            "title": "Daily traffic (domij.info / www.domij.info)",
            "kind": "core",
            "body": {
                "dateRanges": date_ranges,
                "dimensions": [{"name": "date"}],
                "metrics": [
                    {"name": "sessions"},
                    {"name": "engagedSessions"},
                    {"name": "activeUsers"},
                ],
                "dimensionFilter": host_filter_expr(),
                "orderBys": [{"dimension": {"dimensionName": "date"}}],
            },
        },
        {
            "id": "custom_events",
            "title": "Custom events (10 taxonomy events)",
            "kind": "core",
            "body": {
                "dateRanges": date_ranges,
                "dimensions": [{"name": "eventName"}],
                "metrics": [{"name": "eventCount"}],
                "dimensionFilter": event_in_list_filter(CUSTOM_EVENTS),
                "orderBys": [{"metric": {"metricName": "eventCount"}, "desc": True}],
            },
        },
        {
            "id": "top_pages",
            "title": "Top pages by views",
            "kind": "core",
            "body": {
                "dateRanges": date_ranges,
                "dimensions": [{"name": "pagePath"}],
                "metrics": [
                    {"name": "screenPageViews"},
                    {"name": "sessions"},
                ],
                "dimensionFilter": host_filter_expr(),
                "orderBys": [{"metric": {"metricName": "screenPageViews"}, "desc": True}],
                "limit": 20,
            },
        },
        {
            "id": "article_read_by_slug",
            "title": "Breakdown: article_read by article_slug",
            "kind": "breakdown",
            "body": {
                "dateRanges": date_ranges,
                "dimensions": [{"name": "customEvent:article_slug"}],
                "metrics": [{"name": "eventCount"}],
                "dimensionFilter": event_exact_filter("article_read"),
                "orderBys": [{"metric": {"metricName": "eventCount"}, "desc": True}],
                "limit": 20,
            },
        },
        {
            "id": "article_read_by_bucket",
            "title": "Breakdown: article_read by engaged_bucket",
            "kind": "breakdown",
            "body": {
                "dateRanges": date_ranges,
                "dimensions": [{"name": "customEvent:engaged_bucket"}],
                "metrics": [{"name": "eventCount"}],
                "dimensionFilter": event_exact_filter("article_read"),
                "orderBys": [{"metric": {"metricName": "eventCount"}, "desc": True}],
                "limit": 10,
            },
        },
        {
            "id": "profile_click_by_destination",
            "title": "Breakdown: profile_click by destination",
            "kind": "breakdown",
            "body": {
                "dateRanges": date_ranges,
                "dimensions": [{"name": "customEvent:destination"}],
                "metrics": [{"name": "eventCount"}],
                "dimensionFilter": event_exact_filter("profile_click"),
                "orderBys": [{"metric": {"metricName": "eventCount"}, "desc": True}],
                "limit": 10,
            },
        },
        {
            "id": "attribution_click_by_domain",
            "title": "Breakdown: attribution_click by link_domain",
            "kind": "breakdown",
            "body": {
                "dateRanges": date_ranges,
                "dimensions": [{"name": "linkDomain"}],
                "metrics": [{"name": "eventCount"}],
                "dimensionFilter": event_exact_filter("attribution_click"),
                "orderBys": [{"metric": {"metricName": "eventCount"}, "desc": True}],
                "limit": 15,
            },
        },
        {
            "id": "machine_file_link_click_by_file",
            "title": "Breakdown: machine_file_link_click by file",
            "kind": "breakdown",
            "body": {
                "dateRanges": date_ranges,
                "dimensions": [{"name": "customEvent:file"}],
                "metrics": [{"name": "eventCount"}],
                "dimensionFilter": event_exact_filter("machine_file_link_click"),
                "orderBys": [{"metric": {"metricName": "eventCount"}, "desc": True}],
                "limit": 10,
            },
        },
        {
            "id": "reader_path_next_by_slug",
            "title": "Breakdown: reader_path_next by from_slug and to_slug",
            "kind": "breakdown",
            "body": {
                "dateRanges": date_ranges,
                "dimensions": [
                    {"name": "customEvent:from_slug"},
                    {"name": "customEvent:to_slug"},
                ],
                "metrics": [{"name": "eventCount"}],
                "dimensionFilter": event_exact_filter("reader_path_next"),
                "orderBys": [{"metric": {"metricName": "eventCount"}, "desc": True}],
                "limit": 20,
            },
        },
        {
            "id": "knowledge_model_mode_by_outcome",
            "title": "Breakdown: knowledge_model_mode by mode and outcome",
            "kind": "breakdown",
            "body": {
                "dateRanges": date_ranges,
                "dimensions": [
                    {"name": "customEvent:mode"},
                    {"name": "customEvent:outcome"},
                ],
                "metrics": [{"name": "eventCount"}],
                "dimensionFilter": event_exact_filter("knowledge_model_mode"),
                "orderBys": [{"metric": {"metricName": "eventCount"}, "desc": True}],
                "limit": 20,
            },
        },
    ]


def is_unknown_dimension_error(stderr_text: str) -> bool:
    lower = stderr_text.lower()
    if "http 400" not in lower:
        return False
    return any(
        needle in lower
        for needle in (
            "not a valid dimension",
            "unknown dimension",
            "invalid dimension",
            "did not match any valid",
        )
    )


REPORT_TIMEOUT_S = 120


def run_ga4_report(tool_path: Path, body: dict[str, Any]) -> tuple[int, str, str]:
    fd, tmp_name = tempfile.mkstemp(prefix="ga4-report-", suffix=".json")
    tmp_path = Path(tmp_name)
    try:
        os.fchmod(fd, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as handle:
            json.dump(body, handle, indent=2)
            handle.write("\n")
        try:
            proc = subprocess.run(
                ["uv", "run", str(tool_path), "report", str(tmp_path)],
                capture_output=True,
                text=True,
                check=False,
                timeout=REPORT_TIMEOUT_S,
            )
        except FileNotFoundError as exc:
            raise SystemExit(f"Required executable not found: {exc.filename}") from None
        except subprocess.TimeoutExpired:
            return 124, "", (
                f"GA4 tool did not finish within {REPORT_TIMEOUT_S} s "
                "(it may be waiting for re-authorisation; run it directly to check)."
            )
        return proc.returncode, proc.stdout, proc.stderr
    finally:
        tmp_path.unlink(missing_ok=True)


def extract_rows(payload: dict[str, Any]) -> tuple[list[str], list[str], list[list[str]]]:
    dim_headers = [h.get("name", "") for h in payload.get("dimensionHeaders", [])]
    met_headers = [h.get("name", "") for h in payload.get("metricHeaders", [])]
    rows: list[list[str]] = []
    for row in payload.get("rows", []) or []:
        dims = [v.get("value", "") for v in row.get("dimensionValues", [])]
        mets = [v.get("value", "") for v in row.get("metricValues", [])]
        rows.append(dims + mets)
    return dim_headers, met_headers, rows


def format_table(headers: list[str], rows: list[list[str]]) -> str:
    if not rows:
        return "  (no rows)"
    widths = [len(h) for h in headers]
    for row in rows:
        for i, cell in enumerate(row):
            if i < len(widths):
                widths[i] = max(widths[i], len(cell))
            else:
                widths.append(len(cell))
    lines = [
        "  " + "  ".join(h.ljust(widths[i]) for i, h in enumerate(headers)),
        "  " + "  ".join("-" * widths[i] for i in range(len(headers))),
    ]
    for row in rows:
        lines.append("  " + "  ".join(cell.ljust(widths[i]) for i, cell in enumerate(row)))
    return "\n".join(lines)


def format_date_cell(raw: str) -> str:
    if len(raw) == 8 and raw.isdigit():
        return f"{raw[:4]}-{raw[4:6]}-{raw[6:8]}"
    return raw


def parse_args(argv: list[str]) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Fetch a read-only GA4 weekly digest for domij.info."
    )
    parser.add_argument(
        "--start",
        default="7daysAgo",
        help="GA4 startDate (YYYY-MM-DD, today, yesterday, or <N>daysAgo; default: 7daysAgo)",
    )
    parser.add_argument(
        "--end",
        default="yesterday",
        help="GA4 endDate (YYYY-MM-DD, today, yesterday, or <N>daysAgo; default: yesterday)",
    )
    parser.add_argument(
        "--ga4-tool",
        default=str(DEFAULT_GA4_TOOL),
        help=f"Path to ga4.py helper (default: {DEFAULT_GA4_TOOL})",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        dest="json_output",
        help="Print raw structured JSON results instead of plain-text tables.",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Print the runReport request bodies without calling the GA4 tool.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv if argv is not None else sys.argv[1:])
    start_date = validate_ga_date(args.start, "--start")
    end_date = validate_ga_date(args.end, "--end")
    specs = build_report_specs(start_date, end_date)

    if args.dry_run:
        dry_payload = {
            "dateRange": {"startDate": start_date, "endDate": end_date},
            "hostFilter": ALLOWED_HOSTS,
            "reports": [{"id": s["id"], "title": s["title"], "body": s["body"]} for s in specs],
        }
        print(json.dumps(dry_payload, indent=2, ensure_ascii=False))
        return 0

    tool_path = Path(args.ga4_tool).expanduser()
    if not tool_path.is_file():
        print(f"GA4 helper not found: {tool_path}", file=sys.stderr)
        return 1

    results: list[dict[str, Any]] = []
    for spec in specs:
        rc, stdout, stderr = run_ga4_report(tool_path, spec["body"])
        if rc != 0:
            err_msg = stderr.strip() or stdout.strip() or f"exit code {rc}"
            if spec["kind"] == "breakdown" and is_unknown_dimension_error(err_msg):
                results.append(
                    {
                        "id": spec["id"],
                        "title": spec["title"],
                        "kind": spec["kind"],
                        "status": "not_registered",
                        "note": "custom dimension not registered yet",
                    }
                )
                continue
            print(f"Report {spec['id']!r} failed: {err_msg}", file=sys.stderr)
            return rc if rc != 0 else 1

        try:
            payload = json.loads(stdout)
        except json.JSONDecodeError as exc:
            print(f"Report {spec['id']!r} returned invalid JSON: {exc}", file=sys.stderr)
            return 1

        results.append(
            {
                "id": spec["id"],
                "title": spec["title"],
                "kind": spec["kind"],
                "status": "ok",
                "response": payload,
            }
        )

    if args.json_output:
        output = {
            "dateRange": {"startDate": start_date, "endDate": end_date},
            "hostFilter": ALLOWED_HOSTS,
            "reports": results,
        }
        print(json.dumps(output, indent=2, ensure_ascii=False))
        return 0

    print(f"GA4 weekly digest for domij.info ({start_date} .. {end_date})")
    print(f"Host filter: {', '.join(ALLOWED_HOSTS)}")
    for item in results:
        print(f"\n=== {item['title']} ===")
        if item["status"] != "ok":
            print(f"  {item['note']}")
            continue
        dim_headers, met_headers, rows = extract_rows(item["response"])
        if item["id"] == "daily_traffic":
            rows = [[format_date_cell(r[0]), *r[1:]] for r in rows]
        print(format_table(dim_headers + met_headers, rows))
        response = item["response"]
        total = response.get("rowCount")
        if isinstance(total, (int, str)) and str(total).isdigit() and int(total) > len(rows):
            print(f"  (showing {len(rows)} of {total} rows)")
        if (response.get("metadata") or {}).get("subjectToThresholding"):
            print("  (GA4 applied thresholding: low counts may be withheld)")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
