import { useState } from "react";
import { Vector3 } from "three";
import { ArrowUpRight, RotateCw, Search } from "lucide-react";
import { WRITINGS_DATA, OPEN_PROJECTS } from "@/data/contextMapData";

const layers = [
  ["Writing", "文章"],
  ["Projects", "项目"],
  ["Interactive studies", "互动探索"],
];
const studies = [
  ["/cluster/", "Globular clusters", "球状星团"],
  ["/wormholes/", "Wormholes", "虫洞"],
  ["/newtonian-noise/", "Atmospheric Newtonian noise", "大气牛顿噪声"],
  ["/knowledge/", "The boundary of knowledge", "知识的边界"],
  ["/shared-knowledge/", "Two people, a wider horizon", "两个人，更宽的视野"],
  ["/future-of-education/", "The future of education", "教育的未来"],
];
const projects = new Map(OPEN_PROJECTS.map((p) => [p.localMirrorUrl, p]));
function catalogue(zh: boolean) {
  return [
    {
      url: zh ? "/letter/zh/" : "/letter/",
      title: zh ? "你好，新世界。" : "Hello, new world.",
      layer: 0,
      detail: zh ? "开场信" : "Opening letter",
      keywords: "2026 Hello, new world. 你好，新世界。",
    },
    ...WRITINGS_DATA.map((w) => {
      const project = projects.get(w.localUrl);
      return {
        url: w.localUrl,
        title: project?.name ?? w.title,
        layer: project ? 1 : 0,
        detail: project?.category ?? w.date,
        keywords: w.title + " " + w.date,
      };
    }),
    ...studies.map(([url, en, cn]) => ({
      url,
      title: zh ? cn : en,
      layer: 2,
      detail: zh ? "互动探索" : "Interactive study",
      keywords: en + " " + cn,
    })),
  ];
}

const up = new Vector3(0, 1, 0);
const tilt = new Vector3(1, 0, 0);
// Orthographic projection to SVG keeps every node a native link even without WebGL.
function project(angle: number, layer: number, rotation: number) {
  const point = new Vector3(185, (1 - layer) * 143, 0)
    .applyAxisAngle(up, angle + rotation)
    .applyAxisAngle(tilt, 0.32);
  return { x: 260 + point.x, y: 235 - point.y, z: point.z };
}

export default function WorkMap({ zh }: { zh: boolean }) {
  const [filter, setFilter] = useState(-1);
  const [query, setQuery] = useState("");
  const [rotation, setRotation] = useState(0);
  const [focus, setFocus] = useState("");
  const all = catalogue(zh);
  const matches = all.filter((item) =>
    (item.title + " " + item.detail + " " + item.keywords)
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const results = matches.filter(
    (item) => filter === -1 || item.layer === filter,
  );
  const selected = results.find((item) => item.url === focus);
  return (
    <section id="map" className="workMap">
      <div className="letterKicker">
        <span />
        {zh ? "站点地图" : "Site map"}
      </div>
      <h2>{zh ? "从哪儿开始？" : "Where shall we start?"}</h2>
      <div className="mapGrid">
        <div className="workPlot">
          <svg
            viewBox="0 0 520 470"
            aria-label={
              zh
                ? "按类型分层的作品链接"
                : "Work by type. Each point opens one piece."
            }
          >
            <path d="M260 25V445" stroke="#9bc5d9" strokeDasharray="2 5" />
            {layers.map((label, k) => {
              const group = matches.filter((item) => item.layer === k);
              const y = project(0, k, 0).y;
              const active = filter === -1 || filter === k;
              return (
                <g key={k} opacity={active ? 1 : 0.42}>
                  <ellipse
                    cx="260"
                    cy={y}
                    rx="185"
                    ry={185 * Math.sin(0.32)}
                    fill="#16ade0"
                    fillOpacity=".045"
                    stroke="#64afcf"
                  />
                  <a
                    href="#map"
                    onClick={(e) => {
                      e.preventDefault();
                      setFilter(filter === k ? -1 : k);
                    }}
                  >
                    <rect
                      x="152"
                      y={y - 18}
                      width="216"
                      height="36"
                      fill="transparent"
                    />
                    <text
                      x="260"
                      y={y + 6}
                      textAnchor="middle"
                      fill="#10486e"
                      fontSize="17"
                    >
                      {label[+zh]} · {group.length}
                    </text>
                  </a>
                  {active &&
                    group.map((item, i) => {
                      const p = project(
                        (2 * Math.PI * i) / group.length,
                        k,
                        rotation,
                      );
                      return (
                        <a
                          key={item.url}
                          href={item.url}
                          aria-label={item.title}
                          onFocus={() => setFocus(item.url)}
                          onMouseEnter={() => setFocus(item.url)}
                        >
                          <title>{item.title}</title>
                          <circle cx={p.x} cy={p.y} r="11" fill="transparent" />
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={focus === item.url ? 9 : 5 + p.z / 120}
                            fill={
                              focus === item.url
                                ? "#102e50"
                                : ["#147ebc", "#04abc3", "#2659a5"][k]
                            }
                            stroke="white"
                            strokeWidth="1.5"
                          />
                        </a>
                      );
                    })}
                </g>
              );
            })}
          </svg>
          <button
            className="rotate"
            onClick={() => setRotation((r) => r + 0.53)}
            aria-label={zh ? "旋转地图" : "Rotate map"}
          >
            <RotateCw size={17} />
          </button>
          <p>
            {selected ? (
              <a href={selected.url}>{selected.title} ↗</a>
            ) : zh ? (
              "每个点代表一件作品。选择层名筛选，点圆点打开。"
            ) : (
              "Each point opens a piece. Select a layer to filter."
            )}
          </p>
        </div>
        <div className="workIndex">
          <label>
            <Search size={18} />
            <input
              type="search"
              placeholder={zh ? "搜索标题或年份" : "Search by title or year"}
              aria-label={zh ? "搜索" : "Search work"}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="workTabs">
            {[["All", "全部"], ...layers].map((label, i) => (
              <button
                key={i}
                aria-pressed={filter === i - 1}
                onClick={() => setFilter(i - 1)}
              >
                {label[+zh]}
              </button>
            ))}
          </div>
          <div className="workRows">
            {results.map((item) => (
              <a
                key={item.url}
                href={item.url}
                onFocus={() => setFocus(item.url)}
                onMouseEnter={() => setFocus(item.url)}
                className={item.url === focus ? "chosen" : ""}
              >
                <div>
                  <small>{item.detail}</small>
                  {item.title}
                </div>
                <ArrowUpRight size={17} />
              </a>
            ))}
            {!results.length && (
              <button
                onClick={() => {
                  setFilter(-1);
                  setQuery("");
                }}
              >
                {zh ? "没有匹配项。显示全部" : "No matches. Show all"}
              </button>
            )}
          </div>
        </div>
      </div>
      <nav>
        <a href="#story">{zh ? "关于我" : "More about me"} ↓</a>
        <a href="/articles/">{zh ? "文章存档" : "Writing archive"} ↗</a>
        <a href="#letter">↑ {zh ? "回到开场信" : "Letter"}</a>
      </nav>
    </section>
  );
}
