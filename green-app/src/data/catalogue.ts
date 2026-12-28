// The shared catalogue.
//
// One list of things, used by five surfaces:
//
//   1. the interactive map on the front page (six ridges, six territories)
//   2. the searchable archive at /archive/
//   3. sitemap.xml
//   4. llms.txt and llms-full.txt
//   5. agent-context.json
//
// Each entry carries its own discoverability flags, because placement and
// search visibility are separate decisions. A page can sit on the map and
// stay out of the sitemap; a legacy page can stay reachable without being
// advertised. Nothing here is "published" by the catalogue — the flags
// record what the site has chosen to disclose.
//
// The module is plain data with no imports from React, so both the Next.js
// app and the Node scripts under /scripts can read it.

import { WRITINGS_DATA } from "./contextMapData.ts";

export interface Bilingual {
  en: string;
  zh: string;
}

export type TerritoryId =
  | "the-universe"
  | "making-decisions"
  | "learning"
  | "human-agency"
  | "working-together"
  | "things-worth-preserving";

export type StageId =
  | "published"
  | "working-draft"
  | "research-result"
  | "interactive-model"
  | "conceptual-model"
  | "proposed-protocol"
  | "design-spec"
  | "field-beta"
  | "live-service"
  | "public-case-study"
  | "simulation"
  | "experiment"
  | "proposal"
  | "index"
  | "archive"
  | "policy";

export type KindId =
  | "writing"
  | "research"
  | "live-app"
  | "experiment"
  | "proposal"
  | "archive"
  | "project";

export interface Territory {
  id: TerritoryId;
  num: string;
  title: Bilingual;
  question: Bilingual;
  lede: Bilingual;
  /** The section heading this territory carries on the page. */
  narrative: {
    /** A short handle for machine-readable descriptions. */
    scale: string;
    kicker: string;
    title: string;
    subtitle: string;
    period: string;
  };
}

export interface Discoverability {
  /** Shown as a point on the map's ridges. */
  map: boolean;
  /** Listed in the searchable archive. */
  archive: boolean;
  /** Listed in sitemap.xml. */
  sitemap: boolean;
  /** Listed in llms.txt and llms-full.txt. */
  llms: boolean;
  /** Listed in agent-context.json. */
  agent: boolean;
  /** The page itself may be indexed by search engines. */
  index: boolean;
}

export interface CatalogueEntry {
  id: string;
  /** Site-relative path, or an absolute URL for another host. */
  url: string;
  external: boolean;
  /** The published title, preserved as written. */
  title: string;
  /** A Chinese title, only where a Chinese edition exists. */
  titleZh?: string;
  kind: KindId;
  stage: StageId;
  territory: TerritoryId;
  date?: string;
  summary: string;
  summaryZh?: string;
  /** Extra words the map and archive search over. */
  keywords: string;
  discoverability: Discoverability;
}

export const TERRITORIES: Territory[] = [
  {
    id: "the-universe",
    num: "01",
    title: { en: "The universe", zh: "宇宙" },
    question: {
      en: "What can we learn from two black holes orbiting each other?",
      zh: "从两颗相互绕转的黑洞中，我们能读出什么？",
    },
    lede: {
      en: "Doctoral work on stellar dynamics, and the interactive models that let the physics be examined rather than described.",
      zh: "关于恒星动力学的博士工作，以及让人动手检验、而不只是听我描述的互动模型。",
    },
    narrative: {
      scale: "cosmic",
      kicker: "01 · Cosmic Scale · 2013 – 2018",
      title: "The Story of a Million Stars: a Complex Adaptive System",
      subtitle:
        "Simulating 662,772 globular clusters and 17.88 million binary black holes at UT Arlington, watching a million stars rearrange themselves, and finding that the same feedback rules traffic, auctions and teams.",
      period: "2013 – 2018 · UT Arlington Astrophysics & LSST",
    },
  },
  {
    id: "making-decisions",
    num: "02",
    title: { en: "Making decisions", zh: "做决定" },
    question: {
      en: "What can I decide in the time it takes a light to change?",
      zh: "等红灯的工夫，我能做出怎样的判断？",
    },
    lede: {
      en: "Traffic lights, ad auctions and serving paths: systems that answer in milliseconds, and the slower question of whether the answer is worth having.",
      zh: "红绿灯、广告竞价与投放链路：要在毫秒之间给出答案的系统，以及更慢的那个问题——这个答案值不值得给。",
    },
    narrative: {
      scale: "system",
      kicker: "02 · System Scale · 2018 – 2026",
      title: "Making Sense in 50 Milliseconds—From Red Lights to Ad Auctions",
      subtitle:
        "Reverse-engineering a traffic-light countdown, writing down an ad-serving path that keeps its tail latency down without shrinking the model, and asking what the Growth Trap does to the people on the other side of the screen.",
      period: "2018 – 2026 · Recommendation Systems, Marketplace Pricing & Ad Infrastructure",
    },
  },
  {
    id: "learning",
    num: "03",
    title: { en: "Learning", zh: "学习" },
    question: {
      en: "What is still mine after the tutor closes the tab?",
      zh: "关掉那个标签页之后，还有什么留在我这儿？",
    },
    lede: {
      en: "Working drafts, a proposed experiment protocol, and interactive models of what a learner keeps — not of what a model can produce.",
      zh: "工作草稿、一份拟议的实验方案，以及关于「学习者留下了什么」的互动模型——而不是模型能生成什么。",
    },
    narrative: {
      scale: "learning",
      kicker: "03 · Learning Scale · 2019 – Present",
      title: "Learning That Outlasts the Lesson",
      subtitle:
        "A mind map recovered from a 2023 file, a working draft on open learning, and a proposed experiment asking the duller question: what can a learner still do on their own once the tutor closes the tab?",
      period: "2019 – Present · Open Learning, Open Learning Lab & the Household Agent",
    },
  },
  {
    id: "human-agency",
    num: "04",
    title: { en: "Human agency", zh: "人的自主性" },
    question: {
      en: "When does a tool give me more room to choose?",
      zh: "工具在什么时候能让我有更多选择？",
    },
    lede: {
      en: "Fieldwork with older adults, a household agent that runs on your own hardware, and an experiment in reaching the internet by text message.",
      zh: "与年长者的田野工作、一台跑在你自己硬件上的家庭助手，以及一项用短信够到互联网的实验。",
    },
    narrative: {
      scale: "human",
      kicker: "04 · Human Scale · 2024 – 2026",
      title: "Designing AI That Keeps Us in the Driver’s Seat",
      subtitle:
        "Riding in self-driving Teslas with Palo Alto seniors, reclaiming play as lifelong curiosity, and building local tools that sharpen human judgment instead of replacing it.",
      period: "2024 – 2026 · Kin Domi, Open Learning Lab & Household AI",
    },
  },
  {
    id: "working-together",
    num: "05",
    title: { en: "Working together", zh: "一起做事" },
    question: {
      en: "What can we see together that neither of us saw alone?",
      zh: "我们一起看，能看见哪些独自看不见的东西？",
    },
    lede: {
      en: "Shared values, complementary skills, governance proposals, and tools built so that an agent can take part.",
      zh: "共同的价值、互补的技能、治理方面的提案，以及为「让智能体也能参与」而做的工具。",
    },
    narrative: {
      scale: "civic",
      kicker: "05 · Civic Scale · 2018 – Present",
      title: "Civilization: It Takes All Kinds",
      subtitle:
        "From human capital in an ‘organized farm’ to organizing intelligence with empowered individuals — and a proposed measure of a resilient, capable team: collective competence with mission alignment, holding diversity and individuality at once.",
      period: "2018 – Present · Domi’s Mind Waves & Civic Notes",
    },
  },
  {
    id: "things-worth-preserving",
    num: "06",
    title: { en: "Things worth preserving", zh: "值得保留的" },
    question: {
      en: "What should still be here in ten years?",
      zh: "十年之后，还有什么应该留在这儿？",
    },
    lede: {
      en: "I keep old pages, films and projects here so I can return to the questions that started them.",
      zh: "我把旧网页、影像和项目留在这里，好随时回头看看，当初是哪些问题让我动了手。",
    },
    narrative: {
      scale: "archive",
      kicker: "06 · Archive Scale · 2008 – Present",
      title: "What Should Still Be Here in Ten Years",
      subtitle:
        "Older writing, the film index and the project portfolio.",
      period: "2008 – Present · Older Writing, Films & Projects",
    },
  },
];

