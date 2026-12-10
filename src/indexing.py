import os
from pathlib import Path

import numpy as np
import pandas as pd
import torch
from tqdm import tqdm

from src.preprocessing import preprocess_image


FEATURE_DIM = 2048


def _load_saved_embeddings(artifacts_dir):
    """
    Return {product_id: embedding} from a previous run, or {} if none.
    Lets a rerun skip images that were already processed.
    """

    embeddings_path = artifacts_dir / "embeddings.npy"
    product_ids_path = artifacts_dir / "product_ids.npy"

    if not (embeddings_path.exists() and product_ids_path.exists()):
        return {}

    embeddings = np.load(embeddings_path)
    product_ids = np.load(product_ids_path)

    if (
        embeddings.ndim != 2
        or embeddings.shape[1] != FEATURE_DIM
        or len(embeddings) != len(product_ids)
    ):
        return {}

    return {
        int(product_id): embedding
        for product_id, embedding in zip(product_ids, embeddings)
    }


def _save_atomic(path, save_function):
    """
    Write to a temporary file first, then replace the real file.
    A crash during saving never leaves a half-written artifact.
    """

    temp_path = path.with_name("tmp_" + path.name)
    save_function(temp_path)
    os.replace(temp_path, path)


def validate_index(embeddings, product_ids, products):
    """
    Check that embeddings, IDs, and product records are aligned and valid.
    """

    if embeddings.ndim != 2 or embeddings.shape[1] != FEATURE_DIM:
        raise ValueError(f"Embeddings must have shape (N, {FEATURE_DIM}).")

    if product_ids.ndim != 1:
        raise ValueError("Product IDs must be a one-dimensional array.")

    if not (len(embeddings) == len(product_ids) == len(products)):
        raise ValueError("Embeddings, IDs, and products are not aligned.")

    if len(np.unique(product_ids)) != len(product_ids):
        raise ValueError("Product IDs contain duplicates.")

    if not np.array_equal(
        product_ids,
        products["id"].to_numpy(dtype=np.int64)
    ):
        raise ValueError("Product IDs do not match product metadata.")

    if not np.isfinite(embeddings).all():
        raise ValueError("Embeddings contain invalid values.")

    norms = np.linalg.norm(embeddings, axis=1)

    if not np.allclose(norms, 1.0, atol=1e-5):
        raise ValueError("Embeddings are not L2 normalized.")


