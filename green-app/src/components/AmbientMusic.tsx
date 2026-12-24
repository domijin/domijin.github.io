"use client";

import { useEffect, useState } from "react";
import { AudioLines, VolumeX } from "lucide-react";
import { startAmbient, stopAmbient } from "@/lib/ambient";

const KEY = "domi-ambient-enabled";

// A single, site-wide toggle for the generative background music. Browsers
// block autoplay, so the visitor turns it on once; the preference is kept in
// localStorage and, on later pages, the music resumes on the first interaction
// anywhere on the page rather than demanding a second tap.
export default function AmbientMusic() {
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const want = localStorage.getItem(KEY) === "1";
    setEnabled(want);
    setReady(true);
    if (!want) return;
    const resume = () => {
      startAmbient();
      document.removeEventListener("pointerdown", resume);
      document.removeEventListener("keydown", resume);
    };
    document.addEventListener("pointerdown", resume);
    document.addEventListener("keydown", resume);
    return () => {
      document.removeEventListener("pointerdown", resume);
      document.removeEventListener("keydown", resume);
    };
  }, []);

  const toggle = () => {
    if (enabled) {
      stopAmbient();
      localStorage.setItem(KEY, "0");
      setEnabled(false);
    } else {
      startAmbient();
      localStorage.setItem(KEY, "1");
      setEnabled(true);
    }
  };

  if (!ready) return null;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? "Turn off background music" : "Play background music"}
      title={enabled ? "Background music is on" : "Background music is off"}
      className="fixed bottom-4 left-4 z-50 flex h-11 items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-4 text-sm text-slate-600 shadow-lg backdrop-blur transition hover:border-[#1DAEDF] hover:text-[#2980b9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1DAEDF]"
    >
      {enabled ? (
        <AudioLines size={16} className="text-[#2980b9]" />
      ) : (
        <VolumeX size={16} />
      )}
      <span>{enabled ? "Music on" : "Music"}</span>
    </button>
  );
}