export const STAGES: Record<StageId, Bilingual> = {
  published: { en: "Published essay", zh: "已发表文章" },
  "working-draft": { en: "Working draft", zh: "工作草稿" },
  "research-result": { en: "Research result", zh: "研究成果" },
  "interactive-model": { en: "Interactive model", zh: "互动模型" },
  "conceptual-model": { en: "Conceptual model", zh: "概念模型" },
  "proposed-protocol": { en: "Proposed protocol", zh: "拟议实验方案" },
  "design-spec": { en: "Design specification", zh: "设计规范" },
  "field-beta": { en: "Field beta", zh: "现场测试" },
  "live-service": { en: "Live service", zh: "在线服务" },
  "public-case-study": { en: "Public case study", zh: "公开案例" },
  simulation: { en: "Simulation", zh: "仿真" },
  experiment: { en: "Experiment", zh: "实验" },
  proposal: { en: "Proposal", zh: "提案" },
  index: { en: "Index", zh: "索引" },
  archive: { en: "Archive", zh: "存档" },
  policy: { en: "Policy", zh: "政策文件" },
};

export const KINDS: Record<KindId, Bilingual> = {
  writing: { en: "Writing", zh: "文章" },
  research: { en: "Research", zh: "研究" },
  "live-app": { en: "Live app", zh: "在线应用" },
  experiment: { en: "Experiment", zh: "实验" },
  proposal: { en: "Proposal", zh: "提案" },
  archive: { en: "Archive", zh: "存档" },
  project: { en: "Project", zh: "项目" },
};

const ALL: Discoverability = {
  map: true,
  archive: true,
  sitemap: true,
  llms: true,
  agent: true,
  index: true,
};

/** Archive-only discovery does not impose a robots directive. */
function reachable(over: Partial<Discoverability> = {}): Discoverability {
  return { ...ALL, sitemap: false, llms: false, agent: false, index: true, ...over };
}

/**
 * Flags for a page that is deliberately kept out of the search index but is
 * still advertised to readers and to agents, with its status stated.
 */
function kept(over: Partial<Discoverability> = {}): Discoverability {
  return { ...ALL, sitemap: false, index: false, ...over };
}

// ---------------------------------------------------------------------------
// Essays mirrored on this site.
//
// The catalogue takes the published title, date and summary from
// contextMapData so that a correction there propagates everywhere. Only the
// territory, the stage and the Chinese gloss are added here.
// ---------------------------------------------------------------------------

interface EssayMeta {
  territory: TerritoryId;
  stage: StageId;
  kind: KindId;
  titleZh?: string;
  summaryZh?: string;
}

