"""3-season equal-weighted data ingestion, strict role Z-scoring, and composite twin computation."""

from __future__ import annotations

import json
import math
import re
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.metrics.pairwise import cosine_similarity, euclidean_distances

ROOT_DIR = Path(__file__).resolve().parents[2]
RAW_DIR = ROOT_DIR / "data" / "raw"
PROCESSED_DIR = ROOT_DIR / "data" / "processed"
FRONTEND_PUBLIC_DATA = ROOT_DIR / "frontend" / "public" / "data"

MIN_MINUTES_PER_SEASON = 270
MIN_TOTAL_MINUTES = 900

POSITION_MAP = {
    "GB": "GK",
    "GK": "GK",
    "DF": "DF",
    "DF,MF": "DM",
    "MF,DF": "DM",
    "MT,DF": "DM",
    "DF,FW": "DF",
    "FW,DF": "DF",
    "MF": "MF",
    "MT": "MF",
    "MF,FW": "AM",
    "FW,MF": "AM",
    "MT,AT": "AM",
    "FW": "FW",
    "AT": "FW",
}

POSITION_LABELS = {
    "GK": "Goalkeeper",
    "DF": "Defender",
    "DM": "Defensive Mid / Wingback",
    "MF": "Central Midfielder",
    "AM": "Attacking Mid / Winger",
    "FW": "Forward / Striker",
}

ROLE_FAMILIES = {
    "FW": "attack",
    "AM": "attack",
    "MF": "midfield",
    "DM": "midfield",
    "DF": "defense",
    "GK": "goalkeeper",
}

# Built strictly from columns present across all 3 seasons (2024-25, 2025-26, 2026-27)
ROLE_SPECS: dict[str, dict[str, Any]] = {
    "attack": {
        "title": "Attacking Profile",
        "metrics": [
            ("goals_p90", "Goals / 90", False),
            ("np_goals_p90", "Non-Pen Goals / 90", False),
            ("assists_p90", "Assists / 90", False),
            ("shots_p90", "Shots / 90", False),
            ("sot_p90", "Shots on Target / 90", False),
            ("sot_pct", "Shot Accuracy %", False),
            ("goals_per_shot", "Goals / Shot", False),
            ("crosses_p90", "Crosses / 90", False),
            ("fouls_drawn_p90", "Fouls Drawn / 90", False),
            ("plus_minus_p90", "Team +/- per 90", False),
        ],
        "radar": [
            ("goals_p90", "Goals / 90"),
            ("np_goals_p90", "Non-Pen G/90"),
            ("assists_p90", "Assists / 90"),
            ("shots_p90", "Shots / 90"),
            ("sot_pct", "Shot Acc %"),
            ("fouls_drawn_p90", "Fouls Drawn"),
        ],
    },
    "midfield": {
        "title": "Midfield Engine Profile",
        "metrics": [
            ("assists_p90", "Assists / 90", False),
            ("np_ga_p90", "Non-Pen G+A / 90", False),
            ("shots_p90", "Shots / 90", False),
            ("crosses_p90", "Crosses / 90", False),
            ("tackles_won_p90", "Tackles Won / 90", False),
            ("interceptions_p90", "Interceptions / 90", False),
            ("tkl_int_p90", "Tackles + Int / 90", False),
            ("fouls_drawn_p90", "Fouls Drawn / 90", False),
            ("fouls_comm_p90", "Fouls Comm. / 90", False),
            ("on_off_p90", "Team On-Off / 90", False),
        ],
        "radar": [
            ("assists_p90", "Assists / 90"),
            ("np_ga_p90", "Non-Pen G+A"),
            ("crosses_p90", "Crosses / 90"),
            ("tackles_won_p90", "Tackles Won"),
            ("interceptions_p90", "Interceptions"),
            ("fouls_drawn_p90", "Fouls Drawn"),
        ],
    },
    "defense": {
        "title": "Defensive Profile",
        "metrics": [
            ("tackles_won_p90", "Tackles Won / 90", False),
            ("interceptions_p90", "Interceptions / 90", False),
            ("tkl_int_p90", "Tackles + Int / 90", False),
            ("fouls_comm_p90", "Fouls / 90", False),
            ("cards_p90", "Cards / 90", False),
            ("crosses_p90", "Overlaps (Crs) / 90", False),
            ("team_ga_p90", "Team GA / 90", True),
            ("plus_minus_p90", "Team +/- per 90", False),
            ("min_pct", "Minutes Share %", False),
            ("ppm", "Points / Match", False),
        ],
        "radar": [
            ("tackles_won_p90", "Tackles Won"),
            ("interceptions_p90", "Interceptions"),
            ("tkl_int_p90", "Tackles + Int"),
            ("crosses_p90", "Overlaps / 90"),
            ("plus_minus_p90", "Team +/- 90"),
            ("min_pct", "Minutes %"),
        ],
    },
    "goalkeeper": {
        "title": "Goalkeeping Profile",
        "metrics": [
            ("gk_save_pct", "Save %", False),
            ("gk_cs_pct", "Clean Sheet %", False),
            ("gk_ga_p90", "Goals Against / 90", True),
            ("gk_saves_p90", "Saves / 90", False),
            ("gk_sota_p90", "Shots Faced / 90", False),
            ("gk_pen_save_pct", "Penalty Save %", False),
            ("gk_win_pct", "Win %", False),
            ("ppm", "Points / Match", False),
        ],
        "radar": [
            ("gk_save_pct", "Save %"),
            ("gk_cs_pct", "Clean Sheet %"),
            ("gk_ga_p90", "GA / 90 (Inv)"),
            ("gk_saves_p90", "Saves / 90"),
            ("gk_sota_p90", "Shots Faced"),
            ("gk_win_pct", "Win %"),
        ],
    },
}

