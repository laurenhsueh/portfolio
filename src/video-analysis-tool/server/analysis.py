"""Motif analysis core, used by app.py (the web API).

breakdown(url, on_stage)  one reference video → hook, imagery, audio, caption and call to action, each with why it
                          works, plus objective patterns and the video's engagement numbers.
scripts(breakdown, brand) → 3 script variations that rebuild the reference's structure around the user's brand.
"""
import base64, copy, io, json, os, re, tempfile, threading, time
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, Field, ValidationError, field_validator

HERE = Path(__file__).parent

# Load .env (KEY=value lines) without extra deps
env_file = HERE / ".env"
if env_file.exists():
    for line in env_file.read_text().splitlines():
        if "=" in line and not line.strip().startswith("#"):
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip())

import certifi

os.environ.setdefault("SSL_CERT_FILE", certifi.where())  # fixes SSL errors on python.org Python
import anthropic, av, yt_dlp

MODEL = os.environ.get("MODEL", "claude-sonnet-5-5")
MAX_SECONDS = int(os.environ.get("MAX_VIDEO_SECONDS", 600))  # longer videos cost too much to download and decode
client = anthropic.Anthropic(max_retries=5, timeout=180)  # reads ANTHROPIC_API_KEY; retries busy/overloaded errors
whisper = None
# Downloading and decoding is the memory-heavy part: cap how many videos do it at once (Render free = 512MB)
heavy = threading.BoundedSemaphore(int(os.environ.get("MAX_PARALLEL", 2)))

# ---------- links ----------

PLATFORMS = [
    ("YouTube", re.compile(r"^https?://(www\.|m\.)?(youtube\.com/(shorts/|watch\?(.*&)?v=)|youtu\.be/)([\w-]{6,})")),
    ("Instagram", re.compile(r"^https?://(www\.)?instagram\.com/(reels?|p|tv)/([\w-]+)")),
    ("TikTok", re.compile(r"^https?://((www|m)\.)?tiktok\.com/(@[\w.-]+/video/\d+|t/[\w-]+)|^https?://(vm|vt)\.tiktok\.com/[\w-]+")),
]


def platform_of(url):
    url = url.strip()
    for name, rx in PLATFORMS:
        m = rx.match(url)
        if m:
            return name, m
    return None, None


def normalize(url):
    """One canonical URL per video, so the cache and saved items match however the link was pasted."""
    name, m = platform_of(url)
    if name == "YouTube":
        return f"https://www.youtube.com/watch?v={m.group(5)}"
    if name == "Instagram":
        kind = "reel" if m.group(2).startswith("reel") else m.group(2)
        return f"https://www.instagram.com/{kind}/{m.group(3)}/"
    if name == "TikTok":
        return url.strip().split("?")[0]
    return None


# ---------- media ----------


def jpeg(img, size=480, quality=70):
    img.thumbnail((size, size))
    buf = io.BytesIO()
    img.convert("RGB").save(buf, "JPEG", quality=quality)
    return base64.b64encode(buf.getvalue()).decode()


def small(b64, size=400, quality=65):
    """Smaller copy for the page: breakdowns are kept in the browser's limited storage."""
    from PIL import Image

    return jpeg(Image.open(io.BytesIO(base64.b64decode(b64))), size, quality)


def length(path):
    """The video's own length in seconds, for when the platform doesn't say (Instagram often doesn't)."""
    with av.open(path) as c:
        if c.duration:
            return round(c.duration / 1e6, 1)
        s = c.streams.video[0] if c.streams.video else None
        return round(float(s.duration * s.time_base), 1) if s and s.duration else 0


def frames(path, duration):
    """3 frames from the hook (first 3s) + 5 across the rest, as (seconds, base64 JPEG)."""
    out = []
    with av.open(path) as c:
        if not c.streams.video:  # e.g. a TikTok photo slideshow: audio plus images
            raise DownloadError("That post is a photo slideshow, not a video. Try a video link.")
        s = c.streams.video[0]
        s.codec_context.thread_count = 1  # FFmpeg's default (one thread per core) multiplies memory
        dur = duration or (c.duration or 0) / 1e6 or 15
        times = [0.3, 1.5, min(3.0, dur * 0.3)] + [3 + (dur - 3) * (i + 1) / 6 for i in range(5)] if dur > 6 else [dur * (i + 0.5) / 8 for i in range(8)]
        for t in times:
            try:
                c.seek(int(t / s.time_base), stream=s)
                f = next(c.decode(s), None)
            except (av.error.FFmpegError, StopIteration) as ex:  # one bad seek shouldn't sink the whole video
                print("frame failed at", t, repr(ex), flush=True)
                continue
            if f is not None:
                out.append((round(t, 1), jpeg(f.to_image())))
    return out


