#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Apply YouTube Unlisted IDs/URLs from data/youtube_links.json into js/app.js (LECTURE_VIDEOS)."""
import json, pathlib, re

ROOT = pathlib.Path(r"d:\ua-insider-learning-main")
links = json.loads((ROOT / "data" / "youtube_links.json").read_text(encoding="utf-8"))

def extract_id(val: str) -> str:
    v = (val or "").strip()
    if not v:
        return ""
    m = re.search(r"(?:v=|youtu\.be/|/embed/)([A-Za-z0-9_-]{11})", v)
    if m:
        return m.group(1)
    return v if re.fullmatch(r"[A-Za-z0-9_-]{11}", v) else ""

app_p = ROOT / "js" / "app.js"
app_txt = app_p.read_text(encoding="utf-8")
updated = 0
for k, raw in links.items():
    yid = extract_id(raw)
    if not yid:
        continue
    lid = int(k)
    # Remove any old youtubeId line for this entry, then insert cleanly after src line
    pat = rf"(    {lid}: \{{\s*\n(?:\s*src:[^\n]*\n))(?:\s*youtubeId:[^\n]*\n)?"
    new_txt, n = re.subn(pat, rf"\1      youtubeId: '{yid}',\n", app_txt, count=1)
    if n:
        app_txt = new_txt
        updated += 1
app_p.write_text(app_txt, encoding="utf-8")
print(f"APPLIED {updated} YouTube video IDs into js/app.js")
