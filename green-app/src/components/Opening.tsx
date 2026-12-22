"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Pause,
  Play,
  RotateCcw,
} from "lucide-react";
import { letter } from "@/data/letter";
import { cues } from "@/data/voiceNote";
import WorkMap from "./WorkMap";
import "./opening.css";

// A bundle of fine ink lines. Repaint only on resize or a change of passage.
function MindWave({ step }: { step: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const draw = () => {
      const size = Math.round(
        canvas.clientWidth * Math.min(devicePixelRatio, 2),
      );
      canvas.width = canvas.height = size;
      ctx.scale(size / 700, size / 700);
      const ink = ctx.createLinearGradient(40, 550, 600, 160);
      ink.addColorStop(0, "#04bdd9");
      ink.addColorStop(0.48, "#0060ba");
      ink.addColorStop(1, "#13bcd6");
      ctx.strokeStyle = ink;
      ctx.lineWidth = 0.88;
      const phase = step * 0.11;
      for (let i = 0; i < 122; i++) {
        const u = i / 121;
        ctx.globalAlpha = 0.28 + 0.27 * Math.sin(u * Math.PI);
        ctx.beginPath();
        for (let j = 0; j <= 520; j++) {
          const t = (j * Math.PI) / 260,
            f = t * 3 + phase + u * 2.8;
          const r =
            205 +
            57 * Math.sin(f) +
            32 * Math.cos(t * 2 - u * 3) +
            14 * Math.cos(t * 5 + u);
          const x = 350 + r * Math.cos(t) + 72 * Math.sin(2 * t + u * 2);
          const y = 350 + r * Math.sin(t) - 72 * Math.cos(t + u * 2);
          ctx.lineTo(x, y);
          if (i % 11 === 0 && j % 39 === 0) {
            ctx.fillStyle = "#007dbb";
            const d = 1 + 2 * Math.sin(i + j) ** 2;
            ctx.fillRect(
              x + 36 * Math.cos(j * i),
              y + 39 * Math.sin(j + i),
              d,
              d,
            );
          }
        }
        ctx.stroke();
      }
    };
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [step]);
  return <canvas aria-hidden="true" className="mindWave" ref={ref} />;
}

