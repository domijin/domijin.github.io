#!/usr/bin/env python3
"""Build the data files for /psa-videos from the PSA Archive catalogue.

Usage: python3 scripts/build-psa-videos.py "/path/to/公益影像档案馆 PSA Archive"

Copies catalogue metadata and subtitle text only. Videos and thumbnails stay on
psa-archive.pages.dev and are never added to this repository.
"""
import json
import re
import sys
from pathlib import Path

FIELDS = (
    "id title title_en year decade country category duration_sec downloaded_quality "
    "rights_status license attribution film_url source_page description description_en "
    "famous_quotes video_url subtitle_url thumb_url has_burned_subtitles has_vtt_subtitle"
).split()
MEDIA = "https://psa-archive.pages.dev/"

source = Path(sys.argv[1])
out = Path(__file__).resolve().parent.parent / "psa-videos"
catalogue = json.loads((source / "index.json").read_text(encoding="utf-8"))
films = [{key: film.get(key) for key in FIELDS} for film in catalogue["films"]]

for film in films:
    for key in ("video_url", "subtitle_url", "thumb_url", "film_url"):
        if film[key] and not film[key].startswith(MEDIA):
            sys.exit(f"{film['id']}: unexpected {key}: {film[key]}")

page = (source / "index.html").read_text(encoding="utf-8")
match = re.search(r"const VTT_TEXT\s*=\s*", page)
vtt = json.JSONDecoder().raw_decode(page, match.end())[0]
transcripts = {}
for film_id, text in vtt.items():
    lines = [
        line.strip() for line in text.splitlines()
        if line.strip() and "-->" not in line and not line.startswith("WEBVTT")
        and not line.strip().isdigit()
    ]
    transcripts[film_id] = "\n".join(lines)


def write(name, data):
    (out / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


write("films.json", {"generated_at": catalogue["generated_at"], "films": films})
write("transcripts.json", transcripts)
print(f"{len(films)} films, {len(transcripts)} transcripts")
