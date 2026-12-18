# Identical Twin — Football Statistical Twin Finder

An interactive 2D Player Galaxy and statistical twin finder across Europe's Big 5 leagues.

## Architecture
- `backend/`: Python ingestion, equal 33/33/33 multi-season blending, strict same-position Z-score similarity engine (Cosine Playstyle + Euclidean Exact Output), 2D Galaxy projection, and FastAPI server.
- `frontend/`: Next.js (TypeScript + Tailwind CSS + Motion + custom animated SVG radar charts) featuring a 2D Player Galaxy Map, zoom-to-cluster twin constellation links, ranked twin list, and side-by-side radar/percentile inspection drawer.
- `data/raw/`: Drop multi-season FBref CSVs (`players_data-2023_2024.csv`, `players_data-2024_2025.csv`, `players_data-2025_2026.csv`) here for full 3-season blending, or run the pipeline with the automatic Hugging Face Big-5 fallback snapshot.
- `data/processed/`: Generated player vectors, 2D Galaxy coordinates, and precomputed similarity artifacts.