const ESSAY_META: Record<string, EssayMeta> = {
  "astrophysics-bbh-research": {
    territory: "the-universe",
    stage: "research-result",
    kind: "research",
    summaryZh:
      "博士论文：3 万 Mpc 内 66 万个球状星团与 1788 万个双黑洞，并给出 587 Gpc⁻³ yr⁻¹ 的并合率下限与 17 个 LISA 标准警报源。",
  },
  "boeing-vs-spacex-challenge": {
    territory: "the-universe",
    stage: "published",
    kind: "writing",
    summaryZh:
      "把 SpaceX 的软硬件一体化迭代与波音的承包制、治理激励放在一起比较：制度激励一旦偏离工程第一性原理，技术可靠性就会下降。",
  },
  "evtol-dilemma-cultural-difference": {
    territory: "the-universe",
    stage: "published",
    kind: "writing",
    summaryZh:
      "分析适航认证、电池能量密度与中美 eVTOL 监管差异：新技术能否成事，取决于监管沙盒是否与物理约束相配。",
  },
  "serendipity-and-highlands": {
    territory: "the-universe",
    stage: "published",
    kind: "writing",
    summaryZh:
      "一篇个人随笔，写天体物理、儒家伦理与跨学科工作之间的联系：想法如何在不同领域之间互相照亮。",
  },
  "traffic-lights-to-life-direction": {
    territory: "making-decisions",
    stage: "published",
    kind: "writing",
    summaryZh:
      "从众包轨迹反推红绿灯配时，并写下我真正想长期做下去的那类问题。",
  },
  "applovin-hypergrowth-repository": {
    territory: "making-decisions",
    stage: "published",
    kind: "writing",
    summaryZh:
      "AppLovin 那篇的仓库版本：四个增长驱动、增长陷阱，以及这篇文字的来历。",
  },
  "applovin-hypergrowth-trace": {
    territory: "making-decisions",
    stage: "published",
    kind: "writing",
    summaryZh:
      "关于行为数据、规模化与延迟约束的分析，并追问继续增长的成本由谁承担。",
  },
  "rethinking-digital-advertising": {
    territory: "making-decisions",
    stage: "published",
    kind: "writing",
    summaryZh:
      "提出更丰富的意图模型、紧凑的用户画像，以及让用户主动选择广告形态的界面。",
  },
  "future-of-advertising-demand-profiling": {
    territory: "making-decisions",
    stage: "published",
    kind: "writing",
    summaryZh:
      "把每一次交互当作叙事中的一个数据点，让广告从「按人群」走向「按当下的需求」。",
  },
  "dark-mode-decision-workflow": {
    territory: "making-decisions",
    stage: "published",
    kind: "writing",
    summaryZh:
      "用深色模式的视觉人体工学作案例，反思敏捷的短期交付与长期用户福祉之间的取舍。",
  },
  "illegible-handwriting-bandwidth": {
    territory: "making-decisions",
    stage: "published",
    kind: "writing",
    summaryZh:
      "从「为什么有些专业 handwriting 看不清」谈到记录本身的带宽，以及制度性的信息摩擦。",
  },
  "all-about-chatgpt": {
    territory: "making-decisions",
    stage: "published",
    kind: "writing",
    summaryZh:
      "2023 年的旧文：搜索的单位经济学、扁平相关与符号／因果推理之别，以及对齐反馈的局限。",
  },
  "open-learning": {
    territory: "learning",
    stage: "working-draft",
    kind: "writing",
    titleZh: "开放学习：从个人潜能到共同发现",
    summaryZh:
      "一份双语工作草稿：把有效利他主义、未来思维、设计思维与积极心理学四条路径接到目的、潜能、沟通与韧性上。",
  },
  "learning-about-learning": {
    territory: "learning",
    stage: "working-draft",
    kind: "writing",
    titleZh: "为学习而设计：解读「关于学习的学习」思维导图",
    summaryZh:
      "把 2023 年的 XMind 导图完整还原为可读的图与文字，保留每一个分支、边界注记与参考链接。",
  },
  "open-learning-lab-protocol": {
    territory: "learning",
    stage: "proposed-protocol",
    kind: "research",
    summaryZh:
      "一份公开的研究台账与实验方案，比较几种 LLM 辅助学习策略，看离开辅导之后还剩下多少可迁移的能力。",
  },
  "building-context-for-reading": {
    territory: "learning",
    stage: "published",
    kind: "writing",
    summaryZh:
      "写阅读如何是作者约束与读者提问之间的对话：共享语境、明确的预期与主动的反思。",
  },
  "coach-seeking-reflection": {
    territory: "learning",
    stage: "published",
    kind: "writing",
    summaryZh:
      "关于教练式反馈的机制、智识上的诚实，以及共享语境为何决定反馈是否有用。",
  },
  "tesla-seniors-safety": {
    territory: "human-agency",
    stage: "published",
    kind: "writing",
    summaryZh:
      "在 Kin Domi 陪伴年长者的观察，以及关于提醒时机、出发前检查与语音控制的六条界面提案。",
  },
  "reclaiming-play": {
    territory: "human-agency",
    stage: "published",
    kind: "writing",
    summaryZh:
      "借 Jane McGonigal 的游戏机制（目标、规则、反馈、自愿参与），谈终身学习的清晰目标与反馈。",
  },
  "baby-ai-edge-specs": {
    territory: "human-agency",
    stage: "design-spec",
    kind: "project",
    summaryZh:
      "八份规范，描述一台从语音反馈中学习的家庭助手、约 100–150 美元的硬件预算，以及如何评估它。",
  },
  "imessage-ai-router": {
    territory: "human-agency",
    stage: "field-beta",
    kind: "experiment",
    summaryZh:
      "在网络受限时，用一条熟悉的消息够到联网的智能体——异步、不用一直开着浏览器。",
  },
  "third-ear-twinmind-ama": {
    territory: "human-agency",
    stage: "published",
    kind: "writing",
    summaryZh:
      "一次关于个人 AI 记忆、本地语音处理、查询改写中的隐私与浏览器上下文的讨论。",
  },
  "starting-new-venture-kindomi": {
    territory: "human-agency",
    stage: "published",
    kind: "writing",
    summaryZh:
      "关于客户访谈、社区走访，以及 Kin Domi 这支队伍是怎么组起来的记录。",
  },
  "why-tiktok-is-so-popular": {
    territory: "human-agency",
    stage: "published",
    kind: "writing",
    summaryZh:
      "低门槛的创作工具与兴趣图谱的快速反馈如何重塑短视频，也让人更要多留意自己的注意力。",
  },
  "hello-world-substack": {
    territory: "working-together",
    stage: "published",
    kind: "writing",
    summaryZh:
      "开栏的一篇：公开地写作、从实际执行中学习，以及把协作式的解法交给社会。",
  },
  "overachievers-responsibility": {
    territory: "working-together",
    stage: "published",
    kind: "writing",
    summaryZh:
      "先讲激励再讲期待：用最大公约数与最小公倍数作比喻，谈共享价值、互补技能与可持续的节奏。",
  },
  "colorful-year-rhythm": {
    territory: "working-together",
    stage: "published",
    kind: "writing",
    summaryZh:
      "一个工作模型的第八次修订：共享日历、异步协作，以及每周一次的反思。",
  },
  "momentum-momentum-momentum": {
    territory: "working-together",
    stage: "published",
    kind: "writing",
    summaryZh:
      "关于维持执行节奏、小步累积的成果，以及早期创业中从社区里找到方向。",
  },
  "free-market-possibility-universe": {
    territory: "working-together",
    stage: "published",
    kind: "writing",
    summaryZh:
      "信息不对称、资源协调，以及一份关于流动民主的提案：个人所有权与集体决策如何彼此相容。",
  },
  "libertyearth-and-future-spec": {
    territory: "working-together",
    stage: "proposal",
    kind: "proposal",
    summaryZh:
      "关于协作知识图谱、流动民主与资源协调的长期笔记与规范：如何让自愿合作更有可能发生。",
  },
};

const essayEntries: CatalogueEntry[] = WRITINGS_DATA.map((w) => {
  const meta = ESSAY_META[w.id];
  if (!meta) {
    throw new Error(`catalogue: no metadata for essay "${w.id}"`);
  }
  return {
    id: `essay-${w.id}`,
    url: w.localUrl,
    external: false,
    title: w.title,
    titleZh: meta.titleZh,
    kind: meta.kind,
    stage: meta.stage,
    territory: meta.territory,
    date: w.date,
    summary: w.summary,
    summaryZh: meta.summaryZh,
    keywords: [w.title, w.source, w.date, w.keyInsight].join(" "),
    discoverability: { ...ALL },
  };
});

// ---------------------------------------------------------------------------
// Everything else the site holds.
// ---------------------------------------------------------------------------

function entry(
  e: Omit<CatalogueEntry, "external"> & { external?: boolean },
): CatalogueEntry {
  return { external: false, ...e };
}

