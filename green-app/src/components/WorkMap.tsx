import { useMemo, useState } from "react";
import { ArrowDown, ArrowUpRight, Search } from "lucide-react";
import { WRITINGS_DATA, OPEN_PROJECTS } from "@/data/contextMapData";
import Landscape from "./Landscape";

const topics = [
  {
    id: "stars-and-gravity",
    title: ["Stars & gravity", "星辰与引力"],
    question: [
      "What can we learn from two black holes orbiting each other?",
      "从两颗相互绕转的黑洞中，我们能读出什么？",
    ],
  },
  {
    id: "realtime-decisions",
    title: ["Decisions", "选择与判断"],
    question: [
      "What can I decide in the time it takes a light to change?",
      "等红灯的工夫，我能做出怎样的判断？",
    ],
  },
  {
    id: "human-agency",
    title: ["Human agency", "人的自主性"],
    question: [
      "When does a tool give me more room to choose?",
      "工具在什么时候能让我有更多选择？",
    ],
  },
  {
    id: "working-together",
    title: ["Working together", "一起做事"],
    question: [
      "What can we see together that neither of us saw alone?",
      "我们一起看，能看见哪些独自看不见的东西？",
    ],
  },
];
const studies: [number, string, string, string][] = [
  [0, "/cluster/", "Globular clusters & LISA", "球状星团与 LISA"],
  [0, "/wormholes/", "Wormholes", "虫洞"],
  [0, "/newtonian-noise/", "Atmospheric Newtonian noise", "大气牛顿噪声"],
  [2, "/knowledge/", "The boundary of knowledge", "知识的边界"],
  [
    3,
    "/shared-knowledge/",
    "Two people, a wider horizon",
    "两个人，更宽的视野",
  ],
  [2, "/future-of-education/", "The future of education", "教育的未来"],
];
const pillars: Record<string, number> = {
  "collective-intelligence": 3,
  "organizational-intelligence": 3,
  "complex-adaptive-systems": 1,
  "decision-intelligence": 1,
  "ai-and-society": 2,
  "human-potential": 2,
  "human-ai-collaboration": 2,
};
const projects = new Map(OPEN_PROJECTS.map((p) => [p.localMirrorUrl, p]));
function catalogue(zh: boolean) {
  return [
    {
      topic: 2,
      url: zh ? "/letter/zh/" : "/letter/",
      title: zh ? "你好，新世界。" : "Hello, new world.",
      detail: zh ? "开场信" : "Opening letter",
      keywords: "2026",
    },
    ...studies.map(([topic, url, en, cn]) => ({
      topic,
      url,
      title: zh ? cn : en,
      detail: zh ? "互动探索" : "Interactive study",
      keywords: en + " " + cn,
    })),
    ...WRITINGS_DATA.map((w) => {
      const project = projects.get(w.localUrl);
      return {
        topic:
          w.id === "astrophysics-bbh-research" ? 0 : (pillars[w.pillar] ?? 3),
        url: w.localUrl,
        title: project?.name ?? w.title,
        detail: project?.category ?? w.date,
        keywords: w.date + " " + w.title + " " + w.summary,
      };
    }),
  ];
}
export default function WorkMap({ zh }: { zh: boolean }) {
  const [active, setActive] = useState(-1);
  const [query, setQuery] = useState("");
  const entries = useMemo(() => catalogue(zh), [zh]);
  const matches = useMemo(
    () =>
      entries.filter((item) =>
        (item.title + " " + item.detail + " " + item.keywords)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      ),
    [entries, query],
  );
  const groups = useMemo(
    () => topics.map((_, i) => matches.filter((m) => m.topic === i)),
    [matches],
  );
  const counts = groups.map((g) => g.length);
  const topic = topics[active];
  return (
    <section id="map" className="workMap">
      <div className="mapLandscape">
        <Landscape groups={groups} active={active} />
        <div className="paths">
          {topics.map((t, i) => (
            <button
              key={t.id}
              aria-controls="workIndex"
              aria-pressed={active === i}
              onClick={() => setActive(active === i ? -1 : i)}
            >
              <span>0{i + 1}</span>
              {t.title[+zh]}
              <small>{counts[i]}</small>
            </button>
          ))}
        </div>
      </div>
      <div id="workIndex" className="workIndex">
        <button
          className="allTopics"
          disabled={!topic}
          onClick={() => setActive(-1)}
        >
          {topic ? "← " : ""}
          {zh ? "全部主题" : "All topics"}
        </button>
        <h2>
          {topic
            ? topic.question[+zh]
            : zh
              ? "你在好奇什么？"
              : "What do you wonder about?"}
        </h2>
        {topic ? (
          <a className="topicLink" href={"#" + topic.id}>
            {zh ? "走进" : "Explore "}
            {topic.title[+zh]} <ArrowDown size={15} />
          </a>
        ) : (
          <p>
            {zh
              ? "选择一层山脊。每个点代表一篇文章、一个项目或一次互动探索。"
              : "Choose a ridge. Each point opens a piece of writing, a project or an interactive study."}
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
            .filter((m) => active === -1 || m.topic === active)
            .map((m) => (
              <a key={m.url} href={m.url}>
                <div>
                  <small>{m.detail}</small>
                  {m.title}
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
          <a href="/articles/">{zh ? "文章存档" : "Archive"} ↗</a>
        </nav>
      </div>
    </section>
  );
}
