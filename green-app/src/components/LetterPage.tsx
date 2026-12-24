import { letter } from "@/data/letter";
import "./opening.css";

export function letterMetadata() {
  const en = "https://domij.info/letter/";
  const title = "Hello, new world. | Domi Jin";
  const description = letter[0].replace(/\n/g, " ");
  return {
    title,
    description,
    alternates: {
      canonical: en,
    },
    openGraph: {
      title,
      description,
      type: "article",
      url: en,
      locale: "en_GB",
    },
    twitter: { card: "summary", title, description },
  };
}

export default function LetterPage() {
  return (
    <main className="opening letterPaper" lang="en-GB">
      <article>
        <nav>
          <a href="/">← Domi Jin</a>
        </nav>
        <h1>Hello, new world.</h1>
        {letter.map((verse, i) => (
          <p key={i}>
            {verse.split("\n").map((line, j, arr) => (
              <span key={j}>
                {line}
                {j < arr.length - 1 ? <br /> : null}
              </span>
            ))}
          </p>
        ))}
        <p>
          <i>Domi Jin</i>
        </p>
        <nav>
          <a href="/#map">Explore the map ↗</a>
          <a href="mailto:contact@domij.info">Write to me ↗</a>
        </nav>
        <small>Edited from my spoken draft with AI assistance.</small>
      </article>
    </main>
  );
}
