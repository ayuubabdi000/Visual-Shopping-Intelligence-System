"""Shared fixtures for the test suite.

All fixtures only READ the project artifacts. Nothing in artifacts/ or
dataset/ is written. Images needed by tests are created in memory.

The ResNet50 model is loaded once per session, through the FastAPI app's own
startup, and shared by the search, embedding and API tests.
"""

import io
import sys
from pathlib import Path

import numpy as np
import pandas as pd
import pytest
from PIL import Image


PROJECT_DIR = Path(__file__).resolve().parent.parent
if str(PROJECT_DIR) not in sys.path:
    sys.path.insert(0, str(PROJECT_DIR))

ARTIFACTS_DIR = PROJECT_DIR / "artifacts"
IMAGES_DIR = PROJECT_DIR / "dataset" / "images"

# Expected state of the catalog for this phase of the project
EXPECTED_PRODUCTS = 4830  # 4,772 from Kaggle + 58 in dataset/custom_products.csv
EXPECTED_FEATURE_DIM = 2048
EXPECTED_MASTER_CATEGORIES = {
    "Apparel", "Accessories", "Personal Care", "Footwear",
    "Free Items", "Sporting Goods", "Home",
}


from evaluation.common import read_styles as read_kaggle_styles  # noqa: E402


def read_styles():
    """Source metadata of every catalog product: Kaggle styles.csv plus our own products."""
    custom = pd.read_csv(PROJECT_DIR / "dataset" / "custom_products.csv")
    return pd.concat([read_kaggle_styles(), custom], ignore_index=True)


@pytest.fixture(scope="session")
def products():
    return pd.read_csv(ARTIFACTS_DIR / "products.csv")


@pytest.fixture(scope="session")
def embeddings():
    return np.load(ARTIFACTS_DIR / "embeddings.npy")


@pytest.fixture(scope="session")
def product_ids():
    return np.load(ARTIFACTS_DIR / "product_ids.npy")


@pytest.fixture(scope="session")
def client():
    """TestClient with the app's real startup (loads ResNet50 and the index once)."""
    from fastapi.testclient import TestClient
    from backend.main import app

    with TestClient(app) as test_client:
        assert app.state.engine is not None, app.state.engine_error
        yield test_client


@pytest.fixture(scope="session")
def engine(client):
    """The VisualSearchEngine loaded by the app (no second model load)."""
    return client.app.state.engine


@pytest.fixture(scope="session")
def sample_product(products):
    """A fixed catalog product used as a known query (first row, sorted by ID)."""
    row = products.iloc[0]
    return {
        "id": int(row["id"]),
        "path": PROJECT_DIR / row["image_path"],
        "name": row["productDisplayName"],
    }


def image_bytes(image, fmt, **save_kwargs):
    buffer = io.BytesIO()
    image.save(buffer, format=fmt, **save_kwargs)
    return buffer.getvalue()


@pytest.fixture(scope="session")
def catalog_image(sample_product):
    with Image.open(sample_product["path"]) as img:
        img.load()
        return img.copy()
