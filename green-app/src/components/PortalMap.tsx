"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";
import { TERRITORIES } from "@/data/catalogue";

// The sitemap as a three.js field of portals: six territories become six
// doors / rings / alcoves the reader can enter. Three visual treatments are
// available behind ?nav=1|2|3 so Domi can compare them in the real site.
// The default (no ?nav) keeps the existing 2D ridge landscape untouched.

const CYAN = "#38bdf8";
const AMBER = "#f59e0b";
const NAVY = "#061423";

type Variation = 1 | 2 | 3;

interface PortalSpec {
  id: string;
  num: string;
  title: { en: string; zh: string };
  question: { en: string; zh: string };
}

const PORTALS: PortalSpec[] = TERRITORIES.map((t) => ({
  id: t.id,
  num: t.num,
  title: t.title,
  question: t.question,
}));

function positionsFor(v: Variation): { pos: [number, number, number]; yaw: number }[] {
  return PORTALS.map((_, i) => {
    if (v === 3) {
      const a = (i / PORTALS.length) * Math.PI * 2;
      return { pos: [Math.sin(a) * 4.7, 0, Math.cos(a) * 4.7], yaw: a };
    }
    if (v === 2) {
      const col = i % 3;
      const row = Math.floor(i / 3);
      return {
        pos: [(col - 1) * 2.75, (1 - row) * 2.35, -0.4 - row * 1.6],
        yaw: 0,
      };
    }
    // doorways: a curving arc receding into the corridor
    return {
      pos: [(i - 2.5) * 1.6, 0, -i * 0.9],
      yaw: Math.atan2((i - 2.5) * 1.6, 8 + i * 0.9),
    };
  });
}

const smooth = (x: number) => {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

function CameraRig({
  variation,
  progress,
  reduced,
}: {
  variation: Variation;
  progress: React.MutableRefObject<number>;
  reduced: boolean;
}) {
  const target = useRef(new THREE.Vector3(0, 0, 9.5));
  useFrame(({ camera }) => {
    const p = progress.current;
    if (variation === 3) {
      const angle = p * Math.PI * 2;
      const r = THREE.MathUtils.lerp(8.4, 6.6, smooth(p));
      target.current.set(Math.sin(angle) * r, 0.45, Math.cos(angle) * r);
    } else {
      const z = THREE.MathUtils.lerp(9.6, 2.6, smooth(p * 1.35 - 0.12));
      target.current.set(p * 0.35, 0.35, z);
    }
    camera.position.lerp(target.current, reduced ? 1 : 0.07);
    camera.lookAt(0, 0, 0);
  });
  return null;
}

// The opening's two stars, kept small and far behind the ring field as a
// callback: the pair that asked "do they hurry, or slow?" now hangs above
// the six wormholes. Amber and blue, like the SVG in the prologue.
function BinaryStars() {
  const pair = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (pair.current) pair.current.rotation.z = clock.elapsedTime * 0.14;
  });
  const orbit = 2.1;
  return (
    <group position={[0, 3.1, -15]}>
      <group ref={pair}>
        <mesh position={[orbit, 0, 0]}>
          <sphereGeometry args={[0.5, 24, 24]} />
          <meshBasicMaterial color="#E8993B" />
        </mesh>
        <mesh position={[-orbit, 0, 0]}>
          <sphereGeometry args={[0.5, 24, 24]} />
          <meshBasicMaterial color="#107CA9" />
        </mesh>
      </group>
      <mesh>
        <sphereGeometry args={[3.1, 32, 32]} />
        <meshBasicMaterial color="#1daedf" transparent opacity={0.05} />
      </mesh>
    </group>
  );
}

