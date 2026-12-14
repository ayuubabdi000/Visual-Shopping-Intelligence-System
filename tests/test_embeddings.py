"""B. Model and embedding tests.

The stored embeddings are only read and compared; they are never rebuilt.
"""

import numpy as np
import pytest
import torch
import torch.nn as nn

from conftest import EXPECTED_FEATURE_DIM, EXPECTED_PRODUCTS, PROJECT_DIR
from src.indexing import load_index, validate_index


# --- ResNet50 feature extractor -------------------------------------------

def test_model_loads_as_feature_extractor(engine):
    extractor = engine.extractor
    assert isinstance(extractor.model.fc, nn.Identity), "classification layer not removed"
    assert not extractor.model.training, "model is not in eval mode"
    assert not any(p.requires_grad for p in extractor.model.parameters())


def test_single_image_returns_2048_features(engine):
    features = engine.extractor.extract_features(torch.rand(3, 224, 224))
    assert tuple(features.shape) == (1, EXPECTED_FEATURE_DIM)


def test_batch_returns_one_row_per_image(engine):
    features = engine.extractor.extract_features(torch.rand(4, 3, 224, 224))
    assert tuple(features.shape) == (4, EXPECTED_FEATURE_DIM)


def test_extracted_features_are_finite_and_normalized(engine):
    features = engine.extractor.extract_features(torch.rand(2, 3, 224, 224)).cpu().numpy()
    assert np.isfinite(features).all()
    np.testing.assert_allclose(np.linalg.norm(features, axis=1), 1.0, atol=1e-5)


def test_extraction_is_deterministic(engine, sample_product):
    first = engine.extractor.extract_image_features(sample_product["path"]).numpy()
    second = engine.extractor.extract_image_features(sample_product["path"]).numpy()
    np.testing.assert_allclose(first, second, atol=1e-6)


@pytest.mark.parametrize(
    "bad_input, error",
    [
        ("not a tensor", TypeError),
        (torch.rand(1, 1, 224, 224), ValueError),          # wrong channel count
        (torch.rand(0, 3, 224, 224), ValueError),          # empty batch
        (torch.full((1, 3, 224, 224), float("nan")), ValueError),
    ],
    ids=["non-tensor", "one-channel", "empty-batch", "nan-values"],
)
def test_invalid_model_input_is_rejected(engine, bad_input, error):
    with pytest.raises(error):
        engine.extractor.extract_features(bad_input)


# --- Stored embeddings (read only) ----------------------------------------

def test_embedding_shape_and_dtype(embeddings):
    assert embeddings.shape == (EXPECTED_PRODUCTS, EXPECTED_FEATURE_DIM)
    assert embeddings.dtype == np.float32


def test_embeddings_are_finite(embeddings):
    bad_rows = np.flatnonzero(~np.isfinite(embeddings).all(axis=1))
    assert bad_rows.size == 0, f"Rows with NaN/inf: {bad_rows[:20].tolist()}"


def test_embeddings_are_l2_normalized(embeddings):
    norms = np.linalg.norm(embeddings, axis=1)
    worst = float(np.abs(norms - 1).max())
    assert worst < 1e-5, f"max |norm - 1| = {worst}"


def test_no_zero_or_constant_embeddings(embeddings):
    assert (np.abs(embeddings).sum(axis=1) > 0).all()
    assert (embeddings.std(axis=1) > 0).all()


def test_embedding_count_matches_catalog(embeddings, product_ids, products):
    assert len(embeddings) == len(product_ids) == len(products) == EXPECTED_PRODUCTS


def test_project_validator_accepts_index(embeddings, product_ids, products):
    validate_index(embeddings, product_ids, products)  # raises on any problem
    loaded_embeddings, loaded_ids, loaded_products = load_index(PROJECT_DIR / "artifacts")
    assert loaded_embeddings.shape == embeddings.shape
    assert np.array_equal(loaded_ids, product_ids)


def test_engine_uses_the_stored_index(engine, embeddings, product_ids):
    assert np.array_equal(engine.product_ids, product_ids)
    assert np.array_equal(engine.embeddings, embeddings)


@pytest.mark.slow
def test_stored_embeddings_match_fresh_extraction(engine, embeddings, products):
    """Re-extract 20 random catalog images (seed 42) and compare, without saving.

    Confirms that the stored index was produced by the same model weights and
    preprocessing that the live search engine uses for query images.
    """
    rng = np.random.default_rng(42)
    rows = rng.choice(len(products), size=20, replace=False)
    paths = [PROJECT_DIR / products.iloc[i]["image_path"] for i in rows]

    fresh = engine.extractor.extract_image_features(paths).numpy()
    cosine = (fresh * embeddings[rows]).sum(axis=1)

    assert cosine.min() > 0.999, (
        f"min cosine {cosine.min():.6f}; per product: "
        f"{dict(zip(products.iloc[rows]['id'].tolist(), cosine.round(6).tolist()))}"
    )
