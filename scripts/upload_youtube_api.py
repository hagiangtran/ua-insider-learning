#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Upload lecture MP4s to YouTube (Unlisted / Khong cong khai, full original 1080p quality)
via official YouTube Data API v3, set thumbnail + Vietnamese SRT captions, and save IDs
into data/youtube_links.json (then auto-run apply_youtube_links.py).

Setup (one-time):
  pip install google-api-python-client google-auth-oauthlib
  Place OAuth Desktop client JSON at: scripts/client_secret.json
Usage:
  python scripts/upload_youtube_api.py --ids 1 2 3      # upload specific lessons
  python scripts/upload_youtube_api.py --limit 10       # upload next 10 pending lessons
"""
import argparse, csv, json, pathlib, subprocess, sys

ROOT = pathlib.Path(r"d:\ua-insider-learning-main")
CLIENT = ROOT / "scripts" / "client_secret.json"
TOKEN = ROOT / "scripts" / "yt_token.json"
LINKS = ROOT / "data" / "youtube_links.json"
MANIFEST = ROOT / "out" / "youtube_upload_manifest.csv"
SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.force-ssl"]

def get_service():
    from google.oauth2.credentials import Credentials
    from google_auth_oauthlib.flow import InstalledAppFlow
    from googleapiclient.discovery import build
    creds = Credentials.from_authorized_user_file(str(TOKEN), SCOPES) if TOKEN.exists() else None
    if not creds or not creds.valid:
        if not CLIENT.exists():
            print(f"Missing {CLIENT}. Download OAuth Desktop credentials from Google Cloud Console (YouTube Data API v3).")
            sys.exit(1)
        flow = InstalledAppFlow.from_client_secrets_file(str(CLIENT), SCOPES)
        creds = flow.run_local_server(port=0)
        TOKEN.write_text(creds.to_json(), encoding="utf-8")
    return build("youtube", "v3", credentials=creds)

def main():
    from googleapiclient.http import MediaFileUpload
    ap = argparse.ArgumentParser()
    ap.add_argument("--ids", type=int, nargs="*")
    ap.add_argument("--limit", type=int, default=10)
    args = ap.parse_args()

    links = json.loads(LINKS.read_text(encoding="utf-8")) if LINKS.exists() else {}
    with MANIFEST.open(encoding="utf-8-sig") as f:
        rows = list(csv.DictReader(f))
    todo = [r for r in rows if not links.get(r["lesson_id"]) and (not args.ids or int(r["lesson_id"]) in args.ids)]
    todo = todo[: args.limit]
    if not todo:
        print("Nothing to upload!")
        return

    yt = get_service()
    for r in todo:
        lid = r["lesson_id"]
        print(f"Uploading #{lid}: {r['title']} ({r['mp4_mb']} MB, unlisted)...", flush=True)
        body = {
            "snippet": {"title": r["title"], "description": r["description"][:4900], "categoryId": "27", "defaultLanguage": "vi"},
            "status": {"privacyStatus": "unlisted", "selfDeclaredMadeForKids": False},
        }
        media = MediaFileUpload(r["mp4_path"], chunksize=8 * 1024 * 1024, resumable=True, mimetype="video/mp4")
        req = yt.videos().insert(part="snippet,status", body=body, media_body=media)
        resp = None
        while resp is None:
            status, resp = req.next_chunk()
            if status:
                print(f"  {int(status.progress()*100)}%", flush=True)
        vid = resp["id"]
        links[lid] = vid
        LINKS.write_text(json.dumps(links, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"  DONE #{lid} -> https://youtu.be/{vid}", flush=True)
        try:
            yt.thumbnails().set(videoId=vid, media_body=MediaFileUpload(r["thumbnail_path"], mimetype="image/png")).execute()
        except Exception as e:
            print(f"  thumbnail warn: {e}")
        try:
            yt.captions().insert(
                part="snippet",
                body={"snippet": {"videoId": vid, "language": "vi", "name": "Tiếng Việt (Full)"}},
                media_body=MediaFileUpload(r["srt_path"], mimetype="application/x-subrip"),
            ).execute()
        except Exception as e:
            print(f"  caption warn: {e}")

    subprocess.check_call([sys.executable, str(ROOT / "scripts" / "apply_youtube_links.py")])

if __name__ == "__main__":
    main()