ALL_METRIC_COLS = sorted(
    {col for spec in ROLE_SPECS.values() for col, _, _ in spec["metrics"]}
)


def _parse_numeric(series: pd.Series) -> pd.Series:
    if pd.api.types.is_numeric_dtype(series):
        return pd.to_numeric(series, errors="coerce").fillna(0.0)
    cleaned = series.astype(str).str.replace(",", "", regex=False).str.strip()
    return pd.to_numeric(cleaned, errors="coerce").fillna(0.0)


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or "player"


def _normalize_position(raw_pos: Any) -> str:
    if pd.isna(raw_pos):
        return "MF"
    key = str(raw_pos).strip().upper().replace(" ", "")
    if key in POSITION_MAP:
        return POSITION_MAP[key]
    primary = key.split(",")[0]
    return POSITION_MAP.get(primary, "MF")


def _clean_league(raw_comp: str) -> str:
    cleaned = re.sub(r"^[a-z]{2,3}\s+", "", raw_comp.strip())
    return cleaned or "Big 5 Europe"


def _extract_season_label(path: Path) -> str:
    match = re.search(r"(20\d{2})[_-](20\d{2})", path.name)
    if match:
        return f"{match.group(1)}-{match.group(2)}"
    return "2024-2025"


def _standardize_dataframe(df: pd.DataFrame, season_label: str) -> pd.DataFrame:
    """Normalize season FBref CSVs into unified per-90 & percentage metrics."""
    col_lookup = {c.strip(): c for c in df.columns}

    def pick(*names: str, default: float = 0.0) -> pd.Series:
        for name in names:
            if name in col_lookup:
                return _parse_numeric(df[col_lookup[name]])
        return pd.Series(default, index=df.index, dtype=float)

    def pick_str(*names: str, default: str = "") -> pd.Series:
        for name in names:
            if name in col_lookup:
                return df[col_lookup[name]].fillna(default).astype(str).str.strip()
        return pd.Series(default, index=df.index, dtype=str)

    out = pd.DataFrame()
    out["player"] = pick_str("Player", "player")
    out["nation"] = pick_str("Nation", "nation", default="UNK").str.split().str[-1]
    out["raw_pos"] = pick_str("Pos", "Position", "position", default="MF")
    out["position"] = out["raw_pos"].apply(_normalize_position)
    out["age"] = pick("Age", "age", default=24.0)
    out["squad"] = pick_str("Squad", "Team", "squad", default="")
    out["league"] = pick_str("Comp", "League", "league", default="Big 5 Europe").apply(_clean_league)
    out["season"] = season_label

    out["matches"] = pick("MP", "Matches Played", "Matches")
    out["minutes"] = pick("Min", "Minutes", "minutes")
    nineties = pick("90s", "90s Played")
    out["nineties"] = np.where(nineties > 0, nineties, out["minutes"] / 90.0)

    out["goals"] = pick("Gls", "Goals")
    out["np_goals"] = pick("G-PK", "Non-Penalty Goals")
    out["assists"] = pick("Ast", "Assists")
    out["np_ga"] = pick("G+A-PK")
    out["shots"] = pick("Sh")
    out["sot"] = pick("SoT")
    out["crosses"] = pick("Crs")
    out["fouls_drawn"] = pick("Fld")
    out["fouls_comm"] = pick("Fls")
    out["yellow_cards"] = pick("CrdY")
    out["red_cards"] = pick("CrdR")
    out["tackles_won"] = pick("TklW")
    out["interceptions"] = pick("Int")
    out["on_ga"] = pick("onGA")

    out["gk_saves"] = pick("Saves")
    out["gk_sota"] = pick("SoTA")
    out["gk_wins"] = pick("W")
    out["gk_mp"] = pick("MP_stats_keeper")
    out["gk_pk_att"] = pick("PKatt_stats_keeper")
    out["gk_pk_sv"] = pick("PKsv")

    # Minute-weighted rate/percentage columns
    weighted_cols = {
        "sot_pct_raw": pick("SoT%"),
        "g_per_sh_raw": pick("G/Sh"),
        "pm90_raw": pick("+/-90"),
        "on_off_raw": pick("On-Off"),
        "min_pct_raw": pick("Min%"),
        "ppm_raw": pick("PPM"),
        "gk_save_pct_raw": pick("Save%"),
        "gk_cs_pct_raw": pick("CS%"),
        "gk_ga_p90_raw": pick("GA90"),
    }
    for k, s in weighted_cols.items():
        out[k] = s

    out = out[out["player"] != ""].copy()
    out = out.drop_duplicates(subset=["player", "nation", "squad", "minutes", "goals"])

    sum_cols = [
        "matches", "minutes", "nineties", "goals", "np_goals", "assists", "np_ga",
        "shots", "sot", "crosses", "fouls_drawn", "fouls_comm", "yellow_cards",
        "red_cards", "tackles_won", "interceptions", "on_ga",
        "gk_saves", "gk_sota", "gk_wins", "gk_mp", "gk_pk_att", "gk_pk_sv",
    ]
    for k in weighted_cols:
        out[f"_w_{k}"] = out[k] * out["minutes"]

    agg_spec: dict[str, Any] = {
        "position": ("position", "first"),
        "age": ("age", "max"),
        "squad": ("squad", lambda s: " / ".join(dict.fromkeys(x for x in s if x))),
        "league": ("league", lambda s: " / ".join(dict.fromkeys(x for x in s if x))),
        **{col: (col, "sum") for col in sum_cols},
        **{f"_w_{k}": (f"_w_{k}", "sum") for k in weighted_cols},
    }

    agg = (
        out.sort_values("minutes", ascending=False)
        .groupby(["player", "nation", "season"], as_index=False)
        .agg(**agg_spec)
    )

    agg = agg[agg["minutes"] >= MIN_MINUTES_PER_SEASON].copy()
    safe_90 = np.maximum(agg["nineties"], 1.0)
    safe_min = np.maximum(agg["minutes"], 1.0)

    agg["goals_p90"] = agg["goals"] / safe_90
    agg["np_goals_p90"] = agg["np_goals"] / safe_90
    agg["assists_p90"] = agg["assists"] / safe_90
    agg["np_ga_p90"] = agg["np_ga"] / safe_90
    agg["shots_p90"] = agg["shots"] / safe_90
    agg["sot_p90"] = agg["sot"] / safe_90
    agg["sot_pct"] = np.where(
        agg["shots"] > 0, (agg["sot"] / agg["shots"]) * 100.0, agg["_w_sot_pct_raw"] / safe_min
    )
    agg["goals_per_shot"] = np.where(
        agg["shots"] > 0, agg["goals"] / agg["shots"], agg["_w_g_per_sh_raw"] / safe_min
    )
    agg["crosses_p90"] = agg["crosses"] / safe_90
    agg["fouls_drawn_p90"] = agg["fouls_drawn"] / safe_90
    agg["fouls_comm_p90"] = agg["fouls_comm"] / safe_90
    agg["cards_p90"] = (agg["yellow_cards"] + 2.0 * agg["red_cards"]) / safe_90
    agg["tackles_won_p90"] = agg["tackles_won"] / safe_90
    agg["interceptions_p90"] = agg["interceptions"] / safe_90
    agg["tkl_int_p90"] = (agg["tackles_won"] + agg["interceptions"]) / safe_90
    agg["team_ga_p90"] = agg["on_ga"] / safe_90
    agg["plus_minus_p90"] = agg["_w_pm90_raw"] / safe_min
    agg["on_off_p90"] = agg["_w_on_off_raw"] / safe_min
    agg["min_pct"] = agg["_w_min_pct_raw"] / safe_min
    agg["ppm"] = agg["_w_ppm_raw"] / safe_min

    agg["gk_save_pct"] = agg["_w_gk_save_pct_raw"] / safe_min
    agg["gk_cs_pct"] = agg["_w_gk_cs_pct_raw"] / safe_min
    agg["gk_ga_p90"] = agg["_w_gk_ga_p90_raw"] / safe_min
    agg["gk_saves_p90"] = agg["gk_saves"] / safe_90
    agg["gk_sota_p90"] = agg["gk_sota"] / safe_90
    agg["gk_pen_save_pct"] = np.where(
        agg["gk_pk_att"] > 0, (agg["gk_pk_sv"] / agg["gk_pk_att"]) * 100.0, 0.0
    )
    agg["gk_win_pct"] = np.where(
        agg["gk_mp"] > 0, (agg["gk_wins"] / agg["gk_mp"]) * 100.0, 0.0
    )
    return agg