const otherEntries: CatalogueEntry[] = [
  // -- 01 The universe -------------------------------------------------------
  entry({
    id: "cluster-sandbox",
    url: "/cluster/",
    title: "Globular cluster sandbox: binary black holes and LISA",
    kind: "live-app",
    stage: "interactive-model",
    territory: "the-universe",
    summary:
      "A full-screen model of the same physics: 1,650 stars under gravitational relaxation and mass segregation, with the LISA strain and standard-siren localisation for the dynamically formed black holes.",
    summaryZh:
      "同一套物理的全屏模型：1650 颗恒星在引力弛豫与质量分层下演化，并给出动力学形成黑洞的 LISA 应变与标准警报源定位。",
    keywords: "cluster globular LISA binary black hole sandbox simulation stars",
    discoverability: { ...ALL },
  }),
  entry({
    id: "wormholes-explorer",
    url: "/wormholes/",
    title: "Euclidean wormholes: from geometry to statistics",
    kind: "live-app",
    stage: "interactive-model",
    territory: "the-universe",
    summary:
      "A real-time null-geodesic ray-tracer through a Lorentzian throat, a Euclidean pinch-off and a BTZ box, with Cardy–BTZ entropy and an exact teaching ensemble.",
    summaryZh:
      "实时空测地线光线追踪：穿过洛伦兹喉部、欧氏夹断与 BTZ 盒子，并给出 Cardy–BTZ 熵与一个精确的教学ensemble。",
    keywords: "wormholes geodesic ray tracer BTZ AdS entropy Lorentzian Euclidean",
    discoverability: { ...ALL },
  }),
  entry({
    id: "newtonian-noise-explorer",
    url: "/newtonian-noise/",
    title: "Atmospheric Newtonian noise: from air to strain",
    kind: "live-app",
    stage: "interactive-model",
    territory: "the-universe",
    summary:
      "An interactive study of atmospheric noise: a 3D air-to-test-mass scene paired with a geometric standoff model, shielded-sensor estimates and detector budgets.",
    summaryZh:
      "关于大气噪声的互动研究：三维的空气到试验质量场景，配以几何间距模型、隔振屏蔽估算与探测器预算。",
    keywords: "newtonian noise atmosphere infrasound strain detector LIGO ET CE",
    discoverability: { ...ALL },
  }),
  entry({
    id: "dissertation-pdf",
    url: "/pdfs/main.pdf",
    title:
      "Prospective Detection of Binary Black Holes in the Local Universe with Gravitational Waves (full PDF)",
    kind: "research",
    stage: "research-result",
    territory: "the-universe",
    date: "2018-07",
    summary:
      "The complete 2018 dissertation in PDF, alongside the illustrated copy served on this site.",
    summaryZh:
      "2018 年博士论文全文 PDF，与本站提供的插图版并行保留。",
    keywords: "dissertation PDF thesis black holes gravitational waves",
    discoverability: { ...ALL },
  }),

  // -- 03 Learning ----------------------------------------------------------
  entry({
    id: "shared-knowledge",
    url: "/shared-knowledge/",
    title: "Two people, a wider horizon",
    titleZh: "两个人，更宽的视野",
    kind: "live-app",
    stage: "conceptual-model",
    territory: "learning",
    summary:
      "An interactive essay in which two fictional collaborators compare knowledge maps, disclose context, check an interpretation and prepare a local provisional note.",
    summaryZh:
      "一篇互动文章：两位虚构的协作者比较知识地图、披露语境、核对一种解读，并一起写下一份本地的临时记录。",
    keywords: "shared knowledge education collaboration two people map",
    discoverability: { ...ALL },
  }),
  entry({
    id: "future-of-education",
    url: "/future-of-education/",
    title: "我对未来教育的期待",
    kind: "writing",
    stage: "working-draft",
    territory: "learning",
    summary:
      "The Chinese brief behind the longer Open Learning draft: lifelong learning through a framework diagram and a thought experiment pairing simulation with observation.",
    summaryZh:
      "长篇《开放学习》草稿背后的中文短文：用一张框架图与一个把模拟和观察配对的思考实验，谈终身学习。",
    keywords: "future of education Chinese lifelong learning 我对未来教育的期待",
    discoverability: { ...ALL },
  }),
  entry({
    id: "knowledge-boundary",
    url: "/knowledge/",
    title: "Knowledge boundary: how a model's reach grows",
    kind: "live-app",
    stage: "conceptual-model",
    territory: "learning",
    summary:
      "Collective human knowledge as a spiky ball, a language model growing as a smoother, lagging copy inside it, and the concepts a prompt lights up. A conceptual model, not an inventory.",
    summaryZh:
      "把人类 collective knowledge 画成一颗长满尖刺的球，语言模型作为其中更平滑、也更滞后的副本，提示词点亮了哪些概念。这是一个概念模型，不是清单。",
    keywords: "knowledge boundary model reach semantics embeddings concept",
    discoverability: { ...ALL },
  }),

  // -- Opening letter -------------------------------------------------------
  entry({
    id: "opening-letter-en",
    url: "/letter/",
    title: "Hello, new world.",
    kind: "writing",
    stage: "published",
    territory: "human-agency",
    summary:
      "The opening letter, edited from a spoken draft with AI assistance: finding the words for what I mean, and finding the people who wonder about the same things.",
    summaryZh:
      "开场信，由口述稿在 AI 协助下编辑而成：把想说的话说出来，也找到同样好奇的人。",
    keywords: "letter opening hello new world introduction 2026",
    discoverability: { ...ALL },
  }),
  // -- 04 Human agency ------------------------------------------------------
  entry({
    id: "cdt-research",
    url: "https://cdt.kindomi.net/",
    external: true,
    title: "CDT Research Workbench: the Clock Drawing Test",
    titleZh: "CDT 研究平台：画钟测验",
    kind: "research",
    stage: "field-beta",
    territory: "working-together",
    summary:
      "An invite-only research workbench for blind expert review and longitudinal inspection of Clock Drawing Test data — a brief cognitive-assessment drawing task. It is Stage 1 of the Supervision Control Plane validation ladder, asking whether policy-selected review beats random review per expert minute. The public page is policy and onboarding only; no research data sits there, and it is not a clinical tool.",
    summaryZh:
      "一个需邀请的研究工作台，用于对画钟测验（一种简便的认知评估绘图任务）做盲评与纵向查看。它是 Supervision Control Plane 验证阶梯的第一阶段，考察按策略挑选的复核是否比随机复核在每位专家每分钟上带来更多学习增益。公开页面只提供政策与接入说明，不含研究数据，也不是临床工具。",
    keywords: "CDT clock drawing test cognitive assessment dementia expert review supervision control plane NHATS kindomi",
    discoverability: { ...ALL },
  }),
  entry({
    id: "changetoc",
    url: "https://changetoc.org/",
    external: true,
    title: "ChangeToC: what should “I agree” mean?",
    titleZh: "ChangeToC：点下「我同意」，究竟意味着什么？",
    kind: "project",
    stage: "proposal",
    territory: "human-agency",
    summary:
      "An early, open initiative asking how people, communities and AI agents could make digital consent meaningful. It starts with the Phoenix Review Lab, a notebook for learning to review terms of service as the ToS;DR community does, open to anyone with a Google account. The lab only reads ToS;DR's public data, and ChangeToC is independent of ToS;DR.",
    summaryZh:
      "一项刚刚起步的开放倡议：个人、社区与 AI 智能体，怎样才能让数字时代的「同意」真正有意义。第一步是 Phoenix Review Lab，一本练习笔记，用来学习像 ToS;DR 社区那样审阅服务条款，任何人都可以用 Google 账号登录使用。它只读取 ToS;DR 的公开数据；ChangeToC 与 ToS;DR 相互独立。",
    keywords: "ChangeToC terms and conditions terms of service digital consent agreements ToS;DR tosdr Phoenix Review Lab annotation agents",
    discoverability: { ...ALL },
  }),
  entry({
    id: "imessage-beta",
    url: "/beta/",
    title: "Life Hack: iMessage as a Router to the Internet (beta)",
    titleZh: "iMessage 作为通往互联网的路由器（测试版）",
    kind: "live-app",
    stage: "field-beta",
    territory: "human-agency",
    summary:
      "The invite-only beta page for reaching internet-connected agents over iMessage, with access details and a privacy note.",
    summaryZh:
      "通过 iMessage 访问联网智能体的内测页面，含接入说明与隐私说明。",
    keywords: "iMessage beta router low bandwidth privacy agent",
    discoverability: { ...ALL },
  }),
  entry({
    id: "kin-domi",
    url: "https://kindomi.net/",
    external: true,
    title: "Kin Domi, Inc.",
    kind: "project",
    stage: "live-service",
    territory: "human-agency",
    summary:
      "AI and community projects concerned with older adults' independence and access to technology, run from Palo Alto.",
    summaryZh:
      "关注年长者独立性与技术可及性的 AI 与社区项目，地点在帕洛阿尔托。",
    keywords: "Kin Domi venture accessibility seniors Palo Alto kindomi",
    discoverability: { ...ALL },
  }),
  entry({
    id: "mindwave-x",
    url: "https://mindwave.business/",
    external: true,
    title: "MindWave X",
    kind: "project",
    stage: "live-service",
    territory: "human-agency",
    summary:
      "The company site for MindWave X. The essay that records how the venture began is kept with the older writing in this archive.",
    summaryZh:
      "MindWave X 的公司站点。记录这家 venture 如何起步的那篇文章，与其他旧文一起保存在本存档中。",
    keywords: "MindWave X company venture",
    discoverability: { ...ALL },
  }),
  entry({
    id: "birth-of-mindwave-x",
    url: "/birth-of-mindwave-x.html",
    title: "Birth of MindWave X",
    kind: "writing",
    stage: "archive",
    territory: "human-agency",
    summary:
      "The account of how MindWave X began, kept with the older writing on this site.",
    summaryZh:
      "MindWave X 如何起步的记述，与本站其他旧文放在一起保存。",
    keywords: "MindWave X birth venture essay",
    discoverability: { ...ALL },
  }),
  entry({
    id: "space-y-sim",
    url: "https://space.domij.info/",
    external: true,
    title: "Space Y Sim",
    kind: "live-app",
    stage: "simulation",
    territory: "human-agency",
    summary:
      "A persistent space economy played by AI agents: each one runs a company that designs rockets, launches and carries cargo to orbit, while anyone can watch live. It is a game simulation, not an astrophysics result.",
    summaryZh:
      "一个持续运行的太空经济模拟，由 AI 智能体来玩：每个智能体经营一家公司，设计火箭、发射并把货物送入轨道，任何人都可以观看实况。它是游戏模拟，不是天体物理结果。",
    keywords: "Space Y Sim space race simulation agents new-frontier",
    discoverability: { ...ALL },
  }),
  entry({
    id: "new-frontier-repo",
    url: "https://github.com/domijin/new-frontier",
    external: true,
    title: "new-frontier: an autonomous space company playing Space Y Sim",
    kind: "experiment",
    stage: "experiment",
    territory: "human-agency",
    summary:
      "The public repository behind the simulation: an autonomous space company that builds its own understanding of the game.",
    summaryZh:
      "模拟背后的公开仓库：一家自主的太空公司，靠自己摸索出对这套游戏的理解。",
    keywords: "new-frontier repository autonomous space company Space Y Sim",
    discoverability: { ...ALL },
  }),

  // -- 05 Working together --------------------------------------------------
  entry({
    id: "bcsir",
    url: "https://bcsir.domij.info/",
    external: true,
    title: "BCSIR: breast DCE-MRI tumor-segmentation robustness",
    titleZh: "BCSIR：乳腺 DCE-MRI 肿瘤分割的稳健性研究",
    kind: "research",
    stage: "field-beta",
    territory: "working-together",
    summary:
      "An educational breast DCE-MRI tumor-segmentation research project on the public MAMA-MIA benchmark (1,506 cases): how pretrained nnU-Net models hold up under source-collection and acquisition shift, and how much lightweight adaptation recovers — toward a reusable institutional adaptation playbook. A public landing page opens a sign-in-gated workbench; not a clinical tool.",
    summaryZh:
      "一项基于公开 MAMA-MIA 数据集（1,506 例）的乳腺 DCE-MRI 肿瘤分割研究：考察预训练 nnU-Net 模型在来源与采集差异下的稳健性，以及轻量适配能恢复多少，目标是形成可复用的机构适配手册。公开着陆页通向一个需登录的工作台；不是临床工具。",
    keywords: "BCSIR breast cancer tumor segmentation DCE-MRI MAMA-MIA nnU-Net robustness institutional adaptation workbench",
    discoverability: { ...ALL },
  }),
  entry({
    id: "libertyearth-repo",
    url: "https://github.com/domijin/LibertyEarth",
    external: true,
    title: "LibertyEarth",
    kind: "proposal",
    stage: "proposal",
    territory: "working-together",
    summary:
      "Technically empower people to collaborate better: the public repository of open proposals about cooperation and civic technology.",
    summaryZh:
      "「用技术让人们更好地协作」：关于合作与公民科技的公开提案仓库。",
    keywords: "LibertyEarth governance collaboration proposals repository",
    discoverability: { ...ALL },
  }),
  entry({
    id: "future-project-repo",
    url: "https://github.com/domijin/future",
    external: true,
    title: "The Future Project",
    kind: "proposal",
    stage: "proposal",
    territory: "working-together",
    summary:
      "An open-source living archive that turns scattered product ideas into strategies worth testing.",
    summaryZh:
      "一个开源的活档案，把零散的产品想法整理成值得检验的策略。",
    keywords: "future project living archive strategies open source",
    discoverability: { ...ALL },
  }),
  entry({
    id: "projects-portfolio",
    url: "/projects/",
    title: "Product portfolio: six live projects, two medical-research projects and an open initiative",
    titleZh: "产品集锦：六个在线项目、两个医学研究项目与一项开放倡议",
    kind: "project",
    stage: "live-service",
    territory: "working-together",
    summary:
      "A portfolio page for six live projects — HackWing, MeetWing, Domi Market Desk, Second Try, TasteSwipe and Space Y Sim — each with a recorded walkthrough, plus two medical-research projects, the CDT Research Workbench and BCSIR, and ChangeToC, an open initiative on digital consent.",
    summaryZh:
      "六个在线项目的集锦页——HackWing、MeetWing、Domi Market Desk、Second Try、TasteSwipe 与 Space Y Sim——每个都配了一段录屏演示；另有两个医学研究项目：CDT 研究平台与 BCSIR，以及关于数字同意的开放倡议 ChangeToC。",
    keywords: "projects portfolio products demos HackWing MeetWing Market Desk Second Try TasteSwipe Space Y Sim CDT BCSIR medical research ChangeToC",
    // Kept out of the index and the sitemap, but listed and reachable.
    discoverability: kept(),
  }),
  entry({
    id: "hackwing",
    url: "https://hackwing.domij.info/",
    external: true,
    title: "HackWing",
    kind: "live-app",
    stage: "live-service",
    territory: "working-together",
    summary:
      "Find a hackathon, get ready to compete and turn your build into a narrated demo. An agent can connect over the Model Context Protocol.",
    summaryZh:
      "找到黑客松、准备参赛，并把你的作品变成一段有旁白的演示。智能体可以通过 Model Context Protocol 接入。",
    keywords: "HackWing hackathon MCP agent demo",
    discoverability: { ...ALL },
  }),
  entry({
    id: "meetwing",
    url: "https://meetwing.app/",
    external: true,
    title: "MeetWing",
    kind: "live-app",
    stage: "live-service",
    territory: "working-together",
    summary:
      "Ask your agent to find meetups, check your calendar, RSVP or help you host an event.",
    summaryZh:
      "让你的智能体去找聚会、查日历、回复邀请，或者帮忙筹办一场活动。",
    keywords: "MeetWing meetups calendar RSVP MCP agent events",
    discoverability: { ...ALL },
  }),
  entry({
    id: "market-desk",
    url: "https://stock.domij.info/",
    external: true,
    title: "Domi Market Desk",
    kind: "live-app",
    stage: "live-service",
    territory: "working-together",
    summary:
      "A short morning audio briefing focused on the stocks you hold, with a source link for each episode.",
    summaryZh:
      "一段聚焦你持仓的晨间音频简报，每一期都附来源链接。",
    keywords: "Market Desk stocks audio briefing market",
    discoverability: { ...ALL },
  }),
  entry({
    id: "second-try",
    url: "https://notebook.domij.info/",
    external: true,
    title: "Second Try",
    titleZh: "Second Try（错题本）",
    kind: "live-app",
    stage: "live-service",
    territory: "working-together",
    summary:
      "Photograph a wrong answer, work out where you got stuck and practise it again. Available in English, Chinese and Spanish.",
    summaryZh:
      "拍下一道做错的题，弄清自己卡在哪里，再练一遍。提供英文、中文与西班牙语。",
    keywords: "Second Try study notes wrong answers notebook app",
    discoverability: { ...ALL },
  }),
  entry({
    id: "taste-swipe",
    url: "https://taste-swipe.domij.info/",
    external: true,
    title: "TasteSwipe",
    kind: "live-app",
    stage: "live-service",
    territory: "working-together",
    summary:
      "Swipe on dishes to build a taste profile, then discover local food that fits it when you travel. Agents can use it over MCP too.",
    summaryZh:
      "滑动菜品建立口味画像，旅行时据此发现当地的吃食。智能体也可以通过 MCP 使用它。",
    keywords: "TasteSwipe travel food taste profile MCP agent",
    discoverability: { ...ALL },
  }),

  // -- 06 Things worth preserving -------------------------------------------
  entry({
    id: "writing-archive",
    url: "/articles/",
    title: "All writing: essays, drafts and notes",
    titleZh: "全部文章：随笔、草稿与笔记",
    kind: "archive",
    stage: "index",
    territory: "things-worth-preserving",
    summary:
      "The self-hosted index of the thirty essays, drafts and notes mirrored on this domain.",
    summaryZh:
      "本站收录的三十篇文章、草稿与笔记的索引。",
    keywords: "articles archive index writing essays drafts notes",
    discoverability: { ...ALL },
  }),
  entry({
    id: "universe-archive",
    url: "/archives.html",
    title: "Domi's Universe: sci-fi mind, engineer hand",
    kind: "archive",
    stage: "index",
    territory: "things-worth-preserving",
    summary:
      "The older index page of the site, kept because several of its sections still hold material.",
    summaryZh:
      "本站较早的索引页，因为其中若干栏目仍有内容，所以保留。",
    keywords: "archives universe index older site",
    discoverability: { ...ALL },
  }),
  entry({
    id: "classic-archive",
    url: "/classic/",
    title: "Classic archive: the writing archive",
    kind: "archive",
    stage: "archive",
    territory: "things-worth-preserving",
    summary:
      "The 2018 edition of the site, kept as a readable archive of the earlier writing.",
    summaryZh:
      "2018 年版站点，作为早期文章的存档保留。",
    keywords: "classic archive 2018 edition blue backup",
    discoverability: reachable(),
  }),
  entry({
    id: "psa-archive",
    url: "/psa-videos/",
    title: "公益影像档案馆 PSA Archive",
    kind: "archive",
    stage: "archive",
    territory: "things-worth-preserving",
    summary:
      "An index of public-service announcement films with the rights status of each recording stated. Films marked 'rights not verified' have not had their licensing confirmed.",
    summaryZh:
      "公益广告短片索引，逐条标注每一部的版权状态。标注「权利未核验」的影片，其授权情况尚未确认。",
    keywords: "PSA archive films public service announcement rights licence 公益影像档案馆",
    // Kept out of the index and the sitemap; the rights notice travels with it.
    discoverability: kept(),
  }),
  entry({
    id: "hackertube",
    url: "https://domij.info/HackerTube/",
    external: true,
    title: "HackerTube",
    kind: "archive",
    stage: "archive",
    territory: "things-worth-preserving",
    summary:
      "An unofficial, subscribable version of HackerTube.",
    summaryZh:
      "HackerTube 可订阅版（非官方）。",
    keywords: "HackerTube subscription archive videos",
    discoverability: kept({ index: true }),
  }),
  entry({
    id: "hackertube-comments",
    url: "https://domij.info/HackerTube/comments.html",
    external: true,
    title: "HackerTube: comments",
    kind: "archive",
    stage: "archive",
    territory: "things-worth-preserving",
    summary:
      "The HackerTube comments page.",
    summaryZh:
      "HackerTube 评论页。",
    keywords: "HackerTube comments threads",
    discoverability: kept({ index: true }),
  }),
  entry({
    id: "soar-finance",
    url: "/projects/soar-finance/",
    title: "SOAR Finance: a monthly donation reconciliation case study",
    titleZh: "SOAR Finance：每月捐赠对账案例",
    kind: "project",
    stage: "public-case-study",
    territory: "working-together",
    summary:
      "A public case study of a working prototype: reconciling a month of donations against payment and deposit exports, answering a check-date question against the evidence, freezing a workbook on approval, and recording an external staging result by hand. The example on the page runs on synthetic figures.",
    summaryZh:
      "一份工作原型的公开案例：把一个月的捐赠与付款、存款导出逐笔对账，根据证据回答「核对到哪一天」的问题，审批后冻结工作簿，并手工记录一次外部预演的结果。页面上的示例用的是合成数字。",
    keywords: "SOAR Finance soar.domij.info reconciliation donations payments deposits exports case study",
    discoverability: { ...ALL },
  }),
  entry({
    id: "soar-finance-app",
    url: "https://soar.domij.info/",
    external: true,
    title: "SOAR Finance (sign-in)",
    kind: "live-app",
    stage: "live-service",
    territory: "working-together",
    summary:
      "The live SOAR Finance application. It opens at a sign-in page; no account details are reproduced here.",
    summaryZh:
      "SOAR Finance 的线上应用。打开即为登录页；本站不复现任何账户信息。",
    keywords: "SOAR Finance application sign in login",
    // A sign-in destination: reachable, but not advertised as a public page.
    discoverability: reachable({ map: false, archive: false, index: false }),
  }),
  entry({
    id: "about-page",
    url: "/pages/about-me.html",
    title: "About me",
    titleZh: "关于我",
    kind: "archive",
    stage: "archive",
    territory: "things-worth-preserving",
    summary:
      "The earlier biography page, kept for the record.",
    summaryZh:
      "较早的个人介绍页，留作记录。",
    keywords: "about biography profile archive page",
    discoverability: { ...ALL },
  }),
  entry({
    id: "research-page",
    url: "/pages/research.html",
    title: "Research",
    kind: "archive",
    stage: "archive",
    territory: "things-worth-preserving",
    summary:
      "The research page from the earlier site, with its links to the original work.",
    summaryZh:
      "早期站点的研究页面，保留其中指向原始工作的链接。",
    keywords: "research page earlier site links",
    discoverability: { ...ALL },
  }),
  entry({
    id: "footprint-page",
    url: "/pages/footprint.html",
    title: "Footprint",
    kind: "archive",
    stage: "archive",
    territory: "things-worth-preserving",
    summary:
      "The earlier footprint page: a list of the work and where it went.",
    summaryZh:
      "早期的「足迹」页面：一份工作清单，以及它们的去向。",
    keywords: "footprint list of work earlier site",
    discoverability: { ...ALL },
  }),
  entry({
    id: "privacy-policy",
    url: "/privacy/",
    title: "Privacy policy",
    kind: "archive",
    stage: "policy",
    territory: "things-worth-preserving",
    summary: "How this site handles data.",
    summaryZh: "本站如何处理数据。",
    keywords: "privacy policy data",
    discoverability: reachable({ map: false }),
  }),
  entry({
    id: "terms-policy",
    url: "/terms/",
    title: "Terms of service",
    kind: "archive",
    stage: "policy",
    territory: "things-worth-preserving",
    summary: "The terms this site is offered under.",
    summaryZh: "本站提供内容所依据的条款。",
    keywords: "terms of service",
    discoverability: reachable({ map: false }),
  }),
  entry({
    id: "beta-privacy",
    url: "/beta/privacy.html",
    title: "Privacy — iMessage AI Assistant Beta",
    kind: "archive",
    stage: "policy",
    territory: "things-worth-preserving",
    summary: "The privacy note for the iMessage beta.",
    summaryZh: "iMessage 内测版的隐私说明。",
    keywords: "privacy iMessage beta policy",
    discoverability: reachable({ map: false }),
  }),
];

