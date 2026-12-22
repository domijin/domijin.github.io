"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Play, Pause, RotateCcw } from "lucide-react";
import { cues } from "@/data/voiceNote";
import { letter } from "@/data/letter";
import Landscape from "./Landscape";
import WorkMap from "./WorkMap";
import "./opening.css";

const clock = (s: number) =>
  Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

export default function Opening() {
  const [zh, setZh] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(69.25);
  const [error, setError] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const roll = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);
  const lines = zh ? letter.map((p) => p[1]) : cues.map((p) => p[1]);
  const length = zh ? letter.length * 11 : duration;
  const index = zh
    ? Math.min(lines.length - 1, Math.floor(time / 11))
    : cues.reduce((n, [start], i) => (start <= time ? i : n), 0);
  const done = time >= length;
  function pause() {
    audio.current?.pause();
    setPlaying(false);
  }
  function seek(value: number) {
    if (!zh && audio.current) audio.current.currentTime = value;
    setTime(value);
  }
  function toggle() {
    if (playing) {
      pause();
      return;
    }
    if (done) seek(0);
    if (zh) {
      setPlaying(true);
      return;
    }
    setError(false);
    audio.current?.play().catch((e) => {
      if (e.name !== "AbortError") setError(true);
    });
  }
  useEffect(() => {
    setZh(new URLSearchParams(location.search).get("lang") === "zh");
    const stop = () => pause();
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
    if (!zh || !playing) return;
    if (done) {
      pause();
      return;
    }
    const id = setInterval(
      () => setTime((t) => Math.min(length, t + 0.25)),
      250,
    );
    return () => clearInterval(id);
  }, [playing, done, zh, length]);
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
  }, [zh, index]);
  useEffect(() => {
    document.documentElement.lang = zh ? "zh-CN" : "en-GB";
  }, [zh]);

  function language(next: boolean) {
    if (next === zh) return;
    pause();
    seek(0);
    setZh(next);
    const url = new URL(location.href);
    if (next) url.searchParams.set("lang", "zh");
    else url.searchParams.delete("lang");
    history.replaceState(history.state, "", url);
  }
  return (
    <div className="opening" lang={zh ? "zh-CN" : "en-GB"}>
      <section id="letter" className="prologue">
        <Landscape progress={index / lines.length} />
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
            src="/audio/hello-new-world-narration.mp3"
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            onTimeUpdate={(e) => {
              if (!zh) setTime(e.currentTarget.currentTime);
            }}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={(e) => {
              setPlaying(false);
              setTime(e.currentTarget.duration);
            }}
          />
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
                      ? "自动滚动"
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
            {error && !zh
              ? "Audio unavailable. Read the full letter below."
              : zh
                ? "滚动即暂停 · 中文文字版"
                : "AI clone of my voice · Scroll to pause"}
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
