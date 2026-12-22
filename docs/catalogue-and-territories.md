# The shared catalogue and the six territories

Recorded 22 December 2026. This note describes how the site decides what it
lists and where, and what each surface is allowed to claim. It is a working
description of the implementation, not a statement of results.

## The catalogue

`green-app/src/data/catalogue.ts` holds one list of everything the site
publishes: essays, interactive studies, live services, proposals, archives,
policy pages and older pages that are kept for the record. It is plain data
with no React imports, so both the site and the scripts under `scripts/` read
the same file.

Five surfaces are generated from it:

| Surface | Where | Built by |
| --- | --- | --- |
| Interactive map | `/` — the six ridges | `green-app/src/components/WorkMap.tsx` |
| Searchable archive | `/archive/` | `green-app/src/components/CatalogueArchive.tsx` |
| XML sitemap | `sitemap.xml` | `scripts/generate-discovery-files.mjs` |
| Agent text | `llms.txt`, `llms-full.txt` | `scripts/generate-discovery-files.mjs` |
| Structured profile | `agent-context.json` | `scripts/generate-discovery-files.mjs` |

`scripts/generate-discovery-files.mjs --check` fails when a published file has
drifted from the catalogue, and `green-app/tests/catalogue.test.mjs` runs that
check. The deployment script runs the generator before the export, so a
published sitemap cannot describe a set of pages the site no longer holds.

The generator preserves what a person wrote. `llms.txt` and `llms-full.txt`
keep their hand-written passages and gain a marked section; the catalogue
contributes only what is between the `<!-- catalogue:… -->` markers. The
sitemap keeps the `lastmod` date of every URL that is still published and
appends entries for new ones.

## The six territories

The four ridges the map used to draw are now six. They are an editorial
connection between bodies of work, not a claim that one model explains all of
them.

| # | Territory | 中文 | The question it carries |
| --- | --- | --- | --- |
| 01 | The universe | 宇宙 | What can we learn from two black holes orbiting each other? |
| 02 | Making decisions | 做决定 | What can I decide in the time it takes a light to change? |
| 03 | Learning | 学习 | What is still mine after the tutor closes the tab? |
| 04 | Human agency | 人的自主性 | When does a tool give me more room to choose? |
| 05 | Working together | 一起做事 | What can we see together that neither of us saw alone? |
| 06 | Things worth preserving | 值得保留的 | What should still be here in ten years? |

Each territory carries a question, a lede and a section on the page. The
older anchors `#stars-and-gravity` and `#realtime-decisions` are kept as
empty spans inside the sections that replaced them, so links made before the
rename still land in the right place.

## Stages

Every entry names the stage it is at, and the stage is the useful part: a
reader can tell a published essay from a working draft, a proposed protocol,
a design specification, a field beta, a live service, a proposal, an index, an
archive or a policy.

The vocabulary is deliberately flat. Nothing in it says a proposal works, and
no stage implies a measured result. Where a figure is invented — the SOAR
Finance case study is the clearest case — the entry and the page both say so.

## Discoverability flags are independent

Each entry carries six flags, and they are decided separately:

- `map` — drawn as a point on a ridge.
- `archive` — listed in the searchable archive.
- `sitemap` — offered to a crawler.
- `llms` — mentioned in `llms.txt` or `llms-full.txt`.
- `agent` — carried in `agent-context.json`.
- `index` — the page itself may be indexed.

Two invariants hold and are checked by the test suite. Anything in the
sitemap is indexable, because offering a `noindex` URL to a crawler
contradicts itself. Anything marked `index: false` is either absent from the
sitemap or absent from the crawler-facing files, so a reader and a crawler are
never told different things about the same page.

The archive and the project portfolio are deliberately kept out of the index
while staying on the map and in the archive. The PSA Archive carries its
rights status with it, including the films whose licensing has not been
confirmed.

## What is left out, on purpose

- The unlisted SOAR articles under `articles/soar/`. They were deliberately
  unlisted in earlier commits and stay that way.
- The memorial pages under `lovingmemory/`. They are not part of the
  professional map.
- `projects.domij.info`, `radio.domij.info`, `social-contract.domij.info`,
  `lsst.domij.info` and `future.domij.info`: retired, unreachable or
  unresolvable.
- The error page, the template and the design exercise under `docs/`.
- The alumni community page, which is not the author's to surface.

The test suite asserts that none of these appear in `sitemap.xml`,
`llms.txt`, `llms-full.txt` or `agent-context.json`.

## The SOAR Finance case study

`/projects/soar-finance/` is a public description of a working prototype: a
monthly donation reconciliation that matches a payments export against a
deposit export, puts the check-date question to a reviewer, freezes the
practice workbook on approval, and records an external staging result by
hand.

Everything on that page is synthetic. The references, dates, amounts, donors
and the practice itself are invented for the demonstration, and the page says
so in the same words as the catalogue entry. No private data, credential,
account detail or internal repository is shown. The live application at
`https://soar.domij.info/` opens at a sign-in page; that destination is
listed as reachable but is not offered as a page to index, because it is one.