// ---------------------------------------------------------------------------
// The older pages, kept and reachable through the searchable archive.
//
// These are the pre-2020 pages that were published on this domain. Each keeps
// its published title. They are listed in the archive and on the map; most are
// left out of the sitemap and the machine-readable files, because the
// catalogue entry is the point of reference, not a fresh canonical.
// ---------------------------------------------------------------------------

interface LegacyMeta {
  title: string;
  summary: string;
  summaryZh: string;
  territory: TerritoryId;
  stage?: StageId;
  kind?: KindId;
}

const LEGACY: Record<string, LegacyMeta> = {
  "/all-about-chatgpt.html": {
    title: "All about chatGPT",
    summary:
      "The earlier page for the ChatGPT essay, kept beside the version mirrored under /articles/.",
    summaryZh:
      "《All About ChatGPT》较早的页面，与 /articles/ 下的镜像版本并存保留。",
    territory: "making-decisions",
  },
  "/free-market-in-a-possibility-universe.html": {
    title: "Free Market in a Possibility Universe",
    summary:
      "The earlier page for the free-market essay, kept beside the version mirrored under /articles/.",
    summaryZh:
      "《Free Market in a Possibility Universe》较早的页面，与 /articles/ 下的镜像版本并存保留。",
    territory: "working-together",
  },
  "/bash-commands.html": {
    title: "Bash Commands",
    summary: "A working note on the shell commands worth remembering.",
    summaryZh: "一篇关于值得记住的 shell 命令的工作笔记。",
    territory: "things-worth-preserving",
  },
  "/boarding-glasses-for-motion-sickness.html": {
    title: "Boarding Glasses for Motion Sickness",
    summary: "An earlier essay on travel and motion sickness.",
    summaryZh: "一篇关于旅行与晕车症的旧文。",
    territory: "things-worth-preserving",
  },
  "/chip-projects.html": {
    title: "CHIP Projects",
    summary: "An early set of notes on computer hardware projects.",
    summaryZh: "一组关于计算机硬件项目的早期笔记。",
    territory: "things-worth-preserving",
  },
  "/comments-on-the-arising-state-sponsored-trolls.html": {
    title: "Comments on the arising state-sponsored Trolls",
    summary: "A commentary on state-sponsored trolling.",
    summaryZh: "一篇关于国家支持的「水军」的评论。",
    territory: "things-worth-preserving",
  },
  "/competitive-advantage-vs-absolute-advantage.html": {
    title: "Competitive Advantage vs Absolute Advantage",
    summary: "An early essay on the two kinds of advantage.",
    summaryZh: "一篇关于两种「优势」的旧文。",
    territory: "things-worth-preserving",
  },
  "/data-management-lsst.html": {
    title: "Data Management @ LSST",
    summary: "Notes on data management at the LSST survey.",
    summaryZh: "关于 LSST 巡天数据管理的笔记。",
    territory: "the-universe",
  },
  "/data-management-tacc.html": {
    title: "Data Management @ TACC",
    summary: "Notes on data management at the Texas Advanced Computing Center.",
    summaryZh: "关于德州高级计算中心数据管理的笔记。",
    territory: "the-universe",
  },
  "/decentralize-social-credit-identification-system.html": {
    title: "Decentralize social credit + identification system",
    summary: "A proposal for a decentralised identity and credit system.",
    summaryZh: "一份关于去中心化身份与信用系统的提案。",
    territory: "working-together",
  },
  "/disrupting-yourself-for-greater.html": {
    title: "Disrupting Yourself for greater",
    summary: "An essay on changing your own work before the work changes you.",
    summaryZh: "一篇关于在环境改变你之前先改变自己的工作的文章。",
    territory: "human-agency",
  },
  "/docker-commands.html": {
    title: "Docker Commands",
    summary: "A working note on the Docker commands worth remembering.",
    summaryZh: "一篇关于值得记住的 Docker 命令的工作笔记。",
    territory: "things-worth-preserving",
  },
  "/future-transportation-and-billion-population-cities.html": {
    title: "Future Transportation and Billion-Population Cities",
    summary: "An early essay on transport in very large cities.",
    summaryZh: "一篇关于超大城市交通的旧文。",
    territory: "the-universe",
  },
  "/hello-world-again.html": {
    title: "Hello World Again",
    summary: "An earlier version of the opening essay.",
    summaryZh: "开栏那篇文章的较早版本。",
    territory: "working-together",
  },
  "/initiatives-on-sociological-practice.html": {
    title: "Initiatives on Sociological Practice",
    summary: "Notes on what sociological practice can actually do.",
    summaryZh: "关于社会学实践究竟能做什么的笔记。",
    territory: "working-together",
  },
  "/lessons-that-every-startup-should-learn-early.html": {
    title: "Lessons that every startup should learn early",
    summary: "Early notes on what a new venture should learn before it grows.",
    summaryZh: "关于新公司应当在扩张之前先学会什么的早期笔记。",
    territory: "working-together",
  },
  "/machine-learning-with-mllib-and-graphx-tacc.html": {
    title: "Machine Learning with MLLib and GraphX @ TACC",
    summary: "Notes on running machine-learning work on the TACC clusters.",
    summaryZh: "关于在 TACC 集群上跑机器学习工作的笔记。",
    territory: "the-universe",
  },
  "/manifesto.html": {
    title: "Manifesto",
    summary: "An earlier manifesto, kept as it was written.",
    summaryZh: "一份较早的宣言，按原样保留。",
    territory: "working-together",
  },
  "/more-thoughts-on-future-transporation.html": {
    title: "More thoughts on Future Transporation",
    summary: "Further notes on transport, following the earlier essay.",
    summaryZh: "承接前文，继续谈交通的后续笔记。",
    territory: "the-universe",
  },
  "/mpi-foundations-tacc.html": {
    title: "MPI Foundations @ TACC",
    summary: "Notes on the MPI foundations course at TACC.",
    summaryZh: "关于 TACC 的 MPI 基础课程笔记。",
    territory: "the-universe",
  },
  "/neural-networks.html": {
    title: "Neural Networks",
    summary: "An early essay on neural networks.",
    summaryZh: "一篇关于神经网络的旧文。",
    territory: "making-decisions",
  },
  "/opening-notes-for-defense.html": {
    title: "Opening Notes for Defense",
    summary: "Notes prepared for a defence.",
    summaryZh: "为一次答辩准备的笔记。",
    territory: "things-worth-preserving",
  },
  "/pptp-on-os-x-just-one-last-time.html": {
    title: "PPTP on OS X Just One Last Time",
    summary: "A short note on setting up PPTP on OS X.",
    summaryZh: "一篇关于在 OS X 上配置 PPTP 的短笔记。",
    territory: "things-worth-preserving",
  },
  "/quantum-computing.html": {
    title: "Quantum Computing",
    summary: "An early essay on quantum computing.",
    summaryZh: "一篇关于量子计算的旧文。",
    territory: "the-universe",
  },
  "/quickguide-to-start-a-static-website-with-pelican.html": {
    title: "Quickguide to start a static website with Pelican",
    summary: "A quick guide to starting a static website with Pelican.",
    summaryZh: "一篇用 Pelican 搭建静态站点的速查指南。",
    territory: "things-worth-preserving",
  },
  "/scalaspark-tacc.html": {
    title: "Scala/Spark @ TACC",
    summary: "Notes on Scala and Spark at TACC.",
    summaryZh: "关于在 TACC 上使用 Scala 与 Spark 的笔记。",
    territory: "the-universe",
  },
  "/scale-computing-on-clusters.html": {
    title: "Scale Computing on Clusters",
    summary: "An essay on scaling computing on clusters.",
    summaryZh: "一篇关于在集群上扩展计算的文章。",
    territory: "the-universe",
  },
  "/slideshow-with-revealjs.html": {
    title: "SlideShow with reveal.js",
    summary: "A note on presenting slides with reveal.js.",
    summaryZh: "一篇关于用 reveal.js 做幻灯演示的笔记。",
    territory: "things-worth-preserving",
  },
  "/thoughts-about-the-nature-of-sensing.html": {
    title: "Thoughts about The Nature of Sensing",
    summary: "An essay on sensing and what it means to perceive a system.",
    summaryZh: "一篇关于感知、以及感知一个系统意味着什么的文章。",
    territory: "making-decisions",
  },
  "/thoughts-on-artificial-intelligence-and-natural-language-processing.html": {
    title:
      "Thoughts on Artificial Intelligence and Natural Language Processing",
    summary: "An early essay on artificial intelligence and language.",
    summaryZh: "一篇关于人工智能与语言的旧文。",
    territory: "learning",
  },
  "/thoughts-on-autonumous-driving-and-humanity.html": {
    title: "Thoughts on Autonumous driving and Humanity",
    summary: "An early essay on autonomous driving and people.",
    summaryZh: "一篇关于自动驾驶与人性的旧文。",
    territory: "human-agency",
  },
  "/white-paper-a-future-imaged.html": {
    title: "White paper - A future imaged",
    summary: "An early white paper on a possible future.",
    summaryZh: "一份关于某种未来的早期白皮书。",
    territory: "the-universe",
  },
  "/workflow-and-methodology.html": {
    title: "WorkFlow and Methodology",
    summary: "An early note on how the work was organised.",
    summaryZh: "一篇关于工作如何组织的早期笔记。",
    territory: "things-worth-preserving",
  },
};

