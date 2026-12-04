"""Content pillar analysis core, used by app.py (the web API).
Also works alone: put reel links in links.txt (one per line), then: python3 pillars.py"""
import base64, csv, html, io, json, os, re, sys, tempfile, threading, time
from pathlib import Path

HERE = Path(__file__).parent
CACHE = HERE / "results.json"
MODEL = "claude-sonnet-5-5"  # pillars and brand ideas
FAST_MODEL = os.environ.get("ANALYZE_MODEL", "claude-haiku-5-5")  # per-video breakdowns: many calls, speed matters
COLS = ["description", "medium", "visual_hook", "audio_hook", "value", "cta", "purpose", "series"]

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

client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY
whisper = None
# Downloading and decoding is the memory-heavy part: cap how many videos do it at once (Render free = 512MB)
heavy = threading.BoundedSemaphore(int(os.environ.get("MAX_PARALLEL", 2)))


def ask_json(content, max_tokens=1500, model=MODEL):
    msg = client.messages.create(model=model, max_tokens=max_tokens, messages=[{"role": "user", "content": content}])
    text = next(b.text for b in msg.content if b.type == "text")
    return json.loads(re.search(r"\{.*\}", text, re.S).group(0))


def frames(path, n_spread=4):
    """2 frames from the hook (first 3s) + n_spread across the video, as small base64 JPEGs."""
    out = []
    with av.open(path) as c:
        s = c.streams.video[0]
        s.codec_context.thread_count = 1  # FFmpeg's default (one thread per core) multiplies memory
        dur = (c.duration or 0) / 1e6 or 15
        times = [0.3, 2.0] + [dur * (i + 1) / (n_spread + 1) for i in range(n_spread)]
        for t in times:
            c.seek(int(t / s.time_base), stream=s)
            f = next(c.decode(s), None)
            if f is None:
                continue
            img = f.to_image()
            img.thumbnail((512, 512))
            buf = io.BytesIO()
            img.save(buf, "JPEG", quality=70)
            out.append(base64.b64encode(buf.getvalue()).decode())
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


def analyze(url):
    global whisper
    t = [time.time()]
    lap = lambda: t.append(time.time()) or f"{t[-1] - t[-2]:.1f}s"
    opts = {"outtmpl": "%(id)s.%(ext)s", "format": "best[ext=mp4]/best", "quiet": True, "no_warnings": True, "noprogress": True}
    if os.environ.get("COOKIES_BROWSER"):
        opts["cookiesfrombrowser"] = (os.environ["COOKIES_BROWSER"],)
    with heavy, tempfile.TemporaryDirectory() as tmp:
        opts["paths"] = {"home": tmp}
        with yt_dlp.YoutubeDL(opts) as y:
            info = y.extract_info(url, download=True)
            path = y.prepare_filename(info)
        timing = {"download": lap()}
        imgs = frames(path)
        timing["frames"] = lap()
        use_whisper = os.environ.get("WHISPER_MODEL", "base") != "none"  # "none" saves ~250MB
        if use_whisper and not whisper:
            from faster_whisper import WhisperModel

        whisper = whisper or (use_whisper and WhisperModel(os.environ.get("WHISPER_MODEL", "base"), compute_type="int8", cpu_threads=2))
        pcm = audio(path) if whisper else None
        transcript = " ".join(s.text.strip() for s in whisper.transcribe(pcm[: 16000 * 60], beam_size=1, vad_filter=True, condition_on_previous_text=False)[0]) if pcm is not None and len(pcm) else ""
        timing["transcribe"] = lap()
    caption = info.get("description") or ""
    content = [{"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": d}} for d in imgs]
    content.append({"type": "text", "text": f"""These are frames from an Instagram video (first 2 frames = first 3 seconds, the hook; the rest are spread across the video).
Caption: {caption[:1500]}
{f"Audio transcript (may be empty if it's music only): {transcript[:3000]}" if whisper else "Audio was not transcribed: judge the audio hook from the caption and visuals, and say when you are inferring it."}

Break this video down like a social media content strategist. Return ONLY JSON with these keys:
description (1 sentence of what happens), medium (Reel/Post/Story/Carousel), visual_hook (what grabs attention in the first seconds),
audio_hook (music/voiceover/trending audio and how it hooks), value (what the viewer gets: education, entertainment, inspiration, etc.),
cta (call to action, or "None"), purpose (the creator's strategic goal), series (a short recurring-format label this could belong to)."""})
    row = ask_json(content, model=FAST_MODEL)
    timing["claude"] = lap()
    print("timing", url, timing, f"total {t[-1] - t[0]:.1f}s", flush=True)
    row.update(url=url, creator=info.get("uploader") or "", thumb=imgs[0] if imgs else "")
    return row


