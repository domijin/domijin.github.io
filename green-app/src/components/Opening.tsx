"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, Play, Pause, RotateCcw, VolumeX } from "lucide-react";
import dynamic from "next/dynamic";
import { reading } from "@/data/voiceNote";
import { trackOnce } from "@/lib/analytics";
import TwoStars from "./TwoStars";
import Landscape from "./Landscape";
import UnfoldingLetter from "./UnfoldingLetter";
import WorkMap from "./WorkMap";
import "./opening.css";

// The three.js portal map is opt-in via ?nav=1|2|3 so the shipped 2D ridge
// landscape stays the default and nothing changes for existing visitors.
const PortalMap = dynamic(() => import("./PortalMap"), { ssr: false });

const clock = (s: number) =>
  Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

export default function Opening() {
  const [zh, setZh] = useState(false);
  const [nav, setNav] = useState<number>(0);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const { cues, starsAt, src, duration } = reading;
  const [metadataDuration, setMetadataDuration] = useState<number>();
  const [error, setError] = useState(false);
  const [muted, setMuted] = useState(true);
  const audio = useRef<HTMLAudioElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  const lines = cues.map((p) => p[zh ? 2 : 1]);
  const length =
    typeof metadataDuration === "number" &&
    Number.isFinite(metadataDuration) &&
    metadataDuration > 0
      ? metadataDuration
      : duration;
  const index = cues.reduce((n, [start], i) => (start <= time ? i : n), 0);
  const stars = time >= starsAt;
  const done = time >= length;

  function pause() {
    audio.current?.pause();
    setPlaying(false);
  }
  function seek(value: number) {
    if (audio.current) audio.current.currentTime = value;
    setTime(value);
  }
  function toggle() {
    const a = audio.current;
    if (!a) return;
    // If the narration is basically over, a Listen/Resume replays it from the
    // start rather than ending at once and jumping down to the letter.
    const atEnd = done || a.ended || a.currentTime >= length - 1;
    if (muted) {
      // Tap to hear: unmute and start the audio clock.
      trackOnce("letter:listen", "letter_interact", { control: "listen", lang: zh ? "zh" : "en" });
      setMuted(false);
      setError(false);
      if (atEnd) seek(0);
      a.play().catch((e) => {
        if (e.name !== "AbortError") setError(true);
      });
      return;
    }
    if (playing) {
      pause();
      return;
    }
    setError(false);
    if (atEnd) seek(0);
    a.play().catch((e) => {
      if (e.name !== "AbortError") setError(true);
    });
  }
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setZh(params.get("lang") === "zh");
    const n = parseInt(params.get("nav") || "0", 10);
    setNav(n === 1 || n === 2 || n === 3 ? n : 0);
    const stop = (event?: Event) => {
      if (event?.type === "touchmove" && event.target instanceof Element &&
          event.target.closest(".twoStars, .guide input")) return;
      pause();
    };
    const visibility = () => {
      if (document.hidden) stop();
    };
    const events = ["scroll", "wheel", "touchmove"];
    events.forEach((name) =>
      window.addEventListener(name, stop, { passive: true, capture: true }),
    );
    document.addEventListener("visibilitychange", visibility);
    return () => {
      events.forEach((name) => window.removeEventListener(name, stop, true));
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  useEffect(() => {
    // Try muted autoplay. If the browser blocks it, do not work around it —
    // the visitor taps Listen and the audio clock drives the teleprompter.
    audio.current?.play().catch(() => {});
  }, []);
  useEffect(() => {
    const node = roll.current!;
    const update = () => {
      const line = node.children[index] as HTMLElement;
      setShift(line.offsetTop + line.offsetHeight / 2);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [zh, index, stars]);
  useEffect(() => {
    document.documentElement.lang = zh ? "zh-CN" : "en-GB";
  }, [zh]);

  function language(next: boolean) {
    if (next === zh) return;
    setZh(next);
    const url = new URL(location.href);
    if (next) url.searchParams.set("lang", "zh");
    else url.searchParams.delete("lang");
    history.replaceState(history.state, "", url);
  }
  return (
    <div className="opening" lang={zh ? "zh-CN" : "en-GB"}>
      <section id="letter" className="prologue" data-stars={stars}>
        <Landscape progress={index / lines.length} hideSun={stars} />
        <nav className="openingNav">
          <a className="moniker" href="#letter">
            Domi Jin
          </a>
          <a href="#map">{zh ? "地图" : "Map"}</a>
          <a href="#story">{zh ? "关于我" : "About"}</a>
          <div className="languages">
            {["EN", "中文"].map((name, i) => (
              <button
                key={name}
                aria-pressed={+zh === i}
                onClick={() => language(!!i)}
              >
                {name}
              </button>
            ))}
          </div>
        </nav>
        <div className="openingCopy">
          <h1>
            {zh ? "你好，" : "Hello, "}
            <i>{zh ? "新世界。" : "new world."}</i>
          </h1>
          {stars && <TwoStars zh={zh} playing={playing} time={time} />}
          <div className="prompt">
            <div
              className="roll"
              ref={roll}
              style={{
                transform:
                  "translateY(" + (shift ? -shift + "px" : "-1.6em") + ")",
              }}
            >
              {lines.map((line, i) => (
                <p key={i} aria-current={i === index ? "step" : undefined}>
                  {line}
                </p>
              ))}
            </div>
          </div>
          <audio
            ref={audio}
            preload="none"
            muted={muted}
            src={src}
            onLoadedMetadata={(e) => setMetadataDuration(e.currentTarget.duration)}
            onTimeUpdate={(e) => {
              setTime(e.currentTarget.currentTime);
            }}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={(e) => {
              setPlaying(false);
              setTime(e.currentTarget.duration);
              if (muted) return; // silent autoplay: don't yank the reader down
              trackOnce("letter:listen_end", "letter_interact", { control: "listen_end", lang: zh ? "zh" : "en" });
              if (document.hidden || document.querySelector(".twoStars :active")) return;
              const full = document.getElementById("full-letter");
              full?.focus({ preventScroll: true });
              full?.scrollIntoView({
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "instant"
                  : "smooth",
              });
            }}
          />
          <div className="guide">
            <button onClick={toggle}>
              {muted ? (
                <VolumeX size={15} />
              ) : playing ? (
                <Pause size={15} />
              ) : done ? (
                <RotateCcw size={15} />
              ) : (
                <Play size={14} fill="currentColor" />
              )}
              {muted
                ? zh
                  ? "听英文"
                  : "Listen"
                : playing
                  ? zh
                    ? "暂停"
                    : "Pause"
                  : done
                    ? zh
                      ? "重播"
                      : "Replay"
                    : time
                      ? zh
                        ? "继续"
                        : "Resume"
                      : zh
                        ? "听英文"
                        : "Listen"}
            </button>
            <input
              aria-label={zh ? "阅读进度" : "Narration position"}
              type="range"
              min={0}
              max={length}
              step={0.05}
              value={time}
              onChange={(e) => seek(+e.target.value)}
            />
            <span>
              {clock(time)} / {clock(length)}
            </span>
          </div>
          <div className="guideNote">
            {error
              ? zh ? "音频暂时无法播放" : "Audio unavailable"
              : zh ? "滚动暂停" : "Scroll to pause"}
          </div>
        </div>
        <a className="downMap" href="#full-letter">
          <ArrowDown size={15} />
          {zh ? "展开全文" : "Read the full letter"}
        </a>
      </section>
      <UnfoldingLetter />
      {nav ? (
        <PortalMap variation={nav as 1 | 2 | 3} zh={zh} />
      ) : (
        <WorkMap zh={zh} />
      )}
    </div>
  );
}
