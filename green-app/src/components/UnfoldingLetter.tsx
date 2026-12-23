import { useEffect, useRef } from "react";
import { ArrowDown } from "lucide-react";
import { letter } from "@/data/letter";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export default function UnfoldingLetter({
  zh,
  onLanguage,
}: {
  zh: boolean;
  onLanguage: (zh: boolean) => void;
}) {
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    const wrapper = section.current!;
    const sheet = wrapper.querySelector("article")!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    function update() {
      frame = 0;
      const { top, bottom } = wrapper.getBoundingClientRect();
      const h = window.innerHeight;
      // Keep the document and its anchors stationary. Only the paper and
      // the map inside its anchor move, so scrolling backwards retraces the fold.
      const entering = motion.matches ? 0 : clamp(top / h);
      const leaving = motion.matches ? 0 : clamp(1 - bottom / (h * 0.56));
      const fold = Math.max(entering, leaving);
      const lift = Math.max(0, bottom) * leaving;
      wrapper.parentElement!.style.setProperty("--map-lift", lift + "px");
      sheet.style.transformOrigin = "50% " + Math.max(0, -top) + "px";
      sheet.style.transform = fold
        ? "perspective(1500px) rotateX(" + (-72 * fold) + "deg)"
        : "none";
      sheet.style.opacity = String(1 - fold * fold);
    }
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resize = new ResizeObserver(queue);
    resize.observe(wrapper);
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    motion.addEventListener("change", queue);
    update();
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      motion.removeEventListener("change", queue);
    };
  }, []);

  return (
    <section id="full-letter" className="unfold" ref={section} tabIndex={-1}
      aria-labelledby="full-letter-title">
      <article>
        <div className="letterColumn">
          <nav aria-label={zh ? "开场信" : "Opening letter"}>
            <a href="#letter">{zh ? "↑ 回到语音" : "↑ Back to audio"}</a>
            <button onClick={() => onLanguage(!zh)} lang={zh ? "en" : "zh-CN"}>
              {zh ? "English" : "中文"}
            </button>
            <a href="#map">{zh ? "地图 ↓" : "Map ↓"}</a>
          </nav>
          <h2 id="full-letter-title">{zh ? "你好，新世界。" : "Hello, new world."}</h2>
          {letter.map((pair, i) => <p key={i}>{pair[+zh]}</p>)}
          <footer>
            <i>Domi Jin</i>
            <a href="mailto:contact@domij.info">{zh ? "给我写信 ↗" : "Write to me ↗"}</a>
          </footer>
          <a className="letterToMap" href="#map">
            <ArrowDown size={16} /> {zh ? "走进地图" : "Explore the map"}
          </a>
        </div>
      </article>
    </section>
  );
}
