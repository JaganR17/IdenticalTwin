"""FastAPI service for the Statistical Twin Solar System and composite twin lookups."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).resolve().parents[2]
DATA_PATH = ROOT_DIR / "data" / "processed" / "players_galaxy.json"

app = FastAPI(title="Identical Twin API", version="1.2.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET"],
    allow_headers=["*"],
)

_CACHE: dict[str, Any] | None = None


def _load_bundle() -> dict[str, Any]:
    global _CACHE
    if _CACHE is None:
        if not DATA_PATH.exists():
            raise HTTPException(
                status_code=503,
                detail="Processed galaxy dataset missing. Run backend/pipeline/ingest.py.",
            )
        _CACHE = json.loads(DATA_PATH.read_text(encoding="utf-8"))
    return _CACHE


@app.get("/api/health")
def health() -> dict[str, Any]:
    bundle = _load_bundle()
    return {"status": "ok", "meta": bundle["meta"]}


@app.get("/api/galaxy")
def get_galaxy() -> dict[str, Any]:
    return _load_bundle()


@app.get("/api/players/{player_id}/twins")
def get_player_twins(
    player_id: str,
    limit: int = Query(10, ge=1, le=10),
) -> dict[str, Any]:
    bundle = _load_bundle()
    by_id = {p["id"]: p for p in bundle["players"]}
    target = by_id.get(player_id)
    if not target:
        raise HTTPException(status_code=404, detail=f"Player '{player_id}' not found")

    matches = []
    for item in target["twins"][:limit]:
        peer = by_id.get(item["id"])
        if peer:
            matches.append(
                {
                    "id": peer["id"],
                    "name": peer["name"],
                    "nation": peer["nation"],
                    "position": peer["position"],
                    "positionLabel": peer["positionLabel"],
                    "roleFamily": peer["roleFamily"],
                    "roleProfileTitle": peer["roleProfileTitle"],
                    "age": peer["age"],
                    "squad": peer["squad"],
                    "league": peer["league"],
                    "similarity": item["similarity"],
                    "playstyleSimilarity": item["playstyleSimilarity"],
                    "outputSimilarity": item["outputSimilarity"],
                    "drivers": item["drivers"],
                    "radar": peer["radar"],
                    "metrics": peer["metrics"],
                }
            )

    return {"player": target, "twins": matches}
