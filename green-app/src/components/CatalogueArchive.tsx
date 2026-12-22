"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import {
  CATALOGUE,
  KINDS,
  STAGES,
  TERRITORIES,
  TerritoryId,
  entrySummary,
  entryTitle,
  searchText,
} from "@/data/catalogue";

// The archive lists everything the catalogue holds, including the older
// pages that are deliberately kept out of the sitemap. It is a reading
// index, not a second index of the web: the page is noindex, and the
// entries carry their own stage so a reader can tell a published essay
// from a proposal.
export default function CatalogueArchive() {
  const [zh, setZh] = useState(false);
  const [query, setQuery] = useState("");
  const [territory, setTerritory] = useState<TerritoryId | "all">("all");
  const [kind, setKind] = useState<string>("all");

  const q = query.trim().toLowerCase();
  const matches = useMemo(
    () =>
      CATALOGUE.filter((e) => {
        if (territory !== "all" && e.territory !== territory) return false;
        if (kind !== "all" && e.kind !== kind) return false;
        if (q && !searchText(e).includes(q)) return false;
        return true;
      }),
    [q, territory, kind],
  );

  const grouped = useMemo(
    () =>
      TERRITORIES.map((t) => ({
        territory: t,
        entries: matches.filter((e) => e.territory === t.id),
      })).filter((g) => g.entries.length > 0),
    [matches],
  );

  const kinds = useMemo(() => {
    const used = new Set(CATALOGUE.map((e) => e.kind));
    return (Object.keys(KINDS) as (keyof typeof KINDS)[]).filter((k) =>
      used.has(k),
    );
  }, []);

  return (
    <div className="archiveWrap" lang={zh ? "zh-CN" : "en-GB"}>
      <nav className="openingNav archiveNav">
        <a className="moniker" href="/">
          Domi Jin
        </a>
        <a href="/#map">{zh ? "地图" : "Map"}</a>
        <a href="/">{zh ? "首页" : "Home"}</a>
        <div className="languages">
          {["EN", "中文"].map((name, i) => (
            <button
              key={name}
              aria-pressed={+zh === i}
              onClick={() => setZh(!!i)}
            >
              {name}
            </button>
          ))}
        </div>
      </nav>

      <header className="archiveHead">
        <h1>
          {zh ? (
            <>
              可搜索的<i>存档</i>
            </>
          ) : (
            <>
              A searchable <i>archive</i>
            </>
          )}
        </h1>
        <p>
          {zh
            ? "本站的每一篇文章、每一次互动研究、每一个项目与每一页旧文，都列在这里，并标注了它所处的阶段。列在这里不代表已发表：工作草稿、拟议的方案与研究成果是分开的。"
            : "Every essay, interactive study, project and older page held on this site is listed here, with the stage it is at. Being listed is not the same as being published: working drafts, proposed protocols and research results are kept apart."}
        </p>
      </header>

      <div className="archiveControls">
        <label className="archiveSearch">
          <Search size={16} />
          <input
            id="archive-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              zh
                ? "搜索标题、主题、阶段…"
                : "Search titles, subjects, stages…"
            }
            aria-label={zh ? "搜索存档" : "Search the archive"}
          />
        </label>
        <label>
          <span>{zh ? "领域" : "Territory"}</span>
          <select
            id="archive-territory"
            value={territory}
            onChange={(e) =>
              setTerritory(e.target.value as TerritoryId | "all")
            }
          >
            <option value="all">{zh ? "全部" : "All"}</option>
            {TERRITORIES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.num} · {t.title[zh ? "zh" : "en"]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{zh ? "类型" : "Kind"}</span>
          <select
            id="archive-kind"
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="all">{zh ? "全部" : "All"}</option>
            {kinds.map((k) => (
              <option key={k} value={k}>
                {KINDS[k][zh ? "zh" : "en"]}
              </option>
            ))}
          </select>
        </label>
        <p className="archiveCount" aria-live="polite">
          {matches.length} {zh ? "项" : "entries"}
        </p>
      </div>

      {grouped.map((group) => (
        <section key={group.territory.id} className="archiveGroup">
          <div className="archiveGroupHead">
            <h2>
              <span>{group.territory.num}</span>
              {group.territory.title[zh ? "zh" : "en"]}
            </h2>
            <p>{group.territory.question[zh ? "zh" : "en"]}</p>
          </div>
          <ul className="archiveList">
            {group.entries.map((e) => (
              <li key={e.id}>
                <a
                  href={e.url}
                  {...(e.external
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                >
                  <div>
                    <small>
                      {KINDS[e.kind][zh ? "zh" : "en"]} ·{" "}
                      {STAGES[e.stage][zh ? "zh" : "en"]}
                      {e.date ? " · " + e.date : ""}
                      {!e.discoverability.index
                        ? " · " + (zh ? "不收录于索引" : "kept, not indexed")
                        : ""}
                    </small>
                    <span className="archiveTitle">{entryTitle(e, zh)}</span>
                    <span className="archiveSummary">
                      {entrySummary(e, zh)}
                    </span>
                  </div>
                  <ArrowUpRight size={16} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {!grouped.length && (
        <p className="archiveEmpty">
          {zh
            ? "没有匹配项。换个词，或清除筛选。"
            : "Nothing matched. Try another word, or clear the filters."}
        </p>
      )}
    </div>
  );
}
