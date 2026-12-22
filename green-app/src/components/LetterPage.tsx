import { letter } from "@/data/letter";
import "./opening.css";

export function letterMetadata(zh: boolean) {
  const en = "https://domij.info/letter/",
    cn = en + "zh/";
  const title = zh
    ? "你好，新世界。 | Domi Jin"
    : "Hello, new world. | Domi Jin";
  const description = letter[0][+zh];
  return {
    title,
    description,
    alternates: {
      canonical: zh ? cn : en,
      languages: { "en-GB": en, "zh-CN": cn },
    },
    openGraph: {
      title,
      description,
      type: "article",
      url: zh ? cn : en,
      locale: zh ? "zh_CN" : "en_GB",
    },
    twitter: { card: "summary", title, description },
  };
}

export default function LetterPage({ zh = false }: { zh?: boolean }) {
  return (
    <main className="opening letterPaper" lang={zh ? "zh-CN" : "en-GB"}>
      <article>
        <nav>
          <a href={zh ? "/?lang=zh" : "/"}>← Domi Jin</a>
          <a href={zh ? "/letter/" : "/letter/zh/"}>
            {zh ? "English" : "中文"}
          </a>
        </nav>
        <h1>{zh ? "你好，新世界。" : "Hello, new world."}</h1>
        {letter.map((pair, i) => (
          <p key={i}>{pair[+zh]}</p>
        ))}
        <p>
          <i>Domi Jin</i>
        </p>
        <nav>
          <a href={zh ? "/?lang=zh#map" : "/#map"}>
            {zh ? "探索站点地图" : "Explore the map"} ↗
          </a>
          <a href="mailto:contact@domij.info">
            {zh ? "给我写信" : "Write to me"} ↗
          </a>
        </nav>
        <small>
          {zh
            ? "根据我的英文口述稿，在 AI 协助下编辑、翻译。"
            : "Edited from my spoken draft with AI assistance. The Chinese translation was also AI-assisted."}
        </small>
      </article>
    </main>
  );
}
