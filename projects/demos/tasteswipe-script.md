# tasteswipe — Demo Video Script & Spec

## Segment Table

| Segment | Time Range | Exact Narration | On-Screen Action |
| --- | --- | --- | --- |
| `opening` | 0:00.0 – 0:08.5 | TasteSwipe helps you build an understandable taste profile by swiping dishes, then surprises you with local food that fits it when you travel. | Hold on hero heading, Google sign-in CTA, and four overview stats (83 food regions, 338 dishes, 18-dimension profile, 16 MCP tools). |
| `exploration_map` | 0:08.5 – 0:19.2 | Across eighty-three food regions and three hundred thirty-eight dishes, this illustrated sample map shows how regions light up as you swipe, while styles you dislike stay in grayscale. | Smooth scroll to center the 4 stats, 83-region illustrated exploration map SVG, legend, and 'Exploration map, illustrated' label. |
| `how_it_works` | 0:19.2 – 0:30.7 | Pick cuisines and set hard filters for eleven allergens and eleven dietary needs. Swipe six dishes for an initial profile, and at twelve decisions your full map and travel picks unlock. | Smooth scroll through How it works: pause briefly on Step 1 Pick and Step 2 Swipe, then glide to Step 3 Get surprised. |
| `why_different` | 0:30.7 – 0:41.5 | Every one of the eighteen taste dimensions cites the dishes behind it, and manual tags always win. After eating, tag dishes eat-again or avoid to refine future picks. | Smooth scroll through Why it is different: 18-dimension attributed profile, hard allergen/dietary filters, exploration map, and eat-again/avoid loop. |
| `agent_mcp` | 0:41.5 – 0:54.2 | TasteSwipe also ships a streamable HTTP MCP server with sixteen tools, so your AI agent can read your profile, build travel picks, and save cook-along playlists with the same hard filters. | Smooth scroll to An entrance for your agent showing steps 1-3, 16 tools summary, and POST /mcp endpoint. |
| `boundaries_close` | 0:54.2 – 1:05.8 | Curated restaurants cover eighteen places today, with other dishes clearly labeled as map searches. Sign in with Google to start your taste map at taste dash swipe dot domij dot info. | Smooth scroll to Boundaries, stated plainly, pause briefly, then glide to One minute to your taste map and Sign in with Google CTA. |

## Technical Spec

- **Master MP4**: `tasteswipe-en-mobile.mp4` — 1080x1920 H.264 (`crf=20`, 30 fps, `yuv420p`), AAC 128 kbps 48 kHz, 65.82s, 17.44 MB
- **Share MP4**: `tasteswipe-en-mobile720.mp4` — 720x1280 H.264 (`crf=24`, 30 fps, `yuv420p`), AAC 96 kbps 48 kHz, 65.83s, 5.61 MB
- **Poster JPEG**: `tasteswipe-poster.jpg` — 720x1280 clean pre-caption frame (`t=1.00s`)
- **Audio Loudness (`volumedetect` on share MP4)**: mean `-17.6 dB`, max `-1.7 dB` (`loudnorm=I=-15:TP=-1.5:LRA=11`)
- **TTS Voice**: `en-US-BrianNeural` (`edge-tts`)
- **Caption Cards**: 12 Pillow RGBA PNG overlays (`1080x1920`, `#0b2034` backdrop, `#1daedf` border)

## Honesty Note

- Visuals are captured directly from a live headless Chrome mobile viewport (`540x960` upscaled cleanly to `1080x1920` master and `720x1280` share) using `SegmentRecorder` monotonic timestamps.
- Narration audio is synthesized verbatim from the Segment Table above with `0.35s` inter-segment breathing pauses; per-segment retiming is capped at `<= 1.20x` speed-up or frozen tail padding (`tpad`) so speech and on-screen state stay aligned without skipping content.