def build_index(
    extractor,
    artifacts_dir,
    project_dir=None,
    batch_size=32,
    reuse_existing=True,
):
    """
    Build the visual search index for all approved products.

    1. Read artifacts/products.csv (the approved catalog).
    2. Extract a 2048-feature embedding for every product image, in batches.
    Images that are missing or corrupted are skipped.
    3. Save embeddings.npy, product_ids.npy, and products.csv
    containing only the products that are in the index.

    Safe to rerun: duplicate IDs are removed, and with reuse_existing=True
    embeddings from the previous run are re-used instead of recomputed.
    """

    artifacts_dir = Path(artifacts_dir)
    project_dir = Path(project_dir) if project_dir else artifacts_dir.parent
    products_path = artifacts_dir / "products.csv"

    if not products_path.exists():
        raise FileNotFoundError(f"Product catalog not found: {products_path}")

    if not isinstance(batch_size, int) or batch_size <= 0:
        raise ValueError("batch_size must be a positive integer.")

    # Load catalog; sort by ID so every run gives the same order
    products = pd.read_csv(products_path)
    products = (
        products.drop_duplicates(subset=["id"], keep="first")
        .sort_values("id")
        .reset_index(drop=True)
    )
    products["id"] = products["id"].astype(np.int64)

    saved = _load_saved_embeddings(artifacts_dir) if reuse_existing else {}

    embeddings_by_id = {}
    failed_ids = []

    # Re-use embeddings from the previous run
    to_process = []
    for _, row in products.iterrows():
        if row["id"] in saved:
            embeddings_by_id[row["id"]] = saved[row["id"]]
        else:
            to_process.append(row)

    print("Products in catalog:", len(products))
    print("Re-used embeddings:", len(embeddings_by_id))
    print("Images to process:", len(to_process))

    # Extract new embeddings in batches
    for start in tqdm(
        range(0, len(to_process), batch_size),
        desc="Indexing images"
    ):
        batch_rows = to_process[start:start + batch_size]
        batch_tensors = []
        batch_ids = []

        for row in batch_rows:
            try:
                tensor = preprocess_image(
                    project_dir / row["image_path"],
                    extractor.preprocess
                )
                batch_tensors.append(tensor)
                batch_ids.append(row["id"])
            except (FileNotFoundError, ValueError, TypeError) as error:
                print(f"Skipping product {row['id']}: {error}")
                failed_ids.append(row["id"])

        if not batch_tensors:
            continue

        features = extractor.extract_features(torch.stack(batch_tensors))
        features = features.cpu().numpy().astype(np.float32)

        for product_id, feature in zip(batch_ids, features):
            embeddings_by_id[product_id] = feature

    # Keep only products that have an embedding (same order as catalog)
    products = products[products["id"].isin(embeddings_by_id)].reset_index(drop=True)
    product_ids = products["id"].to_numpy(dtype=np.int64)
    embeddings = np.stack(
        [embeddings_by_id[product_id] for product_id in product_ids]
    ).astype(np.float32)

    validate_index(embeddings, product_ids, products)

    # Save all three artifacts
    artifacts_dir.mkdir(parents=True, exist_ok=True)
    _save_atomic(artifacts_dir / "embeddings.npy",
                 lambda path: np.save(path, embeddings))
    _save_atomic(artifacts_dir / "product_ids.npy",
                 lambda path: np.save(path, product_ids))
    _save_atomic(products_path,
                 lambda path: products.to_csv(path, index=False))

    print("Failed images:", len(failed_ids))
    print("Indexed products:", len(product_ids))
    print("Embeddings shape:", embeddings.shape)

    return embeddings, product_ids, products


def load_index(artifacts_dir):
    """
    Load saved product embeddings, IDs, and metadata.
    Validate that all catalog records are aligned.
    """

    artifacts_dir = Path(artifacts_dir)

    embeddings_path = artifacts_dir / "embeddings.npy"
    product_ids_path = artifacts_dir / "product_ids.npy"
    products_path = artifacts_dir / "products.csv"

    # Check required files
    required_files = [
        embeddings_path,
        product_ids_path,
        products_path
    ]

    for file_path in required_files:
        if not file_path.exists():
            raise FileNotFoundError(
                f"Required artifact not found: {file_path}"
            )

    # Load artifacts
    embeddings = np.load(embeddings_path)
    product_ids = np.load(product_ids_path)
    products = pd.read_csv(products_path)

    # Validate dimensions
    if embeddings.ndim != 2 or embeddings.shape[1] != 2048:
        raise ValueError("Embeddings must have shape (N, 2048).")

    if product_ids.ndim != 1:
        raise ValueError("Product IDs must be a one-dimensional array.")

    # Validate alignment
    if not (
        len(embeddings) == len(product_ids) == len(products)
    ):
        raise ValueError(
            "Embeddings, IDs, and products are not aligned."
        )

    if not np.array_equal(
        product_ids,
        products["id"].to_numpy(dtype=np.int64)
    ):
        raise ValueError("Product IDs do not match product metadata.")

    # Validate embedding values
    if not np.isfinite(embeddings).all():
        raise ValueError("Embeddings contain invalid values.")

    norms = np.linalg.norm(embeddings, axis=1)

    if not np.allclose(norms, 1.0, atol=1e-5):
        raise ValueError("Embeddings are not L2 normalized.")

    return embeddings, product_ids, products