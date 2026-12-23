import { useEffect, useRef } from "react";
import { PerspectiveCamera, Vector3 } from "three";

// The ridges frame the letter and carry the map. The geometry is decorative.
// Only the marks on the paths encode quantities, one per work.
//
// The map draws one ridge per territory, cycling through six peak positions.
const INK = [
  "#b7d5df",
  "#93b9c8",
  "#659cb2",
  "#417f9c",
  "#24607f",
  "#133f60",
];
const PEAKS = [0.68, 0.9, 0.53, 0.97, 0.75, 0.61];

export default function Landscape({
  groups,
  active = -1,
  progress = 0,
  hideSun = false,
}: {
  groups?: { url: string; title: string }[][];
  active?: number;
  progress?: number;
  hideSun?: boolean;
}) {
  const pins = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const state = useRef({ active, progress, hideSun });
  const refresh = useRef(() => {});
  useEffect(() => {
    state.current = { active, progress, hideSun };
    refresh.current();
  }, [active, progress, hideSun]);
  useEffect(() => {
    const counts = groups?.map((g) => g.length);
    const el = canvas.current!,
      ctx = el.getContext("2d");
    if (!ctx) return;
    const camera = new PerspectiveCamera(40, 1, 0.1, 50);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0,
      x = 0,
      target = 0,
      depth = 0,
      travel = 0;
    const p = new Vector3();
    function draw() {
      frame = 0;
      const c = ctx!;
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(2, devicePixelRatio);
      if (
        el.width !== Math.round(w * dpr) ||
        el.height !== Math.round(h * dpr)
      ) {
        el.width = Math.round(w * dpr);
        el.height = Math.round(h * dpr);
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, w, h);
      const zoom = state.current.active < 0 ? 0 : 1;
      const ease = reduced.matches ? 1 : 0.12;
      depth += (zoom - depth) * ease;
      x += (target - x) * ease;
      travel += (state.current.progress - travel) * ease;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camera.position.set(x * 0.38, 0, 6 - depth * 0.35 - travel * 0.32);
      camera.updateMatrixWorld();
      if (!state.current.hideSun) {
        const sunX = w * (counts ? 0.68 : 0.73),
          sunY = h * (counts ? 0.12 : 0.29);
        const radius = Math.min(w, h) * 0.064;
        const glow = c.createRadialGradient(
          sunX,
          sunY,
          0,
          sunX,
          sunY,
          radius * 4,
        );
        glow.addColorStop(0, "#ffedd0");
        glow.addColorStop(1, "#ffeed000");
        c.fillStyle = glow;
        c.fillRect(0, 0, w, h);
        c.fillStyle = "#f4c592";
        c.beginPath();
        c.arc(sunX, sunY, radius, 0, Math.PI * 2);
        c.fill();
      }
      const ridges = counts ? counts.length : 4;
      for (let k = 0; k < ridges; k++) {
        const z = k * Math.min(0.9, 4.5 / Math.max(1, ridges - 1));
        // The ridges are spread evenly so that adding one does not push the
        // last of them off the bottom of the frame.
        const base = counts ? 0.2 + (k * 0.56) / Math.max(1, ridges - 1) : 0.56 + k * 0.14;
        const peak = PEAKS[k % PEAKS.length];
        const line = (u: number, fold: number) => {
          const distance = u - peak;
          const rough =
            0.024 * Math.sin(16 * u + k + fold) +
            0.014 * Math.cos(42 * u + 2 * k + fold) +
            0.006 * Math.sin(119 * u + fold) +
            0.002 * Math.sin(397 * u);
          const rise =
            Math.exp(-Math.abs(distance) * (counts ? 6 : 4)) *
            (counts ? 0.085 : 0.23);
          const y =
            base -
            rise +
            rough * (counts ? 0.55 : 1) +
            (counts ? 0 : Math.max(0, 0.62 - u) * 0.6) +
            fold * 0.012;
          const scale = (6 - z) * 2 * Math.tan(Math.PI / 9);
          p.set(
            ((u - 0.5) * scale * w) / h,
            (0.5 - y) * scale,
            z - fold * 0.014,
          ).project(camera);
          return [((p.x + 1) * w) / 2, ((1 - p.y) * h) / 2];
        };
        const wash = c.createLinearGradient(
          0,
          h * (base - 0.13),
          0,
          h * (base + 0.21),
        );
        wash.addColorStop(0, INK[k % INK.length]);
        wash.addColorStop(1, k === ridges - 1 ? "#174668" : "#e5f2f5");
        c.globalAlpha =
          state.current.active >= 0 && k !== state.current.active ? 0.42 : 0.9;
        for (let j = 0; j <= 14; j++) {
          c.beginPath();
          for (let i = -50; i <= 550; i++) {
            const [a, b] = line(i / 500, j);
            c.lineTo(a, b);
          }
          if (j === 0) {
            c.lineTo(w * 1.25, h * 1.3);
            c.lineTo(-w * 0.25, h * 1.3);
            c.closePath();
            c.fillStyle = wash;
            c.fill();
          } else {
            c.strokeStyle = "#f4fafb35";
            c.lineWidth = 0.7;
            c.stroke();
          }
        }
        if (counts && pins.current) {
          const links = pins.current.children[k].children;
          for (let i = 0; i < links.length; i++) {
            const [a, b] = line(0.52 + (0.37 * (i + 0.5)) / links.length, 0);
            const link = links[i] as HTMLElement;
            link.style.transform = "translate(" + a + "px," + b + "px)";
          }
        }
      }
      c.globalAlpha = 1;
      if (
        Math.abs(x - target) +
          Math.abs(depth - zoom) +
          Math.abs(travel - state.current.progress) >
        0.003
      )
        queue();
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(draw);
    }
    refresh.current = queue;
    const resize = new ResizeObserver(queue);
    resize.observe(el);
    function move(e: PointerEvent) {
      if (reduced.matches || e.pointerType !== "mouse") return;
      const rect = el.getBoundingClientRect();
      target =
        ((e.clientX - rect.left) / rect.width - 0.5) *
        (groups?.length ? 0.17 : 1);
      queue();
    }
    const parent = el.parentElement!;
    parent.addEventListener("pointermove", move);
    return () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      parent.removeEventListener("pointermove", move);
    };
  }, [groups]);
  return (
    <>
      <canvas className="ridge" aria-hidden="true" ref={canvas} />
      {groups && (
        <div ref={pins} className="ridgePins">
          {groups.map((group, k) => (
            <div key={k} data-muted={active >= 0 && k !== active}>
              {group.map((item) => (
                <a
                  key={item.url}
                  tabIndex={-1}
                  aria-label={item.title}
                  title={item.title}
                  href={item.url}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
