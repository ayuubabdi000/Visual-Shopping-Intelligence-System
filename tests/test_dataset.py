"""A. Dataset integrity tests.

Checks the catalog (artifacts/products.csv), the image folder and their
alignment with the stored index. Discrepancies are reported in the failure
message; nothing is corrected.
"""

from pathlib import Path

import numpy as np
import pandas as pd
import pytest
from PIL import Image

from conftest import (
    EXPECTED_MASTER_CATEGORIES,
    EXPECTED_PRODUCTS,
    IMAGES_DIR,
    PROJECT_DIR,
    read_styles,
)


REQUIRED_COLUMNS = [
    "id", "productDisplayName", "masterCategory", "subCategory",
    "articleType", "baseColour", "gender", "image_path",
]


def _preview(values, limit=20):
    values = list(values)
    more = f" (+{len(values) - limit} more)" if len(values) > limit else ""
    return f"{values[:limit]}{more}"


def test_required_columns_present(products):
    missing = [c for c in REQUIRED_COLUMNS if c not in products.columns]
    assert not missing, f"Missing catalog columns: {missing}"


def test_total_product_count(products):
    assert len(products) == EXPECTED_PRODUCTS


def test_product_ids_are_unique(products):
    duplicates = products.loc[products["id"].duplicated(keep=False), "id"]
    assert duplicates.empty, f"Duplicate product IDs: {_preview(sorted(set(duplicates)))}"


def test_product_ids_are_positive_integers(products):
    assert pd.api.types.is_integer_dtype(products["id"]), products["id"].dtype
    assert (products["id"] > 0).all()


def test_no_missing_metadata(products):
    problems = {}
    for column in REQUIRED_COLUMNS:
        values = products[column]
        empty = values.isna() | (values.astype(str).str.strip() == "")
        if empty.any():
            problems[column] = _preview(products.loc[empty, "id"])
    assert not problems, f"Products with missing metadata, by column: {problems}"


def test_master_categories(products):
    found = set(products["masterCategory"].unique())
    assert found == EXPECTED_MASTER_CATEGORIES, (
        f"unexpected: {found - EXPECTED_MASTER_CATEGORIES}, "
        f"absent: {EXPECTED_MASTER_CATEGORIES - found}"
    )


def test_image_paths_follow_convention(products):
    expected = "dataset/images/" + products["id"].astype(str) + ".jpg"
    wrong = products.loc[products["image_path"] != expected, ["id", "image_path"]]
    assert wrong.empty, f"Unexpected image paths: {_preview(wrong.itertuples(index=False))}"


def test_image_paths_stay_inside_project(products):
    outside = [
        p for p in products["image_path"]
        if not (PROJECT_DIR / p).resolve().is_relative_to(PROJECT_DIR)
    ]
    assert not outside, f"Image paths outside the project: {_preview(outside)}"


def test_no_missing_images(products):
    missing = [
        int(pid) for pid, path in zip(products["id"], products["image_path"])
        if not (PROJECT_DIR / path).is_file()
    ]
    assert not missing, f"{len(missing)} products have no image file: {_preview(missing)}"


def test_image_count_matches_catalog(products):
    files = {p.stem for p in IMAGES_DIR.iterdir() if p.is_file()}
    catalog = set(products["id"].astype(str))
    assert len(files) == EXPECTED_PRODUCTS, f"{len(files)} files in {IMAGES_DIR}"
    assert files == catalog, (
        f"images without product: {_preview(sorted(files - catalog))}; "
        f"products without image: {_preview(sorted(catalog - files))}"
    )


@pytest.mark.slow
def test_no_corrupt_images(products):
    """Fully decode every catalog image (load() reads all pixel data)."""
    corrupt = []
    for pid, path in zip(products["id"], products["image_path"]):
        try:
            with Image.open(PROJECT_DIR / path) as img:
                img.verify()
            with Image.open(PROJECT_DIR / path) as img:
                img.load()
                if img.width == 0 or img.height == 0:
                    raise ValueError("zero-sized image")
        except Exception as error:  # report every failure, whatever its type
            corrupt.append((int(pid), type(error).__name__))
    assert not corrupt, f"{len(corrupt)} corrupt images: {_preview(corrupt)}"


def test_ids_align_with_index(products, product_ids, embeddings):
    assert len(products) == len(product_ids) == len(embeddings) == EXPECTED_PRODUCTS
    assert product_ids.ndim == 1
    assert len(np.unique(product_ids)) == len(product_ids), "duplicate IDs in product_ids.npy"
    mismatch = np.flatnonzero(product_ids != products["id"].to_numpy(dtype=np.int64))
    assert mismatch.size == 0, f"Row order differs at positions {_preview(mismatch)}"


def test_catalog_metadata_matches_source_styles(products):
    """Catalog rows must agree with the original Kaggle styles.csv.

    styles.csv has 22 lines with an unquoted comma in the product name;
    read_styles() keeps them instead of skipping them (see conftest.py).
    """
    styles = read_styles()
    assert styles["id"].is_unique, "styles.csv contains duplicate IDs"
    merged = products.merge(styles, on="id", how="left", suffixes=("", "_src"), indicator=True)
    not_in_source = merged.loc[merged["_merge"] == "left_only", "id"]
    assert not_in_source.empty, f"Products not found in styles.csv: {_preview(not_in_source)}"

    columns = ["productDisplayName", "masterCategory", "subCategory", "articleType", "baseColour", "gender"]
    differences = {
        column: _preview(merged.loc[merged[column] != merged[f"{column}_src"], "id"])
        for column in columns
        if (merged[column] != merged[f"{column}_src"]).any()
    }
    assert not differences, f"Catalog metadata differs from styles.csv: {differences}"
