
from pathlib import Path
import numpy as np
import pandas as pd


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
