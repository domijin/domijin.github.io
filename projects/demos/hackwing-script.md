# hackwing — Demo Video Script & Spec

## Segment Table

| Segment | Time Range | Exact Narration | On-Screen Action |
| --- | --- | --- | --- |
| `opening` | 0:00.0 – 0:06.8 | HackWing is an agentic hackathon co-pilot built for repeat builders. Arrive prepared, and leave with proof. | Open hackwing.domij.info at the hero, hold on the headline and status pills, then scroll gently to bring the interactive workbench controls above the caption. |
| `tour_getin` | 0:06.8 – 0:15.4 | Before kickoff, HackWing checks event fit against your interests and tracks, keeping registration status and open access questions in one place. | Scroll to the workbench stage, click Get in, hold on the approval state, then scroll smoothly to the Get in card in #tour. |
| `tour_build` | 0:15.4 – 0:24.6 | During kickoff, it distills the event page, rules, and available video frames into an evidence-labeled brief, flagging judging and venue gaps early. | Select Build in #tour, then scroll smoothly to Intel & Showcase (#proof) to linger on the Physical AI Hack Intel brief and prep gaps. |
| `showcase_cascade` | 0:24.6 – 0:34.9 | After shipping, HackWing turns your build into a narrated team showcase. In this illustrated replay from FrontierSwarms, orbital debris wiped out two hundred five stations. | On /showcase/, hold briefly on Fleet, then click Cascade (2:33 PM · Debris swept the fleet. 205 stations lost.) and watch the animated cascade with the illustrated-simulation disclaimer visible. |
| `showcase_rebuild` | 0:34.9 – 0:43.0 | Fifteen minutes later, the team rebuilt across four orbits, including EML-1 and EML-4, and nearly doubled their value. | Click Rebuild (2:48 PM · Rebuild across four orbits, including EML-1 and EML-4), hold on the four-orbit animation, then click Solar system. |
| `connect_close` | 0:43.0 – 0:51.0 | Connect your own agent over MCP at hack dot meetwing dot app, or explore the showcase at hackwing dot domij dot info. | Scroll smoothly to Connect to HackWing (#agents) showing https://hack.meetwing.app/mcp and click Copy URL. |

## Technical Spec

- **Master MP4**: `hackwing-en-mobile.mp4` — 1080x1920 H.264 (`crf=20`, 30 fps, `yuv420p`), AAC 128 kbps 48 kHz, 51.03s, 14.70 MB
- **Share MP4**: `hackwing-en-mobile720.mp4` — 720x1280 H.264 (`crf=24`, 30 fps, `yuv420p`), AAC 96 kbps 48 kHz, 51.03s, 4.69 MB
- **Poster JPEG**: `hackwing-poster.jpg` — 720x1280 clean pre-caption frame (`t=1.00s`)
- **Audio Loudness (`volumedetect` on share MP4)**: mean `-17.5 dB`, max `-1.6 dB` (`loudnorm=I=-15:TP=-1.5:LRA=11`)
- **TTS Voice**: `en-US-BrianNeural` (`edge-tts`)
- **Caption Cards**: 12 Pillow RGBA PNG overlays (`1080x1920`, `#0b2034` backdrop, `#1daedf` border)

## Honesty Note

- Visuals are captured directly from a live headless Chrome mobile viewport (`540x960` upscaled cleanly to `1080x1920` master and `720x1280` share) using `SegmentRecorder` monotonic timestamps.
- Narration audio is synthesized verbatim from the Segment Table above with `0.35s` inter-segment breathing pauses; per-segment retiming is capped at `<= 1.20x` speed-up or frozen tail padding (`tpad`) so speech and on-screen state stay aligned without skipping content.