def audio(path):
    """Decode audio to 16kHz mono float32 for Whisper."""
    import numpy as np

    with av.open(path) as c:
        if not c.streams.audio:
            return None
        c.streams.audio[0].codec_context.thread_count = 1
        r = av.AudioResampler(format="s16", layout="mono", rate=16000)
        chunks = [rf.to_ndarray() for f in c.decode(audio=0) for rf in r.resample(f)]
    return np.concatenate(chunks, axis=1).flatten().astype(np.float32) / 32768 if chunks else None


def transcribe(path):
    global whisper
    name = os.environ.get("WHISPER_MODEL", "base")
    if name == "none":  # saves ~250MB of memory
        return None
    if not whisper:
        from faster_whisper import WhisperModel

        whisper = WhisperModel(name, compute_type="int8", cpu_threads=2)
    pcm = audio(path)
    if pcm is None or not len(pcm):
        return ""
    segs = whisper.transcribe(pcm[: 16000 * 90], beam_size=1, vad_filter=True, condition_on_previous_text=False)[0]
    return " ".join(f"[{s.start:.0f}s] {s.text.strip()}" for s in segs)


class DownloadError(Exception):
    pass


def thumbnail(url):
    """A small JPEG preview for a video link, read from the platform's own thumbnail (no download)."""
    from curl_cffi import requests as cr
    from PIL import Image

    opts = {"quiet": True, "no_warnings": True, "noplaylist": True}
    if os.environ.get("COOKIES_BROWSER"):
        opts["cookiesfrombrowser"] = (os.environ["COOKIES_BROWSER"],)
    with yt_dlp.YoutubeDL(opts) as y:
        info = y.extract_info(url, download=False, process=False)
    src = info.get("thumbnail") or next((t["url"] for t in reversed(info.get("thumbnails") or []) if t.get("url")), None)
    if not src:
        raise DownloadError("No preview for that video.")
    r = cr.get(src, impersonate="chrome", timeout=20)
    r.raise_for_status()
    img = Image.open(io.BytesIO(r.content)).convert("RGB")
    out = io.BytesIO()
    img.thumbnail((360, 640))
    img.save(out, "JPEG", quality=72, optimize=True)
    return out.getvalue()


def download(url, platform):
    """Returns (tempdir, info, video path, audio path or None). Some sites (YouTube) only serve video and audio as
    separate tracks; those get downloaded separately, since merging them would need ffmpeg."""
    opts = {
        "outtmpl": "%(id)s.%(format_id)s.%(ext)s",
        "format": "b[height<=720]/bv*[height<=720][vcodec^=avc1]/bv*[height<=720]/b",
        "quiet": True,
        "no_warnings": True,
        "noprogress": True,
        "noplaylist": True,
    }
    if platform == "YouTube":  # comment themes; other platforms need a login for comments
        opts["getcomments"] = True
        opts["extractor_args"] = {"youtube": {"max_comments": ["40", "40", "0", "0"], "comment_sort": ["top"]}}
    if os.environ.get("COOKIES_BROWSER"):
        opts["cookiesfrombrowser"] = (os.environ["COOKIES_BROWSER"],)
    tmp = tempfile.TemporaryDirectory()
    opts["paths"] = {"home": tmp.name}
    try:
        with yt_dlp.YoutubeDL(opts) as y:
            raw = y.extract_info(url, download=False, process=False)
            if raw.get("_type") in ("playlist", "multi_video"):
                raise DownloadError("That link isn't a single video.")
            if (raw.get("duration") or 0) > MAX_SECONDS:
                raise DownloadError(f"That video is over {MAX_SECONDS // 60} minutes. Try a short-form video.")
            info = y.process_ie_result(copy.deepcopy(raw), download=True)
            info["comment_count"] = raw.get("comment_count")  # with getcomments, yt-dlp overwrites it with how many it fetched
            video = y.prepare_filename(info)
        sound = None
        if info.get("acodec") == "none":
            with yt_dlp.YoutubeDL({**opts, "format": "ba[ext=m4a]/ba", "getcomments": False}) as y:
                a = y.process_ie_result(copy.deepcopy(raw), download=True)
                sound = y.prepare_filename(a)
        return tmp, info, video, sound
    except DownloadError:
        tmp.cleanup()
        raise
    except yt_dlp.utils.DownloadError as ex:
        tmp.cleanup()
        print("download failed:", url, str(ex)[:300], flush=True)
        msg = str(ex).lower()
        if "private" in msg or "login" in msg or "sign in" in msg:
            raise DownloadError("That video is private or needs a login, so Motif can't open it.")
        if "unavailable" in msg or "removed" in msg or "not found" in msg or "404" in msg:
            raise DownloadError("That video was removed or isn't available.")
        if "no video formats" in msg:
            raise DownloadError("That link is a photo post, not a video.")
        raise DownloadError(f"{platform} wouldn't let Motif download that video. Try another link.")