def find_pillars(rows):
    slim = [{"i": i, **{k: r.get(k, "") for k in COLS}} for i, r in enumerate(rows)]
    return ask_json([{"type": "text", "text": f"""Here are breakdowns of {len(rows)} saved Instagram videos:
{json.dumps(slim)}

Group them into 3-6 CONTENT PILLARS (the recurring categories/content directions, e.g. "Dancer Spotlight", "Event Advertising", "Funny Moments/Trends").
Return ONLY JSON:
{{"pillars": [{{"name": "...", "definition": "1 sentence"}}],
 "assign": {{"<i>": "<pillar name>"}},
 "analysis": {{"What were the core content pillars?": "...", "Which series anchored the content?": "...",
   "What mediums/formats were prioritized?": "...", "What hooks/visuals consistently showed up?": "...",
   "What kinds of stories were told across the content?": "...", "Any other interesting observations?": "..."}}}}"""}], 4000)


def recommend(rows, pillars, brand):
    slim = [{k: r.get(k, "") for k in ["description", "visual_hook", "audio_hook", "value", "pillar"]} for r in rows]
    return ask_json([{"type": "text", "text": f"""A creator saved these Instagram videos as inspiration:
{json.dumps(slim)}
Content pillars found in them: {json.dumps(pillars)}

The creator's own brand: {brand[:2000]}

Recommend how this creator should use this inspiration for THEIR brand. Be specific to the brand, not generic.
Return ONLY JSON:
{{"pillars": [{{"name": "a content pillar for their brand", "why": "1 sentence: why it fits the brand and which inspiration it draws from"}}],
 "ideas": [{{"title": "short video idea", "pillar": "one of your pillar names", "format": "Reel/Story/Post/Carousel",
            "hook": "what happens in the first 3 seconds", "why": "1 sentence"}}]}}
Give 3-5 pillars and 6-8 ideas."""}], 4000)


def report(rows, p):
    e = html.escape
    out = ["<html><head><meta charset=utf-8><title>Content Pillars</title><style>body{font:14px system-ui;max-width:1100px;margin:24px auto;padding:0 16px}"
           "table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:6px;vertical-align:top;text-align:left}img{width:90px}h2{margin-top:32px}</style></head><body>",
           f"<h1>Content Pillars ({len(rows)} videos)</h1><h2>Analysis</h2>"]
    for q, a in p["analysis"].items():
        out.append(f"<p><b>{e(q)}</b><br>{e(str(a))}</p>")
    for pil in p["pillars"]:
        mine = [r for r in rows if r.get("pillar") == pil["name"]]
        out.append(f"<h2>{e(pil['name'])} — {len(mine)} ({100*len(mine)//max(len(rows),1)}%)</h2><p>{e(pil['definition'])}</p><table><tr><th></th>"
                   + "".join(f"<th>{c.replace('_',' ').title()}</th>" for c in COLS) + "</tr>")
        for r in mine:
            img = f"<a href='{e(r['url'])}'><img src='data:image/jpeg;base64,{r['thumb']}'></a>" if r.get("thumb") else f"<a href='{e(r['url'])}'>link</a>"
            out.append(f"<tr><td>{img}</td>" + "".join(f"<td>{e(str(r.get(c,'')))}</td>" for c in COLS) + "</tr>")
        out.append("</table>")
    (HERE / "report.html").write_text("".join(out) + "</body></html>")


def main():
    links = [l.strip() for l in (HERE / "links.txt").read_text().splitlines() if l.strip().startswith("http")]
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    for i, url in enumerate(links, 1):
        if url in cache:
            continue
        print(f"[{i}/{len(links)}] {url}")
        try:
            cache[url] = analyze(url)
            CACHE.write_text(json.dumps(cache))
        except Exception as ex:
            print(f"   failed: {ex}")
    rows = [cache[u] for u in links if u in cache]
    if not rows:
        sys.exit("No videos analyzed.")
    print("Finding pillars...")
    p = find_pillars(rows)
    for i, r in enumerate(rows):
        r["pillar"] = p["assign"].get(str(i), "Unassigned")
    report(rows, p)
    with open(HERE / "breakdown.csv", "w", newline="") as f:  # Grid Breakdown column order
        w = csv.writer(f)
        w.writerow(["Reference", "Content Pillar", "Description", "Medium", "Series", "Purpose", "Visual Hook", "Audio Hook", "Value (Body)", "CTA (if present)"])
        for r in rows:
            w.writerow([r["url"], r["pillar"], r.get("description"), r.get("medium"), r.get("series"), r.get("purpose"), r.get("visual_hook"), r.get("audio_hook"), r.get("value"), r.get("cta")])
    print("Done: open report.html (paste breakdown.csv into your sheet)")


if __name__ == "__main__":
    main()