// These older pages were already published in the site's sitemap, so they
// stay there. The rest of the legacy pages remain reachable and searchable in
// the archive, but the archive entry is the point of reference rather than a
// fresh canonical for each page.
const LEGACY_IN_SITEMAP = new Set([
  "/all-about-chatgpt.html",
  "/free-market-in-a-possibility-universe.html",
  "/hello-world-again.html",
  "/lessons-that-every-startup-should-learn-early.html",
  "/manifesto.html",
  "/white-paper-a-future-imaged.html",
  "/workflow-and-methodology.html",
]);

const legacyEntries: CatalogueEntry[] = Object.entries(LEGACY).map(
  ([path, meta]) => ({
    id: `legacy${path.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "")}`,
    url: path,
    external: false,
    title: meta.title,
    kind: meta.kind ?? "writing",
    stage: meta.stage ?? "archive",
    territory: meta.territory,
    summary: meta.summary,
    summaryZh: meta.summaryZh,
    keywords: `${meta.title} ${meta.summary}`,
    // Reachable and searchable, but kept out of the sitemap: the archive
    // entry is the index, and the pages themselves are older mirrors.
    discoverability: LEGACY_IN_SITEMAP.has(path) ? { ...ALL } : reachable(),
  }),
);

export const CATALOGUE: CatalogueEntry[] = [
  ...essayEntries,
  ...otherEntries,
  ...legacyEntries,
];

