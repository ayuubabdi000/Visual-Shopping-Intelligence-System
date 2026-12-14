"""Build the held-out query set for the search-quality evaluation.

Query products come from the original Kaggle dataset (dataset/styles.csv)
but are NOT part of the 4,772-product indexed catalog, as required by
docs/plan.md section 8.1 ("Query images must be separate from the indexed
catalog images").

Selection (fully determined by the seed and the source data):
  1. Candidates: styles.csv products whose ID is not in artifacts/products.csv,
     whose image exists in the source folder and opens without error, and
     whose articleType also occurs in the catalog (otherwise no catalog
     product could ever be relevant at the articleType level).
  2. Per-master-category quotas (QUOTAS below): roughly proportional to the
     catalog, with a minimum of 4 so small categories are still represented.
     Sporting Goods and Home have no products outside the catalog, so they
     cannot be held-out queries.
  3. Within a category, candidates are shuffled with the seed and taken in
     order, with at most MAX_PER_ARTICLE_TYPE queries per articleType so a few
     very common types (e.g. Tshirts) do not dominate.
  4. Image-level independence: a candidate is skipped if its image file is
     byte-identical (same SHA-256) to any catalog image. The Kaggle data lists
     some items twice under different IDs (e.g. 52128 and catalog product
     50724 share one image), so checking IDs alone is not enough.

The query images are copied to evaluation/queries/ (git-ignored: dataset
redistribution permission is not yet verified). evaluation/query_set.csv,
which only holds IDs, metadata and SHA-256 hashes, is the committed record.

Usage (path to the folder that holds the full Kaggle images/ set):
    .venv\\Scripts\\python evaluation\\prepare_queries.py --source-dir "C:\\path\\to\\dataset\\images"

Re-running with the same source folder reproduces the same 70 queries; the
hashes in query_set.csv let anyone confirm they have identical images.
"""

import argparse
import hashlib
import shutil
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from evaluation.common import PROJECT_DIR, QUERY_DIR, QUERY_SET_CSV, SEED, read_styles  # noqa: E402


QUOTAS = {
    "Apparel": 23,
    "Accessories": 23,
    "Personal Care": 13,
    "Footwear": 7,
    "Free Items": 4,
}
MAX_PER_ARTICLE_TYPE = 3


def image_is_valid(path):
    try:
        with Image.open(path) as img:
            img.load()
            return img.width > 0 and img.height > 0
    except Exception:
        return False


def sha256(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def select_queries(styles, catalog, source_dir, seed=SEED):
    catalog_hashes = {sha256(PROJECT_DIR / path) for path in catalog["image_path"]}
    skipped_duplicates = []
    catalog_ids = set(catalog["id"].astype(int))
    catalog_types = set(catalog["articleType"])

    candidates = styles[
        ~styles["id"].isin(catalog_ids) & styles["articleType"].isin(catalog_types)
    ].copy()
    candidates["source_path"] = [source_dir / f"{pid}.jpg" for pid in candidates["id"]]
    candidates = candidates[[p.is_file() for p in candidates["source_path"]]]

    rng = np.random.default_rng(seed)
    selected = []
    for category, quota in QUOTAS.items():
        pool = candidates[candidates["masterCategory"] == category].sort_values("id")
        order = rng.permutation(len(pool))
        per_type = {}
        taken = 0
        for index in order:
            row = pool.iloc[index]
            if per_type.get(row["articleType"], 0) >= MAX_PER_ARTICLE_TYPE:
                continue
            if not image_is_valid(row["source_path"]):   # skip unreadable files
                continue
            if sha256(row["source_path"]) in catalog_hashes:  # same image as a catalog product
                skipped_duplicates.append(int(row["id"]))
                continue
            selected.append(row)
            per_type[row["articleType"]] = per_type.get(row["articleType"], 0) + 1
            taken += 1
            if taken == quota:
                break
        if taken < quota:
            raise RuntimeError(f"Only {taken} usable candidates for {category} (quota {quota}).")

    return pd.DataFrame(selected).reset_index(drop=True), len(candidates), skipped_duplicates


def main():
    parser = argparse.ArgumentParser(description="Build the held-out query set.")
    parser.add_argument("--source-dir", type=Path, required=True,
                        help="Folder with the full Kaggle product images (<id>.jpg).")
    parser.add_argument("--seed", type=int, default=SEED)
    args = parser.parse_args()

    source_dir = args.source_dir.resolve()
    if not source_dir.is_dir():
        sys.exit(f"Source folder not found: {source_dir}")
    if source_dir == (PROJECT_DIR / "dataset" / "images").resolve():
        sys.exit("The source must be the full original dataset, not the catalog image folder.")

    styles = read_styles()
    catalog = pd.read_csv(PROJECT_DIR / "artifacts" / "products.csv")
    queries, pool_size, skipped_duplicates = select_queries(styles, catalog, source_dir, args.seed)

    # Independence check: no query may be a catalog product
    overlap = set(queries["id"]) & set(catalog["id"])
    if overlap:
        sys.exit(f"Query IDs found in the catalog: {sorted(overlap)}")

    QUERY_DIR.mkdir(parents=True, exist_ok=True)
    records = []
    for number, row in enumerate(queries.itertuples(index=False), start=1):
        target = QUERY_DIR / f"{row.id}.jpg"
        shutil.copy2(row.source_path, target)
        records.append({
            "query_id": f"Q{number:03d}",
            "product_id": int(row.id),
            "query_image": f"evaluation/queries/{row.id}.jpg",
            "productDisplayName": row.productDisplayName,
            "masterCategory": row.masterCategory,
            "subCategory": row.subCategory,
            "articleType": row.articleType,
            "baseColour": row.baseColour,
            "gender": row.gender,
            "image_sha256": sha256(target),
        })

    pd.DataFrame(records).to_csv(QUERY_SET_CSV, index=False)

    print(f"Candidate pool (held out, articleType in catalog, image present): {pool_size}")
    print(f"Selected queries: {len(records)} (seed {args.seed})")
    print(pd.DataFrame(records)["masterCategory"].value_counts().to_string())
    print(f"Distinct articleTypes: {pd.DataFrame(records)['articleType'].nunique()}")
    print(f"Overlap with catalog IDs: {len(overlap)}")
    print(f"Skipped: image identical to a catalog image: {skipped_duplicates}")
    print(f"Images copied to {QUERY_DIR} (git-ignored); record written to {QUERY_SET_CSV}")


if __name__ == "__main__":
    main()