def _discover_raw_files() -> tuple[list[Path], str]:
    multi_season = sorted(RAW_DIR.glob("players_data-*.csv"))
    if multi_season:
        recent = multi_season[-3:]
        mode = "3-season-equal" if len(recent) >= 3 else "multi-season-equal"
        return recent, mode
    fallback = RAW_DIR / "fallback_2024_2025.csv"
    if fallback.exists():
        return [fallback], "single-season-fallback"
    raise FileNotFoundError("No player dataset CSVs found in data/raw/.")


def _blend_equal_seasons(season_frames: list[pd.DataFrame]) -> pd.DataFrame:
    """Blend available seasons with equal 33/33/33 (1/N) weighting per player."""
    combined = pd.concat(season_frames, ignore_index=True)

    records: list[dict[str, Any]] = []
    for (player, nation), grp in combined.groupby(["player", "nation"], sort=False):
        grp = grp.sort_values("season")
        total_mins = int(round(grp["minutes"].sum()))
        if total_mins < MIN_TOTAL_MINUTES:
            continue

        n_seasons = len(grp)
        weights = np.full(n_seasons, 1.0 / n_seasons)
        latest = grp.iloc[-1]
        # Pick the primary position with the highest cumulative minutes across seasons
        primary_pos = (
            grp.groupby("position")["minutes"].sum().sort_values(ascending=False).index[0]
        )

        row: dict[str, Any] = {
            "player": player,
            "nation": nation,
            "position": primary_pos,
            "position_label": POSITION_LABELS.get(primary_pos, primary_pos),
            "role_family": ROLE_FAMILIES.get(primary_pos, "midfield"),
            "age": int(round(latest["age"])),
            "squad": latest["squad"] or "Big 5 Club",
            "league": latest["league"] or "Big 5 Europe",
            "seasons_count": int(n_seasons),
            "seasons": list(grp["season"]),
            "total_minutes": total_mins,
            "total_matches": int(round(grp["matches"].sum())),
            "total_goals": int(round(grp["goals"].sum())),
            "total_assists": int(round(grp["assists"].sum())),
        }
        for col in ALL_METRIC_COLS:
            row[col] = float(np.sum(grp[col].to_numpy(dtype=float) * weights))
        records.append(row)

    blended = pd.DataFrame(records)
    seen: dict[str, int] = {}
    ids: list[str] = []
    for _, r in blended.iterrows():
        base = _slugify(f"{r['player']}-{r['nation']}")
        count = seen.get(base, 0) + 1
        seen[base] = count
        ids.append(base if count == 1 else f"{base}-{count}")
    blended["id"] = ids
    return blended


