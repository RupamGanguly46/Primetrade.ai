"""
Pandas-based data tools — used by agents to clean and profile CSVs
without sending raw data to the LLM.
"""
import pandas as pd
import numpy as np
import os
import logging
from typing import Any

logger = logging.getLogger(__name__)


def profile_csv(path: str) -> dict:
    """
    Return lightweight metadata about a CSV — never the full data.
    This is what gets sent to the LLM.
    """
    try:
        df = pd.read_csv(path, nrows=10000)  # sample for large files
        full_shape_rows = sum(1 for _ in open(path, encoding="utf-8")) - 1

        numeric_cols = df.select_dtypes(include=[np.number]).columns.tolist()
        cat_cols = df.select_dtypes(include=["object", "category"]).columns.tolist()
        bool_cols = df.select_dtypes(include=["bool"]).columns.tolist()

        describe = df.describe(include="all").to_dict()
        # Stringify all values for JSON compatibility
        describe_clean: dict[str, Any] = {}
        for col, stats in describe.items():
            describe_clean[col] = {
                k: (float(v) if isinstance(v, (int, float, np.floating, np.integer)) else str(v) if pd.notna(v) else None)
                for k, v in stats.items()
            }

        null_counts = df.isnull().sum().to_dict()

        # Sample rows for context
        sample = df.head(3).fillna("").astype(str).to_dict(orient="records")

        # Detect possible date columns
        date_candidates = []
        for col in df.columns:
            if any(kw in col.lower() for kw in ["date", "time", "timestamp"]):
                date_candidates.append(col)

        return {
            "filename": os.path.basename(path),
            "full_path": path,
            "shape": {"rows": full_shape_rows, "cols": len(df.columns)},
            "columns": list(df.columns),
            "dtypes": df.dtypes.astype(str).to_dict(),
            "numeric_columns": numeric_cols,
            "categorical_columns": cat_cols,
            "boolean_columns": bool_cols,
            "date_candidates": date_candidates,
            "null_counts": null_counts,
            "describe": describe_clean,
            "sample_rows": sample,
        }
    except Exception as e:
        logger.exception(f"Failed to profile {path}")
        return {"filename": os.path.basename(path), "error": str(e)}


def clean_csv(path: str, output_path: str) -> dict:
    """
    Apply standard cleaning operations to a CSV and save the result.
    Returns a report of what was done.
    """
    report = {
        "original_rows": 0,
        "cleaned_rows": 0,
        "dropped_duplicates": 0,
        "filled_nulls": {},
        "dropped_high_null_cols": [],
        "operations": [],
    }
    try:
        df = pd.read_csv(path)
        report["original_rows"] = len(df)

        # 1. Drop fully empty rows
        before = len(df)
        df.dropna(how="all", inplace=True)
        dropped_empty = before - len(df)
        if dropped_empty:
            report["operations"].append(f"Dropped {dropped_empty} fully empty rows")

        # 2. Drop duplicate rows
        before = len(df)
        df.drop_duplicates(inplace=True)
        report["dropped_duplicates"] = before - len(df)
        if report["dropped_duplicates"]:
            report["operations"].append(f"Dropped {report['dropped_duplicates']} duplicate rows")

        # 3. Drop columns where > 70% values are null
        thresh = 0.7
        high_null = [c for c in df.columns if df[c].isnull().mean() > thresh]
        if high_null:
            df.drop(columns=high_null, inplace=True)
            report["dropped_high_null_cols"] = high_null
            report["operations"].append(f"Dropped high-null columns: {high_null}")

        # 4. Fill numeric nulls with median
        for col in df.select_dtypes(include=[np.number]).columns:
            n_null = df[col].isnull().sum()
            if n_null > 0:
                median_val = df[col].median()
                df[col].fillna(median_val, inplace=True)
                report["filled_nulls"][col] = f"filled {n_null} with median {median_val:.4f}"

        # 5. Fill categorical nulls with "Unknown"
        for col in df.select_dtypes(include=["object"]).columns:
            n_null = df[col].isnull().sum()
            if n_null > 0:
                df[col].fillna("Unknown", inplace=True)
                report["filled_nulls"][col] = f"filled {n_null} with 'Unknown'"

        # 6. Strip whitespace from string columns
        for col in df.select_dtypes(include=["object"]).columns:
            df[col] = df[col].str.strip()

        # 7. Try to parse date columns
        for col in df.columns:
            if any(kw in col.lower() for kw in ["date", "timestamp"]) and df[col].dtype == object:
                try:
                    df[col] = pd.to_datetime(df[col], infer_datetime_format=True, errors="coerce")
                    report["operations"].append(f"Parsed '{col}' as datetime")
                except Exception:
                    pass

        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        df.to_csv(output_path, index=False)
        report["cleaned_rows"] = len(df)
        report["success"] = True
        return report

    except Exception as e:
        logger.exception(f"Failed to clean {path}")
        return {"success": False, "error": str(e)}


def get_file_vars(file_paths: list[str]) -> dict[str, str]:
    """
    Generate safe variable names for a list of file paths.
    Returns {variable_name: file_path}
    """
    vars_map = {}
    import re
    for i, path in enumerate(file_paths):
        base = os.path.splitext(os.path.basename(path))[0]
        if base.startswith("cleaned_"):
            base = base[8:]
        
        parts = []
        for p in re.split(r'[-_]', base):
            if not p: continue
            if len(p) >= 6 and all(c in "0123456789abcdefABCDEF" for c in p):
                continue
            parts.append(p)
            
        safe = "_".join(parts)
        if not safe:
            safe = f"file_{i+1}"
            
        safe = "".join(c if c.isalnum() else "_" for c in safe)
        if safe and safe[0].isdigit():
            safe = "df_" + safe
            
        var_name = f"df_{safe}" if not safe.startswith("df") else safe
        if var_name in vars_map.values():
            var_name = f"{var_name}_{i+1}"
        vars_map[var_name] = path
    return vars_map