# ---------- Claude ----------


def ask_json(content, model_cls, max_tokens=4000):
    """Ask for JSON that fits model_cls; one retry with the validation error if it doesn't."""
    messages = [{"role": "user", "content": content}]
    for attempt in range(3):
        msg = client.messages.create(model=MODEL, max_tokens=max_tokens, messages=messages)
        text = next((b.text for b in msg.content if b.type == "text"), "")
        try:
            m = re.search(r"\{.*\}", text, re.S)
            return model_cls.model_validate(json.loads(m.group(0) if m else text))
        except (ValueError, ValidationError, AttributeError) as ex:
            if attempt == 2:
                raise
            messages += [
                {"role": "assistant", "content": text},
                {"role": "user", "content": f"That JSON didn't match the format ({str(ex)[:500]}). Return ONLY the corrected JSON."},
            ]


ElementKey = Literal["hook", "imagery", "audio", "caption", "cta"]


class Element(BaseModel):
    key: ElementKey
    frame: int = Field(ge=0)
    start: float = Field(ge=0)
    end: float = Field(ge=0)
    what: str
    why: str


class Pattern(BaseModel):
    observation: str
    evidence: str


def _cut(cls, v, info):
    return v[: LIMITS[info.field_name]] if isinstance(v, list) else v


def trim(names):
    """Cut an over-long list down instead of rejecting the whole answer."""
    return field_validator(*names, mode="before")(_cut)


LIMITS = {"tags": 6, "patterns": 6, "comment_themes": 5, "hashtags": 8}


class BreakdownAI(BaseModel):
    title: str
    summary: str
    format: str
    tags: list[str] = Field(default_factory=list)
    elements: list[Element] = Field(min_length=5)
    patterns: list[Pattern] = Field(min_length=2)
    comment_themes: list[str] = Field(default_factory=list)
    _trim = trim(["tags", "patterns", "comment_themes"])

    @field_validator("elements")
    @classmethod
    def one_of_each(cls, v):
        """Exactly one of each element, in order: hook, imagery, audio, caption, cta."""
        by = {}
        for e in v:
            by.setdefault(e.key, e)
        missing = [k for k in ElementKey.__args__ if k not in by]
        if missing:
            raise ValueError(f"missing elements: {missing}")
        return [by[k] for k in ElementKey.__args__]


def mmss(t):
    t = int(t or 0)
    return f"{t // 60}:{t % 60:02d}"


