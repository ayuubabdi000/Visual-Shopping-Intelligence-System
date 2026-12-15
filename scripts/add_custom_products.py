"""Add the team's own product images to the search catalog and rebuild the index.

Usage (project root, virtual environment activated; restart the backend afterwards):
    python scripts/add_custom_products.py

Products are listed in dataset/custom_products.csv. Each source_image is copied
to dataset/images/<id>.jpg, the same layout as the rest of the catalog.
Safe to rerun. To replace a product's photo, give the product a new id.
"""

import filecmp
import shutil
import sys
from pathlib import Path

import pandas as pd


PROJECT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_DIR))

from src.feature_extraction import FeatureExtractor  # noqa: E402
from src.indexing import build_index  # noqa: E402
from src.preprocessing import load_rgb_image  # noqa: E402

ARTIFACTS_DIR = PROJECT_DIR / "artifacts"
CUSTOM_CSV = PROJECT_DIR / "dataset" / "custom_products.csv"


def main() -> int:
    catalog = pd.read_csv(ARTIFACTS_DIR / "products.csv")
    custom = pd.read_csv(CUSTOM_CSV)
    custom["image_path"] = "dataset/images/" + custom["id"].astype(str) + ".jpg"

    # Check everything before changing anything
    problems = []
    if custom.isna().any().any():
        problems.append("custom_products.csv has empty cells")
    if custom["id"].duplicated().any():
        problems.append("custom_products.csv has duplicate ids")
    for row in custom.itertuples():
        source, target = PROJECT_DIR / str(row.source_image), PROJECT_DIR / row.image_path
        try:
            load_rgb_image(source)
        except (FileNotFoundError, ValueError) as error:
            problems.append(f"{row.id}: {error}")
            continue
        if target.exists() and not filecmp.cmp(source, target, shallow=False):
            problems.append(f"{row.id}: {row.image_path} already holds a different image; use a new id")
    if problems:
        print("Nothing was changed:\n  " + "\n  ".join(problems))
        return 1

    for row in custom.itertuples():
        shutil.copyfile(PROJECT_DIR / row.source_image, PROJECT_DIR / row.image_path)

    others = catalog[~catalog["id"].isin(custom["id"])]
    merged = pd.concat([others, custom[catalog.columns]], ignore_index=True)
    merged.to_csv(ARTIFACTS_DIR / "products.csv", index=False)

    _, product_ids, _ = build_index(FeatureExtractor(), ARTIFACTS_DIR)
    print(f"{custom['id'].isin(product_ids).sum()} of {len(custom)} custom products are in the index")
    return 0 if len(product_ids) == len(merged) else 1


if __name__ == "__main__":
    sys.exit(main())
