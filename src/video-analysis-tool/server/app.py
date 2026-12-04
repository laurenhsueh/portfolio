"""Web API for the video analysis tool. Run locally: uvicorn app:app --port 8000
Settings (environment variables, or a .env file next to this one):
  ANTHROPIC_API_KEY      required
  ALLOWED_ORIGINS        sites allowed to call this API (comma-separated)
  VIDEOS_PER_IP_PER_DAY  per-visitor limit, protects your Anthropic credits (default 30)
  VIDEOS_PER_DAY         limit for everyone combined (default 300)
  ACCESS_CODE            optional: if set, visitors must enter this code to use the tool
  COOKIES_BROWSER / WHISPER_MODEL  see pillars.py
"""
import os, re, time
from collections import defaultdict

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

import pillars

ORIGINS = os.environ.get("ALLOWED_ORIGINS", "https://laurenhsueh.com,https://www.laurenhsueh.com,http://localhost:5173")
PER_IP = int(os.environ.get("VIDEOS_PER_IP_PER_DAY", 30))
TOTAL = int(os.environ.get("VIDEOS_PER_DAY", 300))
CODE = os.environ.get("ACCESS_CODE", "")
IG = re.compile(r"^https://(www\.)?instagram\.com/(reel|reels|p|tv)/[\w-]+/?")

app = FastAPI()
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS.split(","), allow_methods=["*"], allow_headers=["*"])
usage, today, cache = defaultdict(int), [""], {}


def gate(req: Request, code: str, cost: int = 1):
    if CODE and code != CODE:
        raise HTTPException(401, "Wrong access code.")
    if today[0] != time.strftime("%Y-%m-%d"):
        usage.clear()
        today[0] = time.strftime("%Y-%m-%d")
    ip = (req.headers.get("x-forwarded-for") or req.client.host).split(",")[0].strip()
    if usage[ip] + cost > PER_IP or usage["*"] + cost > TOTAL:
        raise HTTPException(429, "Daily limit reached. Try again tomorrow.")
    usage[ip] += cost
    usage["*"] += cost


class VideoIn(BaseModel):
    url: str
    code: str = ""


class RowsIn(BaseModel):
    rows: list[dict]
    pillars: list[dict] = []
    brand: str = ""
    code: str = ""


@app.get("/health")
def health():
    return {"ok": True, "code_required": bool(CODE)}


@app.post("/analyze")
def analyze(body: VideoIn, req: Request):
    if not IG.match(body.url):
        raise HTTPException(400, "That isn't an Instagram post or reel link.")
    if body.url in cache:
        return cache[body.url]
    gate(req, body.code)
    try:
        row = pillars.analyze(body.url)
    except Exception as ex:
        print("analyze failed:", body.url, repr(ex), flush=True)
        if "yt_dlp" in type(ex).__module__:
            raise HTTPException(422, "Instagram wouldn't let the server download it (private, removed, a photo post, or blocked).")
        raise HTTPException(422, "Something went wrong analyzing it. Try again.")
    cache[body.url] = row
    return row


@app.post("/pillars")
def find_pillars(body: RowsIn, req: Request):
    gate(req, body.code)
    return pillars.find_pillars(body.rows[:60])


@app.post("/recommend")
def recommend(body: RowsIn, req: Request):
    if not body.brand.strip():
        raise HTTPException(400, "Describe your brand first.")
    gate(req, body.code)
    return pillars.recommend(body.rows[:60], body.pillars, body.brand)