function Portal({
  variation,
  pos,
  yaw,
  active,
  hovered,
  onHover,
  onSelect,
  reduced,
}: {
  variation: Variation;
  pos: [number, number, number];
  yaw: number;
  active: boolean;
  hovered: boolean;
  onHover: (v: boolean) => void;
  onSelect: () => void;
  reduced: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const swing = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (!reduced) {
      if (swing.current) {
        const open = active || hovered ? 1 : 0;
        swing.current.rotation.y +=
          (open * 1.15 - swing.current.rotation.y) * Math.min(1, delta * 5);
      }
      if (ring.current && variation === 2) {
        ring.current.rotation.z += delta * (active ? 1.4 : 0.18);
      }
      if (group.current) {
        const s = active ? 1.09 : hovered ? 1.05 : 1;
        group.current.scale.lerp(new THREE.Vector3(s, s, s), 0.12);
        if (variation === 2) {
          // the rings breathe on their own, so the field never sits still
          group.current.position.y =
            pos[1] + Math.sin(state.clock.elapsedTime * 0.55 + pos[0] * 1.3) * 0.16;
        }
      }
    }
  });

  const color = active || hovered ? AMBER : CYAN;
  const glow = active ? 0.95 : hovered ? 0.8 : 0.5;

  const hitProps = {
    onPointerOver: (e: React.PointerEvent) => {
      e.stopPropagation();
      onHover(true);
    },
    onPointerOut: () => onHover(false),
    onClick: (e: React.PointerEvent) => {
      e.stopPropagation();
      onSelect();
    },
  };

  return (
    <group ref={group} position={pos} rotation={[0, yaw, 0]}>
      {variation === 1 && (
        <group>
          {/* door frame */}
          <mesh>
            <boxGeometry args={[2.3, 3.5, 0.16]} />
            <meshStandardMaterial color="#0b2034" roughness={0.9} metalness={0.1} />
          </mesh>
          {/* light through the doorway */}
          <mesh position={[0, 0, 0.1]}>
            <planeGeometry args={[1.9, 3.1]} />
            <meshBasicMaterial color={color} transparent opacity={glow * 0.55} />
          </mesh>
          {/* swinging door panel */}
          <group ref={swing} position={[1.15, 0, 0]}>
            <mesh position={[1.15, 0, 0]}>
              <boxGeometry args={[2.3, 3.4, 0.08]} />
              <meshStandardMaterial color="#0e3349" roughness={0.8} />
            </mesh>
          </group>
          {/* invisible hit area */}
          <mesh {...hitProps} position={[0, 0, 0.2]}>
            <planeGeometry args={[2.6, 3.9]} />
            <meshBasicMaterial visible={false} />
          </mesh>
        </group>
      )}

      {variation === 2 && (
        <group>
          <mesh ref={ring}>
            <torusGeometry args={[1.25, 0.15, 16, 64]} />
            <meshBasicMaterial color={color} transparent opacity={glow} />
          </mesh>
          {/* inner rim: the throat has a lip, not just a hoop */}
          <mesh>
            <torusGeometry args={[0.82, 0.06, 16, 64]} />
            <meshBasicMaterial color={color} transparent opacity={glow * 0.55} />
          </mesh>
          <mesh position={[0, 0, -0.02]}>
            <circleGeometry args={[1.1, 48]} />
            <meshBasicMaterial color="#061423" />
          </mesh>
          {/* the far side of the wormhole, a distant point of light */}
          <mesh position={[0, 0, 0.02]}>
            <circleGeometry args={[0.26, 32]} />
            <meshBasicMaterial color={color} transparent opacity={Math.min(1, glow * 1.1)} />
          </mesh>
          <mesh {...hitProps}>
            <planeGeometry args={[3, 3]} />
            <meshBasicMaterial visible={false} />
          </mesh>
        </group>
      )}

      {variation === 3 && (
        <group>
          {/* arched alcove (half torus) */}
          <mesh position={[0, 0.3, 0]}>
            <torusGeometry args={[1.15, 0.14, 16, 48, Math.PI]} />
            <meshBasicMaterial color={color} transparent opacity={glow} />
          </mesh>
          {/* niche light behind the arch */}
          <mesh position={[0, 0.3, -0.15]}>
            <planeGeometry args={[2.3, 2.2]} />
            <meshBasicMaterial color={color} transparent opacity={glow * 0.28} />
          </mesh>
          <mesh {...hitProps}>
            <planeGeometry args={[3, 3.4]} />
            <meshBasicMaterial visible={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export default function PortalMap({
  variation,
  zh,
}: {
  variation: Variation;
  zh: boolean;
}) {
  const [active, setActive] = useState(-1);
  const [hovered, setHovered] = useState(-1);
  const [reduced, setReduced] = useState(false);
  const progress = useRef(0);
  const stage = useRef<HTMLDivElement>(null);

  const layout = useMemo(() => positionsFor(variation), [variation]);

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const measure = () => {
      const el = stage.current;
      if (!el) return;
      const total = el.offsetHeight - window.innerHeight;
      progress.current = total <= 0 ? 1 : THREE.MathUtils.clamp(-el.getBoundingClientRect().top / total, 0, 1);
      if (reduced) progress.current = 0.72;
    };
    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [reduced]);

  const activeSpec = active >= 0 ? PORTALS[active] : null;

  return (
    <section id="map" className="relative" ref={stage} style={{ height: "320vh" }}>
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#061423]">
        <Canvas camera={{ position: [0, 0, 9.5], fov: 55 }} dpr={[1, 2]}>
          <color attach="background" args={[NAVY]} />
          <ambientLight intensity={0.5} />
          <pointLight position={[0, 2, 4]} intensity={30} color="#7dd3fc" />
          <Stars radius={60} depth={40} count={1200} factor={3} fade speed={0.4} />
          <BinaryStars />
          <CameraRig variation={variation} progress={progress} reduced={reduced} />
          {PORTALS.map((p, i) => (
            <Portal
              key={p.id}
              variation={variation}
              pos={layout[i].pos}
              yaw={layout[i].yaw}
              active={active === i}
              hovered={hovered === i}
              reduced={reduced}
              onHover={(v) => setHovered(v ? i : -1)}
              onSelect={() => setActive(active === i ? -1 : i)}
            />
          ))}
        </Canvas>

        {/* Overlay: heading, active question, and accessible territory buttons */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center px-4 pt-6 text-center">
          <h2 className="text-xl font-serif text-[#e8f2fb] sm:text-2xl">
            {zh ? "六扇门，通向六个维度" : "Six portals, six dimensions"}
          </h2>
          <p className="mt-1 text-xs text-[#84a9c7] sm:text-sm">
            {zh ? "滚动前进 · 点选一扇门" : "Scroll to advance · select a portal"}
          </p>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 px-4 pb-5">
          {activeSpec && (
            <div className="pointer-events-auto max-w-md rounded-2xl border border-[#7dd3fc]/25 bg-[#091b2e]/90 px-5 py-4 text-center backdrop-blur">
              <div className="text-[11px] font-mono uppercase tracking-widest text-[#38bdf8]">
                {activeSpec.num} · {activeSpec.title.en}
                {zh ? ` · ${activeSpec.title.zh}` : ""}
              </div>
              <p className="mt-2 text-sm text-[#e8f2fb] sm:text-base">
                {activeSpec.question[zh ? "zh" : "en"]}
              </p>
              <a
                href={`#${activeSpec.id}`}
                className="mt-3 inline-flex rounded-full bg-[#2980b9] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#20638f]"
              >
                {zh ? "走进这个维度 ↓" : "Enter this dimension ↓"}
              </a>
            </div>
          )}
          <div className="pointer-events-auto flex max-w-4xl flex-wrap justify-center gap-2">
            {PORTALS.map((p, i) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={active === i}
                onClick={() => setActive(active === i ? -1 : i)}
                className={`rounded-full border px-3 py-1.5 text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38bdf8] ${
                  active === i
                    ? "border-amber-400 bg-amber-400/15 text-amber-300"
                    : "border-[#7dd3fc]/30 bg-[#0b2034]/80 text-[#b3cde3] hover:border-[#38bdf8]"
                }`}
              >
                <span className="font-mono text-[#7dd3fc]">{p.num}</span>{" "}
                {p.title[zh ? "zh" : "en"]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