def _compute_role_zscores_and_percentiles(df: pd.DataFrame) -> pd.DataFrame:
    for col in ALL_METRIC_COLS:
        df[f"z_{col}"] = 0.0
        df[f"pct_{col}"] = 50.0

    for pos, idx in df.groupby("position").groups.items():
        family = ROLE_FAMILIES.get(pos, "midfield")
        spec = ROLE_SPECS[family]
        sub = df.loc[idx]
        for col, _, invert_pct in spec["metrics"]:
            vals = sub[col].to_numpy(dtype=float)
            mean = float(np.mean(vals))
            std = float(np.std(vals))
            z = np.zeros_like(vals) if std < 1e-6 else np.clip((vals - mean) / std, -3.5, 3.5)
            pct = sub[col].rank(pct=True, ascending=not invert_pct).to_numpy() * 100.0
            df.loc[idx, f"z_{col}"] = z
            df.loc[idx, f"pct_{col}"] = pct
    return df


def _driver_tags(row_a: pd.Series, row_b: pd.Series, family: str, top_n: int = 3) -> list[str]:
    candidates: list[tuple[float, str]] = []
    for col, label, _ in ROLE_SPECS[family]["metrics"]:
        za = float(row_a[f"z_{col}"])
        zb = float(row_b[f"z_{col}"])
        diff = abs(za - zb)
        avg_pct = 0.5 * (float(row_a[f"pct_{col}"]) + float(row_b[f"pct_{col}"]))
        salience = abs(za + zb) * 0.5
        score = diff - 0.15 * salience
        if avg_pct >= 78:
            tag = f"Elite {label}"
        elif avg_pct <= 22:
            tag = f"Low {label}"
        else:
            tag = f"Matched {label}"
        candidates.append((score, tag))
    candidates.sort(key=lambda item: item[0])
    return [tag for _, tag in candidates[:top_n]]


