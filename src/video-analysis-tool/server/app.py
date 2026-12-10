"""Web API for Motif. Run locally: uvicorn app:app --port 8000
Settings (environment variables, or a .env file next to this one):
  ANTHROPIC_API_KEY      required
  ALLOWED_ORIGINS        sites allowed to call this API (comma-separated)
  RUNS_PER_IP_PER_DAY    per-visitor limit, protects your Anthropic credits (default 20)
  RUNS_PER_DAY           limit for everyone combined (default 200)
  ACCESS_CODE            optional: if set, visitors must enter this code to use the tool
  MODEL, MAX_VIDEO_SECONDS, MAX_PARALLEL, COOKIES_BROWSER, WHISPER_MODEL  see analysis.py
"""
import os, threading, time, traceback, uuid
from collections import defaultdict

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

import anthropic

import analysis

ORIGINS = os.environ.get("ALLOWED_ORIGINS", "https://laurenhsueh.com,https://www.laurenhsueh.com,http://localhost:5173")
PER_IP = int(os.environ.get("RUNS_PER_IP_PER_DAY", os.environ.get("VIDEOS_PER_IP_PER_DAY", 20)))
TOTAL = int(os.environ.get("RUNS_PER_DAY", os.environ.get("VIDEOS_PER_DAY", 200)))
CODE = os.environ.get("ACCESS_CODE", "")

app = FastAPI(docs_url=None, redoc_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in ORIGINS.split(",") if o.strip()],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)
usage, today = defaultdict(int), [""]
cache, jobs, lock = {}, {}, threading.Lock()


def gate(req: Request, code: str):
    if CODE and code != CODE:
        raise HTTPException(401, "That access code isn't right.")
    with lock:
        if today[0] != time.strftime("%Y-%m-%d"):
            usage.clear()
            today[0] = time.strftime("%Y-%m-%d")
        ip = (req.headers.get("x-forwarded-for") or req.client.host).split(",")[0].strip()
        if usage[ip] >= PER_IP or usage["*"] >= TOTAL:
            raise HTTPException(429, "You've hit today's limit. Try again tomorrow.")
        usage[ip] += 1
        usage["*"] += 1


class LinkIn(BaseModel):
    url: str = Field(max_length=500)
    code: str = Field("", max_length=100)


class Brand(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    industry: str = Field(min_length=1, max_length=120)
    about: str = Field("", max_length=1500)
    audience: str = Field("", max_length=1500)
    demographics: dict = Field(default_factory=dict)
    goal: str = Field(min_length=1, max_length=200)
    team: dict = Field(default_factory=dict)


class ScriptsIn(BaseModel):
    breakdown: dict
    brand: Brand
    code: str = Field("", max_length=100)


@app.get("/health")
def health():
    return {"ok": True, "code_required": bool(CODE)}


JOB_TTL = int(os.environ.get("JOB_TTL_HOURS", 24)) * 3600  # finished work stays fetchable this long
CACHE_SIZE = 200


def new_job(kind):
    with lock:
        for k in [k for k, j in jobs.items() if time.time() - j["created"] > JOB_TTL]:
            jobs.pop(k, None)
        job_id = uuid.uuid4().hex
        jobs[job_id] = {"kind": kind, "stage": "queued", "created": time.time()}
    return job_id


def run(job_id, fn, failed_msg):
    """Runs fn in the background; the page polls /jobs/{id} and can leave and come back."""
    job = jobs[job_id]

    def work():
        for attempt in range(2):  # most odd failures (a dropped connection, a garbled answer) pass on a second try
            try:
                job.update(stage="done", result=fn(lambda s: job.update(stage=s)))
                return
            except analysis.DownloadError as ex:
                job.update(stage="error", error=str(ex))
                return
            except Exception as ex:
                print(job["kind"], "failed, attempt", attempt + 1, flush=True)
                traceback.print_exc()
                if attempt:
                    busy = isinstance(ex, (anthropic.RateLimitError, anthropic.InternalServerError, anthropic.APIConnectionError))
                    job.update(stage="error", error="Claude is busy right now. Try again in a minute." if busy else failed_msg)

    threading.Thread(target=work, daemon=True).start()
    return {"job": job_id, "stage": "queued"}


def remember(url, result):
    with lock:
        cache[url] = result
        while len(cache) > CACHE_SIZE:
            cache.pop(next(iter(cache)))
    return result


@app.post("/breakdown")
def start_breakdown(body: LinkIn, req: Request):
    platform, _ = analysis.platform_of(body.url)
    if not platform:
        raise HTTPException(400, "Paste a link to a YouTube, Instagram or TikTok video.")
    url = analysis.normalize(body.url)
    if CODE and body.code != CODE:
        raise HTTPException(401, "That access code isn't right.")
    if url in cache:
        return {"stage": "done", "result": cache[url]}
    gate(req, body.code)
    return run(
        new_job("breakdown"),
        lambda stage: remember(url, analysis.breakdown(url, on_stage=stage)),
        "Something went wrong breaking that video down. Try again.",
    )


@app.post("/scripts")
def start_scripts(body: ScriptsIn, req: Request):
    if not body.breakdown.get("elements"):
        raise HTTPException(400, "Break down a reference first.")
    gate(req, body.code)
    brand = body.brand.model_dump()

    def write(stage):
        stage("writing")
        return analysis.scripts(body.breakdown, brand)

    return run(new_job("scripts"), write, "Something went wrong writing your scripts. Try again.")


@app.get("/jobs/{job_id}")
def poll(job_id: str):
    job = jobs.get(job_id)
    if not job:
        raise HTTPException(404, "That job expired. Start it again.")
    return {k: job[k] for k in ["kind", "stage", "result", "error"] if k in job}


thumbs = {}
thumb_slots = threading.Semaphore(3)  # previews are free, but don't let a burst of them crowd out real work


@app.get("/thumb")
def thumb(url: str):
    platform, _ = analysis.platform_of(url)
    if not platform:
        raise HTTPException(400, "Not a supported video link.")
    url = analysis.normalize(url)
    if url not in thumbs:
        with thumb_slots:
            try:
                data = analysis.thumbnail(url)
            except Exception as ex:
                print("thumb failed:", url, repr(ex), flush=True)
                raise HTTPException(404, "No preview for that video.")
        with lock:
            thumbs[url] = data
            while len(thumbs) > 300:
                thumbs.pop(next(iter(thumbs)))
    return Response(thumbs[url], media_type="image/jpeg", headers={"Cache-Control": "public, max-age=86400"})
