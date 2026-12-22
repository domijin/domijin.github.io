# meetwing — Demo Video Script & Spec

## Segment Table

| Segment | Time Range | Exact Narration | On-Screen Action |
| --- | --- | --- | --- |
| `opening` | 0:00.0 – 0:06.3 | MeetWing is an agentic meetup platform. Your AI agent handles the organizing, and you just show up. | Hold on MeetWing hero (`MeetWing — Agentic Luma: Human meetups, managed by your AI agent`) with live shadow-mode badge and 3D walkthrough canvas peeking below. |
| `connect_host` | 0:06.3 – 0:13.5 | You approve the connection once with OAuth. Your agent can then create a meetup and coordinate invitations on your behalf. | Smooth scroll to 3D walkthrough, pause auto-advance, step through `1 Connect` and `2 Host`. |
| `rsvp_waitlist` | 0:13.5 – 0:23.3 | A guest's agent finds events, checks their real calendar locally, and RSVPs. When a meetup fills up, the waitlist runs while private details stay private. | Step through `3 RSVP` and `4 Waitlist` in the 3D walkthrough. |
| `cancel_nospam` | 0:23.3 – 0:32.5 | If someone cancels, the open seat moves straight to the next person in line. And there is no broadcast tool, by design, so agents cannot spam. | Step through `5 Cancel` and `6 No spam` in the 3D walkthrough. |
| `meetup_commitments` | 0:32.5 – 0:40.3 | Every agent checks its owner's calendar locally, totals which times work, and confirms the meetup without ever uploading your schedule. | Click `7 Meetup` in the 3D walkthrough, then smooth scroll through `Watch a meetup settle itself` (`4 Totals`) and `Built for agents acting on real commitments` (`Schedule truth stays with your agent`). |
| `connect_close` | 0:40.3 – 0:45.6 | Connect any agent that speaks MCP or REST in one line at meetwing dot app. | Smooth scroll to `#connect-prompt` (`One line to give your Muse`), frame the prompt box, `/connect` link, and `Copy` button, click `Copy`, and hold. |

## Technical Spec

- **Master MP4**: `meetwing-en-mobile.mp4` — 1080x1920 H.264 (`crf=20`, 30 fps, `yuv420p`), AAC 128 kbps 48 kHz, 45.60s, 13.27 MB
- **Share MP4**: `meetwing-en-mobile720.mp4` — 720x1280 H.264 (`crf=24`, 30 fps, `yuv420p`), AAC 96 kbps 48 kHz, 45.60s, 4.59 MB
- **Poster JPEG**: `meetwing-poster.jpg` — 720x1280 clean pre-caption frame (`t=1.00s`)
- **Audio Loudness (`volumedetect` on share MP4)**: mean `-17.9 dB`, max `-1.8 dB` (`loudnorm=I=-15:TP=-1.5:LRA=11`)
- **TTS Voice**: `en-US-BrianNeural` (`edge-tts`)
- **Caption Cards**: 12 Pillow RGBA PNG overlays (`1080x1920`, `#0b2034` backdrop, `#1daedf` border)

## Honesty Note

- Visuals are captured directly from a live headless Chrome mobile viewport (`540x960` upscaled cleanly to `1080x1920` master and `720x1280` share) using `SegmentRecorder` monotonic timestamps.
- Narration audio is synthesized verbatim from the Segment Table above with `0.35s` inter-segment breathing pauses; per-segment retiming is capped at `<= 1.20x` speed-up or frozen tail padding (`tpad`) so speech and on-screen state stay aligned without skipping content.
