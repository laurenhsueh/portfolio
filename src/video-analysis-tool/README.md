# Video analysis tool

Unlisted page (not linked anywhere) at `laurenhsueh.com/#/garden/video-analysis-tool`. The page (`VideoTool.jsx`) is part of the site; the analysis runs on a
separate Python server (`server/`), because GitHub Pages can't run code or keep an API key secret.

## Run locally
```bash
cd src/video-analysis-tool/server
cp .env.example .env            # then paste your Anthropic API key into .env
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn app:app --port 8000
```
Then `npm run dev` in the site and open `http://localhost:5173/#/garden/video-analysis-tool`.

## Put it online (Render, free plan)
1. Push this repo to GitHub, then on render.com: **New → Web Service** → pick this repo.
2. Root Directory: `src/video-analysis-tool/server`. Runtime: **Docker**. Plan: Free.
3. Environment variables: `ANTHROPIC_API_KEY` (required). Optional: `ACCESS_CODE` to make visitors enter a code,
   `VIDEOS_PER_IP_PER_DAY` (default 30) and `VIDEOS_PER_DAY` (default 300) to cap spending.
4. Copy the service URL (like `https://video-analysis-tool-xxxx.onrender.com`) into `config.js`, then deploy the site.

Free servers sleep when idle, so the first visit takes up to a minute to wake it. Instagram sometimes blocks
downloads from cloud servers; if most videos fail online, that's why.