def breakdown(url, on_stage=lambda s: None):
    platform, _ = platform_of(url)
    with heavy:
        on_stage("download")
        tmp, info, path, sound = download(url, platform)
        try:
            on_stage("frames")
            duration = info.get("duration") or length(path)
            shots = frames(path, duration)
            on_stage("transcribe")
            transcript = transcribe(sound or path)
        finally:
            tmp.cleanup()
    if not shots:
        raise DownloadError("Motif couldn't read any frames from that video.")

    stats = {k: info.get(k) for k in ["view_count", "like_count", "comment_count", "repost_count", "channel_follower_count"]}
    comments = [c.get("text", "")[:300] for c in (info.get("comments") or [])][:40]
    caption = (info.get("description") or "")[:2000]
    on_stage("analyze")

    content = []
    for i, (t, b64) in enumerate(shots):
        content.append({"type": "text", "text": f"Frame {i} at {t}s"})
        content.append({"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": b64}})
    content.append(
        {
            "type": "text",
            "text": f"""These frames are from a {platform} video, {duration or "unknown"} seconds long.
Title: {info.get("title") or ""}
Creator: {info.get("uploader") or info.get("channel") or ""}
Caption: {caption}
Engagement: {json.dumps(stats)}
{f"Audio transcript with timestamps: {transcript[:4000]}" if transcript else "The audio has no speech (music or sound only)." if transcript == "" else "Audio wasn't transcribed. Judge audio from the visuals and caption, and say plainly when you're inferring it."}
{f"Top comments: {json.dumps(comments)}" if comments else "No comments available."}

You are a short-form content strategist. Break down this video's structure so a small team or nonprofit could reuse it.
For each of these 5 elements, in this order: hook, imagery, audio, caption, cta
- frame: the index of the frame that best shows it
- start, end: seconds where it happens (caption and cta can span the video)
- what: 1-2 sentences, concretely what happens (shot type, text on screen and where, pacing, sound)
- why: 1-2 sentences on why it works, grounded in what is observable. No guesses about the creator's intent.

patterns: 3-5 objective observations a strategist could verify by watching or from the numbers, e.g.
"Text appears on screen within the first second", "Comments mostly ask where to buy the product (12 of 40)",
"8 cuts in the first 5 seconds". Each has evidence: the frame, timestamp, count or number it comes from.
Never write hypotheses like "saturation grabs attention" or claims about what causes engagement.

comment_themes: up to 4 short themes from the comments, with rough counts, or [] if there are none.
tags: 3-5 short lowercase format tags (e.g. "talking head", "recipe", "trending audio").
format: one short phrase, e.g. "15s vertical recipe demo". title: the video's title, cleaned up and short.
Write in plain, short sentences. Sentence case. No all caps.

Return ONLY JSON:
{{"title": "", "summary": "1 sentence", "format": "", "tags": [],
 "elements": [{{"key": "hook", "frame": 0, "start": 0, "end": 3, "what": "", "why": ""}}],
 "patterns": [{{"observation": "", "evidence": ""}}], "comment_themes": []}}""",
        }
    )
    ai = ask_json(content, BreakdownAI)
    elements = [{**e.model_dump(), "frame": min(e.frame, len(shots) - 1)} for e in ai.elements]
    views = stats["view_count"]
    inter = sum(stats[k] or 0 for k in ["like_count", "comment_count", "repost_count"])
    return {
        "url": url,
        "platform": platform,
        "title": ai.title,
        "summary": ai.summary,
        "format": ai.format,
        "tags": ai.tags,
        "creator": info.get("uploader") or info.get("channel") or "",
        "duration": duration,
        "uploaded": info.get("upload_date") or "",
        "stats": {**stats, "engagement_rate": round(inter / views * 100, 2) if views and inter else None},
        "thumb": small(shots[0][1]),
        # every sampled frame, so the timeline can scrub through them when the platform's player can't seek
        "frames": {str(i): small(b64) for i, (t, b64) in enumerate(shots)},
        "frame_times": {str(i): t for i, (t, b64) in enumerate(shots)},
        "elements": elements,
        "patterns": [p.model_dump() for p in ai.patterns],
        "comment_themes": ai.comment_themes,
        "transcribed": transcript is not None,
        "analyzed_at": int(time.time()),
    }


class Beat(BaseModel):
    beat: str
    time: str
    shot: str
    on_screen: str
    audio: str


class Variation(BaseModel):
    title: str
    angle: str
    length_seconds: int = Field(ge=1, le=600)
    why_it_fits: str
    needs: str
    beats: list[Beat] = Field(min_length=3, max_length=12)
    caption: str
    cta: str
    hashtags: list[str] = Field(default_factory=list)
    _trim = trim(["hashtags"])


class ScriptsAI(BaseModel):
    variations: list[Variation] = Field(min_length=3)

    @field_validator("variations")
    @classmethod
    def three(cls, v):
        return v[:3]


def scripts(ref, brand):
    slim = {k: ref.get(k) for k in ["platform", "title", "summary", "format", "duration", "elements", "patterns", "comment_themes"]}
    for e in slim["elements"] or []:
        e.pop("frame", None)
    out = ask_json(
        [
            {
                "type": "text",
                "text": f"""Here is the structure of a reference video that performed well:
{json.dumps(slim)}

Here is the brand that wants to use it:
{json.dumps(brand)}

Write 3 different script variations that keep the reference's structure (its hook style, pacing, imagery approach,
audio approach, caption style and call to action) but rebuild it entirely around this brand, its audience and its
campaign goal. Each variation takes a different angle on the brand's story.
Respect the team's bandwidth: if they're one person with a phone and no editing skills, every shot must be
filmable and editable by one person with a phone. Only use gear and skills they have, unless you say so in needs.
Don't copy the reference's content, only its structure.

Per variation:
- title: short working title for the video. angle: 1 sentence on the story angle.
- length_seconds, why_it_fits: 1-2 sentences tying it to the brand's goal and audience.
- needs: gear, people and skills needed, in one short line.
- beats: 4-7 rows in order, mirroring the reference's beats. time like "0:00–0:03". shot: what the camera sees.
  on_screen: exact text on screen, or "None". audio: exact voiceover/dialogue in quotes, or the sound/music cue.
- caption: the post caption, ready to paste. cta: the call to action. hashtags: 3-6, without #.
Plain, short, specific language. Sentence case. No all caps.

Return ONLY JSON: {{"variations": [{{"title": "", "angle": "", "length_seconds": 30, "why_it_fits": "", "needs": "",
"beats": [{{"beat": "Hook", "time": "", "shot": "", "on_screen": "", "audio": ""}}], "caption": "", "cta": "", "hashtags": []}}]}}""",
            }
        ],
        ScriptsAI,
        max_tokens=6000,
    )
    return out.model_dump()