export default function Opening() {
  const [zh, setZh] = useState(false);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const player = useRef<HTMLAudioElement>(null);
  const [listening, setListening] = useState(false);
  const [cue, setCue] = useState(0);
  const [failed, setFailed] = useState(false);
  function syncVoice(audio: HTMLAudioElement) {
    const next = cues.findIndex(([start]) => start > audio.currentTime);
    setCue(next === -1 ? cues.length - 1 : Math.max(0, next - 1));
  }
  function toggleVoice() {
    const audio = player.current!;
    setPlaying(false);
    if (listening) audio.pause();
    else {
      setFailed(false);
      if (audio.error) audio.load();
      if (audio.ended) audio.currentTime = 0;
      audio.play().catch((error) => {
        if (error.name !== "AbortError") setFailed(true);
      });
    }
    setListening(!listening);
  }
  const stage = useRef<HTMLElement>(null);
  const last = step === letter.length - 1;
  const passage = listening ? cues[cue][1] : letter[step][+zh];
  const upcoming = listening ? cues[cue + 1]?.[1] : letter[step + 1]?.[+zh];
  useEffect(() => {
    setZh(new URLSearchParams(location.search).get("lang") === "zh");
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) {
        setPlaying(false);
        player.current?.pause();
      }
    });
    observer.observe(stage.current!);
    const hide = () => {
      if (document.hidden) setPlaying(false);
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", hide);
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(
      () => {
        if (last) setPlaying(false);
        else setStep((s) => s + 1);
      },
      Math.max(
        4800,
        zh ? passage.length * 265 : passage.split(" ").length * 380,
      ),
    );
    return () => clearTimeout(timer);
  }, [playing, step, last, passage, zh]);
  function changeLanguage(next: boolean) {
    if (zh === next) return;
    player.current?.pause();
    setListening(false);
    setZh(next);
    const url = new URL(location.href);
    if (next) url.searchParams.set("lang", "zh");
    else url.searchParams.delete("lang");
    history.replaceState(history.state, "", url);
  }
  const playLabel = playing
    ? zh
      ? "暂停"
      : "Pause"
    : last
      ? zh
        ? "重播"
        : "Replay"
      : zh
        ? "自动滚动"
        : "Auto-scroll";
  return (
    <div className="opening" lang={zh ? "zh-CN" : "en-GB"}>
      <section className="prologue" ref={stage} id="letter">
        <nav className="openingNav">
          <a className="moniker" href="#letter">
            <img alt="" src="/images/Photo.JPG" />
            Domi Jin
          </a>
          <a href="#map">{zh ? "站点地图" : "Map"}</a>
          <a href="#story">{zh ? "关于我" : "About"}</a>
          <a href="mailto:contact@domij.info">
            {zh ? "写信" : "Contact"} <ArrowUpRight size={14} />
          </a>
          <div className="languages">
            {["EN", "中文"].map((name, i) => (
              <button
                key={name}
                aria-pressed={+zh === i}
                onClick={() => changeLanguage(!!i)}
              >
                {name}
              </button>
            ))}
          </div>
        </nav>
        <div className="openingBody">
          <MindWave step={listening ? cue : step} />
          <div className="openingCopy">
            <div className="letterKicker">
              <span />
              {zh ? "写给你的信" : "An opening letter"}
            </div>
            <h1>
              {zh ? "你好，" : "Hello, "}
              <i>{zh ? "新世界。" : "new world."}</i>
            </h1>
            <div
              className="prompt"
              aria-live={playing || listening ? "off" : "polite"}
            >
              <div
                key={listening ? "voice" + cue : step}
                className="promptRoll"
              >
                {playing && step > 0 && (
                  <p className="outgoing" aria-hidden="true">
                    {letter[step - 1][+zh]}
                  </p>
                )}
                <p>{passage}</p>
                {upcoming && (
                  <p className="upcoming" aria-hidden="true">
                    {upcoming}
                  </p>
                )}
              </div>
            </div>
            <div hidden={!listening} className="voicePlayer">
              <audio
                controls
                preload="none"
                aria-label="English narration using Domi’s AI-cloned voice"
                ref={player}
                src="/audio/hello-new-world-narration.mp3"
                onTimeUpdate={(e) => syncVoice(e.currentTarget)}
                onSeeked={(e) => syncVoice(e.currentTarget)}
                onPlaying={() => setFailed(false)}
                onError={() => setFailed(true)}
              />
              <small role="status">
                {failed
                  ? "Playback failed. Try the player again or read the letter."
                  : "AI clone of my voice · The last line is my original recording."}
              </small>
            </div>
            {!listening && (
              <>
                <div className="transport">
                  <button
                    className="start"
                    onClick={() => {
                      if (last && !playing) setStep(0);
                      setPlaying(!playing);
                    }}
                  >
                    {playing ? (
                      <Pause size={14} />
                    ) : last ? (
                      <RotateCcw size={14} />
                    ) : (
                      <Play size={14} fill="currentColor" />
                    )}
                    {playLabel}
                  </button>
                  <button
                    aria-label={zh ? "上一段" : "Previous paragraph"}
                    disabled={!step}
                    onClick={() => setStep(step - 1)}
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <span>
                    {String(step + 1).padStart(2, "0")} / {letter.length}
                  </span>
                  <button
                    aria-label={zh ? "下一段" : "Next paragraph"}
                    disabled={last}
                    onClick={() => setStep(step + 1)}
                  >
                    <ChevronRight size={17} />
                  </button>
                  <a href={zh ? "/letter/zh/" : "/letter/"}>
                    {zh ? "阅读全文" : "Full letter"} <ArrowUpRight size={15} />
                  </a>
                </div>
                <div className="progressTrack">
                  <div
                    style={{ width: ((step + 1) * 100) / letter.length + "%" }}
                  />
                </div>
              </>
            )}
            {!zh && (
              <button className="voiceToggle" onClick={toggleVoice}>
                {listening ? (
                  "← Back to the edited letter"
                ) : (
                  <>
                    <Headphones size={16} /> Listen · AI clone of my voice ·
                    1:09
                  </>
                )}
              </button>
            )}
          </div>
        </div>
        <a className="downMap" href="#map">
          <ArrowDown size={17} />
          {zh ? "探索我的作品" : "Explore my work"}
        </a>
      </section>
      <WorkMap zh={zh} />
    </div>
  );
}
