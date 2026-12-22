# market-desk — Demo Video Script & Spec

## Segment Table

| Segment | Time Range | Exact Narration | On-Screen Action |
| --- | --- | --- | --- |
| `opening` | 0:00.0 – 0:08.1 | Domi Market Desk turns the stocks you hold into a short morning audio briefing for your commute. No tips, no hype, just what happened. | Load https://stock.domij.info/ in English mobile viewport; hold on hero headline, subtitle, and commute framing. |
| `sample_briefing` | 0:08.1 – 0:17.4 | Each episode covers only the names in your portfolio, like this real fifteen-second briefing excerpt from November twenty-second, with source links for every claim. | Scroll to the Tuesday sample briefing card, click 'Play a 15-second excerpt of a real briefing' to animate live playback, and scroll gently across NVDA/TSLA lines and source links. |
| `how_it_works` | 0:17.4 – 0:23.9 | Pick your stocks once, choose your morning schedule and English or Chinese, then listen and check the receipts. | Smooth scroll through 'Set it up once. Hear it every morning.' (steps 1-3) and 'Others give you the market. This gives you your stocks.' |
| `muse_assistant` | 0:23.9 – 0:32.0 | Connect Muse, your AI assistant, to ask questions about your holdings. You approve the link, it reads only, and it never places trades. | Smooth scroll to 'Ask Muse about the stocks you actually hold.' showing the three trust boundaries. |
| `stocks_directory` | 0:32.0 – 0:42.9 | When a briefing sparks a question, browse five hundred eighteen S and P five hundred and Nasdaq one hundred companies with charts and SEC filings, no account needed. | Open https://stock.domij.info/s, hold on sector overview, then smooth scroll through Communication Services, Alphabet, Meta, and directory rows. |
| `close` | 0:42.9 – 0:48.4 | Currently running as a private evaluation deployment at stock dot domij dot info. | Frame the hero CTA and 'Private evaluation deployment' notice cleanly on https://stock.domij.info/. |

## Technical Spec

- **Master MP4**: `market-desk-en-mobile.mp4` — 1080x1920 H.264 (`crf=20`, 30 fps, `yuv420p`), AAC 128 kbps 48 kHz, 48.43s, 12.13 MB
- **Share MP4**: `market-desk-en-mobile720.mp4` — 720x1280 H.264 (`crf=24`, 30 fps, `yuv420p`), AAC 96 kbps 48 kHz, 48.43s, 4.30 MB
- **Poster JPEG**: `market-desk-poster.jpg` — 720x1280 clean pre-caption frame (`t=1.00s`)
- **Audio Loudness (`volumedetect` on share MP4)**: mean `-17.8 dB`, max `-2.0 dB` (`loudnorm=I=-15:TP=-1.5:LRA=11`)
- **TTS Voice**: `en-US-BrianNeural` (`edge-tts`)
- **Caption Cards**: 12 Pillow RGBA PNG overlays (`1080x1920`, `#0b2034` backdrop, `#1daedf` border)

## Honesty Note

- Visuals are captured directly from a live headless Chrome mobile viewport (`540x960` upscaled cleanly to `1080x1920` master and `720x1280` share) using `SegmentRecorder` monotonic timestamps.
- Narration audio is synthesized verbatim from the Segment Table above with `0.35s` inter-segment breathing pauses; per-segment retiming is capped at `<= 1.20x` speed-up or frozen tail padding (`tpad`) so speech and on-screen state stay aligned without skipping content.
