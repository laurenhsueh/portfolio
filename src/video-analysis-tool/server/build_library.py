"""Builds the "Need a starting point?" library: the most-watched Shorts from well-known organizations in each
industry, tagged by Claude so Motif can match them to a brand. Run by hand now and then (not by the server):

    .venv/bin/python build_library.py

Writes ../library.json, which the page bundles. Reads ANTHROPIC_API_KEY from .env like the server does."""
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import Literal

import yt_dlp
from pydantic import BaseModel, Field

import analysis  # loads .env and the Claude client

PER_CHANNEL = 4
MIN_VIEWS = 20_000
CHANNELS = {
    "Medical": ["MayoClinic", "ClevelandClinic", "JohnsHopkinsMedicine"],
    "Health": ["headspace", "PlanetFitness", "WHO"],
    "Food": ["bonappetit", "Starbucks", "chipotle", "Dominos"],
    "Books": ["BarnesandNoble", "PenguinRandomHouse", "scholastic"],
    "School": ["harvard", "stanford", "khanacademy"],
    "Sports": ["NBA", "redbull", "nike"],
    "Science": ["NASA", "NatGeo", "SciShow"],
    "Tech": ["Duolingo", "Google", "canva"],
    "Nonprofit": ["charitywater", "WorldFoodProgramme", "unicef", "savethechildren", "habitatforhumanity"],
    "Entertainment": ["Netflix", "Spotify"],
}


def top_shorts(handle):
    try:
        with yt_dlp.YoutubeDL({"quiet": True, "no_warnings": True, "extract_flat": True, "playlistend": 400}) as y:
            info = y.extract_info(f"https://www.youtube.com/@{handle}/shorts", download=False)
    except Exception as ex:
        print("skip", handle, str(ex)[:80])
        return []
    org = info.get("channel") or info.get("uploader") or handle
    es = sorted(info.get("entries") or [], key=lambda e: -(e.get("view_count") or 0))
    out = [
        {"id": e["id"], "org": org, "title": e.get("title") or "", "n": e["view_count"]}
        for e in es
        if (e.get("view_count") or 0) >= MIN_VIEWS and e.get("id")
    ][:PER_CHANNEL]
    print(f"{handle}: {len(out)} of {len(es)}")
    return out


Goal = Literal[
    "Increase reach",
    "Build trust and credibility",
    "Sell a product",
    "Drive traffic to a site",
    "Move followers to channels you own",
]


class Tagged(BaseModel):
    id: str
    title: str = Field(description="the video's title, cleaned up: sentence case, no hashtags or emoji, max 60 chars")
    goals: list[Goal] = Field(min_length=1, max_length=2)
    tags: list[str] = Field(min_length=2, max_length=4, description="format words, lowercase")
    needs: list[Literal["on-camera talent", "video editing", "animation", "special gear", "phone only"]] = Field(
        min_length=1, max_length=3
    )


class Tags(BaseModel):
    videos: list[Tagged]


def main():
    jobs = [(ind, h) for ind, hs in CHANNELS.items() for h in hs]
    with ThreadPoolExecutor(6) as ex:
        found = list(ex.map(lambda j: [{**v, "industry": j[0]} for v in top_shorts(j[1])], jobs))
    videos = {v["id"]: v for vs in found for v in vs}
    listing = "\n".join(f'{v["id"]} | {v["org"]} | {v["industry"]} | {v["title"]}' for v in videos.values())
    tags = analysis.ask_json(
        f"""Tag each short-form video below for a tool that recommends reference videos to small brands.
For each: a cleaned title; the 1–2 goals it serves best; 2–4 lowercase format tags from this vocabulary where they
fit (tutorial, how-to, explainer, expert, day in the life, behind the scenes, story, emotional, impact, humor, skit,
trend, challenge, reaction, product demo, launch, recipe, overhead, tour, pov, people, animation, celebrity, music,
comparison, satisfying, education); and what it takes to make one like it.
Judge only from the title and the organization.
"goals" must use these exact strings: "Increase reach", "Build trust and credibility", "Sell a product",
"Drive traffic to a site", "Move followers to channels you own".
"needs" is a JSON list of 1–3 of these exact strings: "on-camera talent", "video editing", "animation",
"special gear", "phone only". No sentences.
Return only JSON: {{"videos": [{{"id": "...", "title": "...", "goals": ["..."], "tags": ["..."], "needs": ["..."]}}]}}

{listing}""",
        Tags,
        max_tokens=16000,
    )
    out = []
    for t in tags.videos:
        v = videos.get(t.id)
        if v:
            out.append({**v, **t.model_dump(), "platform": "YouTube"})
    path = Path(__file__).resolve().parent.parent / "library.json"
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    print(f"wrote {len(out)} videos to {path}")


if __name__ == "__main__":
    main()
