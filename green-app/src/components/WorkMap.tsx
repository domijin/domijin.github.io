import { useMemo, useState } from "react";
import { ArrowDown, ArrowUpRight, Search } from "lucide-react";
import {
  CATALOGUE,
  KINDS,
  STAGES,
  TERRITORIES,
  CatalogueEntry,
  entrySummary,
  entryTitle,
  entryHref,
  searchText,
} from "@/data/catalogue";
import { track } from "@/lib/analytics";
import Landscape from "./Landscape";

// The map is drawn from the shared catalogue, so a page added there appears
// here, in the archive and in the machine-readable files without a second
// edit. Placement on the map and search visibility are separate decisions:
// an entry can sit on a ridge and still be left out of the sitemap.
const MAPPED = CATALOGUE.filter((e) => e.discoverability.map);

function label(e: CatalogueEntry, zh: boolean): string {
  return `${KINDS[e.kind][zh ? "zh" : "en"]} · ${STAGES[e.stage][zh ? "zh" : "en"]}`;
}

export default function WorkMap({ zh }: { zh: boolean }) {
  const [active, setActive] = useState(-1);
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const matches = useMemo(
    () => (q ? MAPPED.filter((e) => searchText(e).includes(q)) : MAPPED),
    [q],
  );
  const groups = useMemo(
    () => TERRITORIES.map((t) =>
      matches.filter((m) => m.territory === t.id).map((m) => ({
        url: entryHref(m, zh),
        title: entryTitle(m, zh),
      })),
    ),
    [matches, zh],
  );
  const counts = groups.map((g) => g.length);
  const territory = active >= 0 ? TERRITORIES[active] : null;

  return (
    <section id="map" tabIndex={-1} aria-label={zh ? "地图" : "Map"} className="mapAnchor">
      <div className="workMap">
      <div className="mapLandscape">
        <Landscape groups={groups} active={active} />
        <div
          className="paths"
          style={{
            gridTemplateRows: `repeat(${TERRITORIES.length}, 1fr)`,
          }}
        >
          {TERRITORIES.map((t, i) => (
            <button
              key={t.id}
              aria-controls="workIndex"
              aria-pressed={active === i}
              onClick={() => {
                if (active !== i) {
                  track("work_map_interact", {
                    action: "select_territory",
                    node_type: "territory",
                    node_slug: t.id,
                  });
                }
                setActive(active === i ? -1 : i);
              }}
            >
              <span>{t.num}</span>
              {t.title[zh ? "zh" : "en"]}
              <small>{counts[i]}</small>
            </button>
          ))}
        </div>
      </div>
      <div id="workIndex" className="workIndex">
        <button
          className="allTopics"
          disabled={!territory}
          onClick={() => setActive(-1)}
        >
          {territory ? "← " : ""}
          {zh ? "全部领域" : "All territories"}
        </button>
        <h2>
          {territory
            ? territory.question[zh ? "zh" : "en"]
            : zh
              ? "你在好奇什么？"
              : "What do you wonder about?"}
        </h2>
        {territory ? (
          <>
            <p className="workLede">{territory.lede[zh ? "zh" : "en"]}</p>
            <a className="topicLink" href={"#" + territory.id}>
              {zh ? "走进" : "Explore "}
              {territory.title[zh ? "zh" : "en"]} <ArrowDown size={15} />
            </a>
          </>
        ) : (
          <p>
            {zh
              ? "选一条山脊，看看沿途的文章、项目和互动研究。"
              : "Choose a ridge to browse the writing, projects and interactive studies along it."}
          </p>
        )}
        <label>
          <Search size={16} />
          <input
            type="search"
            value={query}
            placeholder={zh ? "搜索作品" : "Search the work"}
            aria-label={zh ? "搜索作品" : "Search the work"}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(-1);
            }}
          />
        </label>
        <div className="workRows" key={active + query}>
          {matches
            .filter((m) => active === -1 || m.territory === TERRITORIES[active].id)
            .map((m) => (
              <a
                key={m.id}
                href={entryHref(m, zh)}
                title={entrySummary(m, zh)}
                onClick={() =>
                  track("work_map_interact", {
                    action: "open_work",
                    node_type: m.kind,
                    node_slug: m.id,
                  })
                }
                {...(m.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                <div>
                  <small>
                    {label(m, zh)}
                    {m.date ? " · " + m.date : ""}
                    {m.titleZh && zh ? " · 中文" : ""}
                  </small>
                  {entryTitle(m, zh)}
                </div>
                <ArrowUpRight size={16} />
              </a>
            ))}
          {!(active < 0 ? matches.length : counts[active]) && (
            <button
              onClick={() => {
                setActive(-1);
                setQuery("");
              }}
            >
              {zh ? "没有匹配项，显示全部" : "No matches. Show all"}
            </button>
          )}
        </div>
        <nav>
          <a href="#letter">↑ {zh ? "开场信" : "Letter"}</a>
          <a href="#story">{zh ? "关于我" : "About me"} ↓</a>
          <a href={zh ? "/archive/?lang=zh" : "/archive/"}>{zh ? "可搜索存档" : "Searchable archive"} ↗</a>
        </nav>
      </div>
      </div>
    </section>
  );
}