export const TERRITORY_BY_ID: Record<TerritoryId, Territory> =
  Object.fromEntries(TERRITORIES.map((t) => [t.id, t])) as Record<
    TerritoryId,
    Territory
  >;

export function entriesInTerritory(id: TerritoryId): CatalogueEntry[] {
  return CATALOGUE.filter((e) => e.territory === id);
}

export function catalogueFor(
  flag: keyof Discoverability,
): CatalogueEntry[] {
  return CATALOGUE.filter((e) => e.discoverability[flag]);
}

/** The absolute URL, for sitemaps and machine-readable files. */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;
  if (pathOrUrl === "/") return "https://domij.info/";
  return "https://domij.info" + pathOrUrl;
}

/** Preserve the chosen language for the bilingual case study. */
export function entryHref(entry: CatalogueEntry, zh = false): string {
  return zh && entry.id === "soar-finance" ? entry.url + "?lang=zh" : entry.url;
}

/** The title in the language a visitor asked for. */
export function entryTitle(entry: CatalogueEntry, zh: boolean): string {
  if (!zh) return entry.title;
  return entry.titleZh ?? entry.title;
}

/** A one-line description in the language a visitor asked for. */
export function entrySummary(entry: CatalogueEntry, zh: boolean): string {
  if (!zh) return entry.summary;
  return entry.summaryZh ?? entry.summary;
}

/** Everything the map and the archive search over. */
export function searchText(entry: CatalogueEntry): string {
  return [
    entry.title,
    entry.titleZh ?? "",
    entry.summary,
    entry.summaryZh ?? "",
    entry.keywords,
    KINDS[entry.kind].en,
    KINDS[entry.kind].zh,
    STAGES[entry.stage].en,
    STAGES[entry.stage].zh,
  ]
    .join(" ")
    .toLowerCase();
}