def _precompute_twins(df: pd.DataFrame, top_k: int = 10) -> dict[str, list[dict[str, Any]]]:
    twins_map: dict[str, list[dict[str, Any]]] = {}

    for pos, idx in df.groupby("position").groups.items():
        family = ROLE_FAMILIES.get(pos, "midfield")
        role_z_cols = [f"z_{col}" for col, _, _ in ROLE_SPECS[family]["metrics"]]
        sub = df.loc[idx].reset_index(drop=True)
        Z = sub[role_z_cols].to_numpy(dtype=float)

        cos_mat = cosine_similarity(Z)
        euc_mat = euclidean_distances(Z) / math.sqrt(len(role_z_cols))

        for i in range(len(sub)):
            pid = sub.loc[i, "id"]
            row_a = sub.loc[i]

            scored_peers: list[tuple[float, float, float, int]] = []
            for j in range(len(sub)):
                if i == j:
                    continue
                cos_val = float(cos_mat[i, j])
                play_score = round(max(0.0, min(100.0, ((cos_val + 1.0) / 2.0) * 100.0)), 1)
                euc_dist = float(euc_mat[i, j])
                out_score = round(100.0 * math.exp(-0.65 * euc_dist), 1)
                composite_score = round(0.5 * play_score + 0.5 * out_score, 1)
                scored_peers.append((composite_score, play_score, out_score, j))

            scored_peers.sort(key=lambda x: x[0], reverse=True)

            twins_map[pid] = [
                {
                    "id": sub.loc[j, "id"],
                    "similarity": composite_score,
                    "playstyleSimilarity": play_score,
                    "outputSimilarity": out_score,
                    "drivers": _driver_tags(row_a, sub.loc[j], family=family, top_n=3),
                }
                for composite_score, play_score, out_score, j in scored_peers[:top_k]
            ]

    return twins_map


