"""
Homepage router — serves pre-computed analysis data.
"""
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import FileResponse
import json, os, math

from config import settings

router = APIRouter()

HOMEPAGE_JSON = os.path.join(settings.precomputed_dir, "homepage_data.json")
GRAPHS_DIR = os.path.join(settings.precomputed_dir, "graphs")


def _load_homepage() -> dict:
    if not os.path.exists(HOMEPAGE_JSON):
        return {"ready": False, "message": "Run scripts/precompute.py to generate data"}
    with open(HOMEPAGE_JSON, "r", encoding="utf-8") as f:
        data = json.load(f)
    data["ready"] = True
    return data


@router.get("")
async def get_homepage_data():
    """Full pre-computed homepage payload."""
    return _load_homepage()


@router.get("/dataset/{name}")
async def get_dataset_preview(
    name: str,
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=10, le=500),
):
    """
    Returns paginated rows from a dataset for the DataGrid component.
    name: 'fear_greed' or 'historical'
    """
    file_map = {
        "fear_greed": os.path.join(settings.data_dir, "fear_greed_index.csv"),
        "historical": os.path.join(settings.data_dir, "historical_data.csv"),
    }
    if name not in file_map:
        raise HTTPException(status_code=404, detail=f"Dataset '{name}' not found")
    path = file_map[name]
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Dataset file missing. Check data/ directory.")

    import pandas as pd
    df = pd.read_csv(path, dtype=str)
    df = df.fillna("")
    total = len(df)
    total_pages = math.ceil(total / page_size)
    start = (page - 1) * page_size
    end = start + page_size
    rows = df.iloc[start:end].to_dict(orient="records")
    columns = list(df.columns)
    return {
        "name": name,
        "columns": columns,
        "rows": rows,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": total_pages,
    }


@router.get("/download/{name}")
async def download_dataset(name: str):
    """Download raw CSV."""
    file_map = {
        "fear_greed": os.path.join(settings.data_dir, "fear_greed_index.csv"),
        "historical": os.path.join(settings.data_dir, "historical_data.csv"),
    }
    if name not in file_map:
        raise HTTPException(status_code=404, detail="Dataset not found")
    path = file_map[name]
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="File missing")
    return FileResponse(path, filename=f"{name}.csv", media_type="text/csv")
