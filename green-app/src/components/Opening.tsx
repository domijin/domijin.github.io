"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Play, Pause, RotateCcw } from "lucide-react";
import { flushSync } from "react-dom";
import { readings } from "@/data/voiceNote";
import TwoStars from "./TwoStars";
import Landscape from "./Landscape";
import WorkMap from "./WorkMap";
import "./opening.css";

const clock = (s: number) =>
  Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

export default function Opening() {
  const [zh, setZh] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [voice, setVoice] = useState<keyof typeof readings>("narrator");
  const { cues, starsAt, src, duration } = readings[voice];
  const [metadataDuration, setMetadataDuration] = useState<number>();
  const [error, setError] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  const lines = cues.map((p) => p[zh ? 2 : 1]);
  const length = metadataDuration ?? duration;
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
    if (playing) {
      pause();
      return;
    }
    if (done) seek(0);
    setError(false);
    audio.current?.play().catch((e) => {
      if (e.name !== "AbortError") setError(true);
    });
  }
  function switchVoice(next: keyof typeof readings) {
    if (voice === next) return;
    pause();
    // Mount the new track within the tap so mobile browsers allow playback.
    flushSync(() => {
      setTime(0);
      setMetadataDuration(undefined);
      setVoice(next);
      setError(false);
    });
    const url = new URL(location.href);
    if (next === "domi") url.searchParams.set("voice", next);
    else url.searchParams.delete("voice");
    history.replaceState(history.state, "", url);
    audio.current?.play().catch((e) => {
      if (e.name !== "AbortError") setError(true);
    });
  }
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    setZh(params.get("lang") === "zh");
    if (params.get("voice") === "domi") setVoice("domi");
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
    const node = roll.current!;
    const update = () => {
      const line = node.children[index] as HTMLElement;
      setShift(line.offsetTop + line.offsetHeight / 2);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [zh, index, stars, voice]);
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
          {stars && <TwoStars zh={zh} playing={playing} />}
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
            key={voice}
            ref={audio}
            preload="none"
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
              if (!matchMedia("(prefers-reduced-motion: reduce)").matches &&
                  !document.querySelector(".twoStars :active")) {
                const map = document.getElementById("map");
                map?.focus({ preventScroll: true });
                map?.scrollIntoView({ behavior: "smooth" });
              }
            }}
          />
          <div className="readings" role="group" aria-label={zh ? "选择英文朗读版本" : "Choose a reading"}>
            <button aria-pressed={voice === "narrator"} onClick={() => switchVoice("narrator")}>
              {zh ? "AI 旁白" : "AI narrator"}
            </button>
            <button aria-pressed={voice === "domi"} onClick={() => switchVoice("domi")}>
              {zh ? "听我讲" : "Hear from Domi"}
              <span>{zh ? "原声 + AI 克隆" : "Voice + AI clone"}</span>
            </button>
          </div>
          <div className="guide">
            <button onClick={toggle}>
              {playing ? (
                <Pause size={15} />
              ) : done ? (
                <RotateCcw size={15} />
              ) : (
                <Play size={14} fill="currentColor" />
              )}
              {playing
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
              : zh ? "英文朗读 · 滚动即暂停" : "Scroll to pause"}
            <a href={zh ? "/letter/zh/" : "/letter/"}>
              {zh ? "阅读全文" : "Full letter"} <ArrowUpRight size={13} />
            </a>
          </div>
        </div>
        <a className="downMap" href="#map">
          <ArrowDown size={15} />
          {zh ? "走进地图" : "Explore the map"}
        </a>
      </section>
      <WorkMap zh={zh} />
    </div>
  );
}
