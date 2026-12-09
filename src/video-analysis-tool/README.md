# Motif

Start with a reference video, see what makes it work, then get scripts for your own brand.
Unlisted page (not linked anywhere) at `laurenhsueh.com/garden/video-analysis-tool`. Design: "SMI Final Project" in Figma.

Flow: Home (paste one or more links, split by new lines, commas or spaces) → a breakdown per link (hook, imagery,
audio, caption, call to action, each with a player bar that highlights its part, plus objective patterns) → pick a
brand → 3 editable script variations. Breakdowns and scripts run as server jobs, so people can leave and come back:
an activity button in the menu bar shows live progress, a notice with Open appears when something finishes off-screen,
and Home's "Your videos" row shows each video's status. The Motif wordmark is home; Brands and Scripts (saved items)
are the menu bar sections. Brands, projects and starred items are saved in the browser (localStorage), with no
accounts. "Need a starting point?" ranks real reels and Shorts (in `data.js`) by the brand's industry and goal and by
what's been broken down before. Instagram and TikTok previews come from the server's `/thumb` route.

- `VideoTool.jsx` the page, its back/home navigation and the job runner. `home.jsx` Home. `brands.jsx` brands.
  `screens.jsx` brand form, breakdown, scripts (and the script editor), saved. `player.jsx` the player bars.
  `ui.jsx` shared components.
- `api.js` server calls. `data.js` option lists and the "Need a starting point?" videos. `storage.js` saved items.
- `motif.css` all styles: brand, 8pt spacing and motion tokens at the top.
- `server/` the analysis API (FastAPI). GitHub Pages can't run code or keep an API key secret, so it runs separately.
  `analysis.py` downloads the video (yt-dlp), pulls frames, transcribes the audio and asks Claude for the breakdown
  and scripts. `app.py` is the web API, with rate limits and an optional access code.

## Run locally

```bash
cd src/video-analysis-tool/server
cp .env.example .env            # then paste your Anthropic API key into .env
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app:app --port 8000
```

Then `npm run dev` in the site and open `http://localhost:5173/garden/video-analysis-tool`.

## Put it online (Render)

1. On render.com: **New → Web Service** → pick this repo. Root Directory: `src/video-analysis-tool/server`.
   Runtime: **Docker**.
2. Environment variables: `ANTHROPIC_API_KEY` (required). Optional: `JOB_TTL_HOURS` (default 24) for how long finished
   work can be picked up, `ACCESS_CODE` to make visitors enter a code,
   `RUNS_PER_IP_PER_DAY` (default 20) and `RUNS_PER_DAY` (default 200) to cap spending. A breakdown and a set of
   scripts each count as one run.
3. Put the service URL in `config.js`, then deploy the site.

Jobs live in the server's memory, so a restart or deploy forgets them; the page then starts them again.
Free servers sleep when idle, so the first visit takes up to a minute to wake it (the page says so and waits).
Audio transcription is off on the server by default (`WHISPER_MODEL=none` in the Dockerfile) because it needs about
250MB more memory than Render's free plan has; set `WHISPER_MODEL=base` on a plan with 1GB+.
Instagram and TikTok sometimes block downloads from cloud servers; when that happens the page says so.
