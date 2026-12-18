"""Fetch and inspect the Hugging Face Big-5 player performance fallback dataset."""

from __future__ import annotations

import json
from pathlib import Path
import pandas as pd
from huggingface_hub import HfApi, hf_hub_download

REPO_ID = "3zden/fbref_football_player_performance_2024-2025"
ROOT_DIR = Path(__file__).resolve().parents[2]
RAW_DIR = ROOT_DIR / "data" / "raw"


def fetch_hf_fallback() -> Path:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    api = HfApi()
    files = api.list_repo_files(repo_id=REPO_ID, repo_type="dataset")
    data_files = [f for f in files if f.endswith((".csv", ".parquet"))]
    if not data_files:
        raise RuntimeError(f"No CSV or Parquet files found in {REPO_ID}: {files}")

    target_file = next((f for f in data_files if f.endswith(".csv")), data_files[0])
    downloaded_path = Path(
        hf_hub_download(repo_id=REPO_ID, filename=target_file, repo_type="dataset")
    )

    out_csv = RAW_DIR / "fallback_2024_2025.csv"
    if downloaded_path.suffix == ".parquet":
        df = pd.read_parquet(downloaded_path)
    else:
        df = pd.read_csv(downloaded_path)

    df.to_csv(out_csv, index=False)

    schema = {
        "source_repo": REPO_ID,
        "source_file": target_file,
        "rows": int(len(df)),
        "columns": list(df.columns),
        "sample_rows": df.head(3).to_dict(orient="records"),
    }
    schema_path = RAW_DIR / "fallback_schema.json"
    schema_path.write_text(json.dumps(schema, indent=2, default=str), encoding="utf-8")
    print(f"Saved {len(df)} rows and {len(df.columns)} columns to {out_csv}")
    print("Columns:", list(df.columns))
    return out_csv


if __name__ == "__main__":
    fetch_hf_fallback()
