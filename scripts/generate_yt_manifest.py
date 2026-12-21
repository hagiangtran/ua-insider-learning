#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Generate out/youtube_upload_manifest.csv & data/youtube_links.json template for all 39 lessons."""
import csv, json, pathlib

ROOT = pathlib.Path(r"d:\ua-insider-learning-main")
SITE = ROOT / "data" / "site-data.js"
import re
txt = SITE.read_text(encoding="utf-8")
m = re.match(r"^(window\.UA_SITE_DATA\s*=\s*)(.*)(;\s*)$", txt, re.S)
lessons = {ls["id"]: ls for ls in json.loads(m.group(2))["lessons"]}

out_csv = ROOT / "out" / "youtube_upload_manifest.csv"
links_p = ROOT / "data" / "youtube_links.json"
existing = json.loads(links_p.read_text(encoding="utf-8")) if links_p.exists() else {}

rows = []
for lid in range(1, 40):
    ls = lessons.get(lid)
    if not ls:
        continue
    code = ls.get("code") or f"#{lid:02d}"
    title_raw = ls["title"]
    yt_title = f"[{code}] {title_raw}"
    if len(yt_title) > 100:
        yt_title = yt_title[:97].rstrip() + "..."
    chap_p = ROOT / "out" / str(lid) / "chapters.txt"
    chaps = chap_p.read_text(encoding="utf-8").strip() if chap_p.exists() else ""
    desc = (
        f"Bài giảng đầy đủ 100% nội dung gốc — {title_raw}\n"
        f"Nguồn: {ls.get('author','')} ({ls.get('url','')})\n\n"
        f"=== MỤC LỤC (CHAPTERS) ===\n{chaps}\n"
    )
    mp4 = ROOT / "out" / str(lid) / "lecture_full.mp4"
    thumb = ROOT / "out" / str(lid) / "thumbnail.png"
    srt = ROOT / "out" / str(lid) / "subtitles.srt"
    rows.append({
        "lesson_id": lid,
        "code": code,
        "privacy": "unlisted",
        "title": yt_title,
        "mp4_path": str(mp4),
        "mp4_mb": f"{mp4.stat().st_size/1024/1024:.1f}" if mp4.exists() else "MISSING",
        "thumbnail_path": str(thumb),
        "srt_path": str(srt),
        "description": desc,
    })
    existing.setdefault(str(lid), "")

out_csv.parent.mkdir(parents=True, exist_ok=True)
with out_csv.open("w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
    w.writeheader()
    w.writerows(rows)

links_p.write_text(json.dumps(existing, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print(f"WROTE {out_csv} ({len(rows)} videos) & {links_p}")