def run_pipeline() -> Path:
    raw_files, mode = _discover_raw_files()
    season_frames = [
        _standardize_dataframe(pd.read_csv(path), _extract_season_label(path))
        for path in raw_files
    ]
    df = _blend_equal_seasons(season_frames)
    df = _compute_role_zscores_and_percentiles(df)
    twins_map = _precompute_twins(df, top_k=10)

    players_payload: list[dict[str, Any]] = []
    for _, r in df.iterrows():
        family = r["role_family"]
        spec = ROLE_SPECS[family]
        radar = [
            {
                "axis": label,
                "key": col,
                "value": round(float(r[col]), 2),
                "percentile": round(float(r[f"pct_{col}"]), 1),
            }
            for col, label in spec["radar"]
        ]
        metrics = {
            col: {
                "label": label,
                "value": round(float(r[col]), 2),
                "percentile": round(float(r[f"pct_{col}"]), 1),
                "z": round(float(r[f"z_{col}"]), 2),
            }
            for col, label, _ in spec["metrics"]
        }
        players_payload.append(
            {
                "id": r["id"],
                "name": r["player"],
                "nation": r["nation"],
                "position": r["position"],
                "positionLabel": r["position_label"],
                "roleFamily": family,
                "roleProfileTitle": spec["title"],
                "age": int(r["age"]),
                "squad": r["squad"],
                "league": r["league"],
                "seasonsCount": int(r["seasons_count"]),
                "seasons": r["seasons"],
                "minutes": int(r["total_minutes"]),
                "matches": int(r["total_matches"]),
                "goals": int(r["total_goals"]),
                "assists": int(r["total_assists"]),
                "radar": radar,
                "metrics": metrics,
                "twins": twins_map[r["id"]],
            }
        )

    bundle = {
        "meta": {
            "mode": mode,
            "similarityMode": "composite-50-playstyle-50-output",
            "weighting": "equal-33-33-33",
            "minMinutesPerSeason": MIN_MINUTES_PER_SEASON,
            "minTotalMinutes": MIN_TOTAL_MINUTES,
            "playerCount": len(players_payload),
            "positions": POSITION_LABELS,
            "sourceFiles": [p.name for p in raw_files],
        },
        "players": players_payload,
    }

    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    out_path = PROCESSED_DIR / "players_galaxy.json"
    out_text = json.dumps(bundle, separators=(",", ":"))
    out_path.write_text(out_text, encoding="utf-8")

    if (ROOT_DIR / "frontend").exists():
        FRONTEND_PUBLIC_DATA.mkdir(parents=True, exist_ok=True)
        (FRONTEND_PUBLIC_DATA / "players_galaxy.json").write_text(out_text, encoding="utf-8")

    print(
        f"Pipeline complete ({mode}): {len(players_payload)} players saved to {out_path}"
    )
    return out_path


if __name__ == "__main__":
    run_pipeline()
