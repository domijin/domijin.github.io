import { useEffect, useRef } from "react";
import { ArrowDown } from "lucide-react";
import { letter } from "@/data/letter";
import { trackOnce } from "@/lib/analytics";

const clamp = (value: number) => Math.max(0, Math.min(1, value));

export default function UnfoldingLetter() {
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

  useEffect(() => {
    // Count the letter as reached once it has filled the middle of a visible
    // window for ten seconds, so jumping past it to the map does not count.
    let timer = 0;
    let onScreen = false;
    const update = () => {
      clearTimeout(timer);
      if (onScreen && !document.hidden) {
        timer = window.setTimeout(
          () => trackOnce("letter:full_letter", "letter_interact", { control: "full_letter" }),
          10000,
        );
      }
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.isIntersecting;
        update();
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    observer.observe(section.current!);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <section id="full-letter" className="unfold" ref={section} tabIndex={-1}
      aria-labelledby="full-letter-title">
      <article>
        <div className="letterColumn">
          <nav aria-label="Opening letter">
            <a href="#letter">↑ Back to audio</a>
            <a href="#map">Map ↓</a>
          </nav>
          <h2 id="full-letter-title">Hello, new world.</h2>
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
          <footer>
            <i>Domi Jin</i>
            <a href="mailto:contact@domij.info">Write to me ↗</a>
          </footer>
          <a className="letterToMap" href="#map">
            <ArrowDown size={16} /> Explore the map
          </a>
        </div>
      </article>
    </section>
  );
}
