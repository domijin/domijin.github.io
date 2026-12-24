import { useEffect, useRef, useState } from "react";
import { cues } from "@/data/voiceNote";

// Compare circular orbits of two one-solar-mass stars. With separation
// in AU, Kepler's third law gives P² = a³ / 2 in Earth years.
// https://openlearninglibrary.mit.edu/courses/course-v1:MITx+16.00x+2T2019/courseware/89afcc2356ec40b08ad327c3bf8c1523/92be43c56b7049619b2e8da423afd6b6/3
const cueStart = (needle: string, fallback: number) => {
  const cue = cues.find(([, en]) => en.includes(needle));
  return cue ? cue[0] : fallback;
};
// Narration script: at "Bring them a little closer." the separation eases in,
// so by "Do they go faster, or slower?" the pair is closer and orbiting faster.
const SCRIPT_FROM = cueStart("Bring them a little closer", 28.11);
const SCRIPT_TO = cueStart("Do they go faster", 29.88);
const DIST_FAR = 1.6;
const DIST_CLOSE = 0.8;

function scriptedDistance(t: number): number {
  if (t <= SCRIPT_FROM) return DIST_FAR;
  if (t >= SCRIPT_TO) return DIST_CLOSE;
  const u = (t - SCRIPT_FROM) / (SCRIPT_TO - SCRIPT_FROM);
  const s = u * u * (3 - 2 * u);
  return DIST_FAR + (DIST_CLOSE - DIST_FAR) * s;
}

export default function TwoStars({
  zh,
  playing,
  time,
}: {
  zh: boolean;
  playing: boolean;
  time: number;
}) {
  const [distance, setDistance] = useState(DIST_FAR);
  const period = Math.sqrt(distance ** 3 / 2);
  const radius = 74 * distance;
  const phase = useRef(0);
  const orbit = useRef<SVGGElement>(null);
  const drag = useRef<{ x: number; start: number; side: number } | null>(null);
  const follow = useRef(true);

  // Follow the narration script until the visitor drags the separation
  // themselves, so the change is shown automatically while listening.
  useEffect(() => {
    if (!follow.current) return;
    const d = scriptedDistance(time);
    setDistance((prev) => (Math.abs(prev - d) > 0.001 ? d : prev));
  }, [time]);

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let last = performance.now();
    function position() {
      const x = radius * Math.cos(phase.current);
      const y = radius * Math.sin(phase.current) / 2;
      // Only the orbit is foreshortened. Keep each star round.
      Array.from(orbit.current!.children).forEach((star, i) => {
        const sign = i ? -1 : 1;
        star.setAttribute("transform", `translate(${sign * x} ${sign * y})`);
      });
    }
    function tick(now: number) {
      phase.current += (Math.max(0, now - last) * 2 * Math.PI) / (6000 * period);
      last = now;
      position();
      frame = requestAnimationFrame(tick);
    }
    function update() {
      cancelAnimationFrame(frame);
      last = performance.now();
      position();
      if (playing && !motion.matches) frame = requestAnimationFrame(tick);
    }
    update();
    motion.addEventListener("change", update);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener("change", update);
    };
  }, [radius, period, playing]);

  const label = zh ? "两颗星的间距" : "Star separation";
  const units = zh ? "天文单位" : "AU";
  const years = zh ? "年" : "yr";
  return (
    <div className="twoStars" role="group" aria-label={zh ? "双星示意图" : "Binary orbit illustration"}>
      <svg viewBox="-190 -102 380 204" aria-hidden="true"
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
          const bounds = e.currentTarget.getBoundingClientRect();
          drag.current = { x: e.clientX, start: distance, side: e.clientX < bounds.left + bounds.width / 2 ? -1 : 1 };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d || !e.isPrimary) return;
          const scale = e.currentTarget.getScreenCTM()?.a || 1;
          const next = d.start + d.side * (e.clientX - d.x) / (74 * scale);
          follow.current = false;
          setDistance(Math.max(0.5, Math.min(2, Math.round(next * 20) / 20)));
        }}
        onLostPointerCapture={() => { drag.current = null; }}
      >
        <defs>
          {["#E8993B", "#107CA9"].map((colour, i) => (
            <radialGradient id={"starlight" + i} key={colour}>
              <stop stopColor="#fff" offset="0" />
              <stop stopColor={colour} offset=".2" stopOpacity=".85" />
              <stop stopColor={colour} offset="1" stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
        <g transform="rotate(-15)">
          <ellipse rx={radius} ry={radius * 0.5} fill="none" stroke="#286080" opacity=".52" />
          <path d="M-3 0H3 M0 -3V3" stroke="#286080" />
          <g ref={orbit}>
              {[1, -1].map((sign, i) => (
                <g key={i} transform={`translate(${sign * radius} 0)`}>
                  <circle r="26" fill={`url(#starlight${i})`} />
                  <circle r="6" fill="white" stroke={i ? "#146581" : "#D77D14"} strokeWidth="2" />
                </g>
              ))}
          </g>
        </g>
      </svg>
      <label>
        <span>{zh ? "靠近" : "Closer"}</span>
        <input type="range" aria-label={label} min=".5" max="2" step=".05" value={distance}
          aria-valuetext={distance.toFixed(2) + " " + units}
          onChange={e => { follow.current = false; setDistance(e.target.valueAsNumber); }} />
        <span>{zh ? "远离" : "Further"}</span>
      </label>
      <div className="orbitReadout">
        {distance.toFixed(2)} {units} · {zh ? "周期 " : "Period "}{period.toFixed(2)} {years}
      </div>
      <small>{zh ? "圆轨道示意 · 各 1 太阳质量 · 6 秒代表 1 年" : "Circular orbits · 1 solar mass each · 6 s per year"}</small>
    </div>
  );
}
