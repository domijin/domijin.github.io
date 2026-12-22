# second-try — Demo Video Script & Spec

## Segment Table

| Segment | Time Range | Exact Narration | On-Screen Action |
| --- | --- | --- | --- |
| `opening` | 0:00.0 – 0:08.8 | Second Try, shown here as Study Note, turns missed homework and exam questions into lasting mastery. Repetition is the mother of learning. | Hold cleanly on the English Study Note hero section and capability pills. |
| `demo_mistake` | 0:08.8 – 0:18.6 | Photos in a camera roll rarely get revisited. In this interactive preview, a student records a quadratic equation mistake where a factoring check was skipped. | Smooth scroll to Sample Mistake Diagnosis (Grade 9 Math) with 1. Mistake active. |
| `demo_diagnosis` | 0:18.6 – 0:26.6 | AI vision compares the wrong attempt against the standard steps, pinpoints the root cause, and tags the exact curriculum concept. | Click 2. Diagnosis tab and hold on AI root-cause diagnosis and curriculum tags. |
| `demo_practice` | 0:26.6 – 0:34.7 | Next, it generates a targeted practice problem on that same weak spot, so learners drill the method rather than memorizing one answer. | Click 3. Practice tab and hold on the generated follow-up drill. |
| `inside_workspace` | 0:34.7 – 0:43.9 | Inside the workspace, learners filter mistakes by subject, track mastery over time, and export clean A4 review worksheets for exam prep. | Smooth scroll to workspace preview tabs; click Math, Practice, and Print PDF. |
| `close` | 0:43.9 – 0:51.8 | Works in English, Chinese, and Spanish with your own model key. Try the interactive preview at notebook dot domij dot info. | Smooth scroll to the bring-your-own-key note and closing Sign in CTA. |

## Technical Spec

- **Master MP4**: `second-try-en-mobile.mp4` — 1080x1920 H.264 (`crf=20`, 30 fps, `yuv420p`), AAC 128 kbps 48 kHz, 51.73s, 7.48 MB
- **Share MP4**: `second-try-en-mobile720.mp4` — 720x1280 H.264 (`crf=24`, 30 fps, `yuv420p`), AAC 96 kbps 48 kHz, 51.73s, 2.97 MB
- **Poster JPEG**: `second-try-poster.jpg` — 720x1280 clean pre-caption frame (`t=1.00s`)
- **Audio Loudness (`volumedetect` on share MP4)**: mean `-18.0 dB`, max `-2.0 dB` (`loudnorm=I=-15:TP=-1.5:LRA=11`)
- **TTS Voice**: `en-US-BrianNeural` (`edge-tts`)
- **Caption Cards**: 12 Pillow RGBA PNG overlays (`1080x1920`, `#0b2034` backdrop, `#1daedf` border)

## Honesty Note

- Visuals are captured directly from a live headless Chrome mobile viewport (`540x960` upscaled cleanly to `1080x1920` master and `720x1280` share) using `SegmentRecorder` monotonic timestamps.
- Narration audio is synthesized verbatim from the Segment Table above with `0.35s` inter-segment breathing pauses; per-segment retiming is capped at `<= 1.20x` speed-up or frozen tail padding (`tpad`) so speech and on-screen state stay aligned without skipping content.
