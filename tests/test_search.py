"""C. Similarity search tests.

Covers the ranking function (src/similarity_search.py) with synthetic data,
and the full search engine (src/search_engine.py) with real catalog images.
Query images in other formats are created in memory from a catalog image.
"""

import io

import numpy as np
import pandas as pd
import pytest
from PIL import Image

from conftest import PROJECT_DIR, image_bytes
from src.similarity_search import search_by_embedding


# --- Ranking function with synthetic data ---------------------------------

def _toy_index(n=6, dim=2048, seed=0):
    rng = np.random.default_rng(seed)
    vectors = rng.normal(size=(n, dim)).astype(np.float32)
    vectors /= np.linalg.norm(vectors, axis=1, keepdims=True)
    ids = np.arange(100, 100 + n)
    products = pd.DataFrame({
        "id": ids,
        "productDisplayName": [f"Product {i}" for i in ids],
        "image_path": [f"dataset/images/{i}.jpg" for i in ids],
    })
    return vectors, ids, products


def test_ranking_is_exact_cosine_order():
    vectors, ids, products = _toy_index()
    query = vectors[2] + 0.1 * vectors[4]
    results = search_by_embedding(query, vectors, ids, products, top_k=6)

    expected = vectors @ (query / np.linalg.norm(query))
    assert [r["product_id"] for r in results] == ids[np.argsort(-expected)].tolist()
    np.testing.assert_allclose([r["similarity_score"] for r in results], np.sort(expected)[::-1], atol=1e-6)
    assert results[0]["product_id"] == 102


def test_identical_vector_scores_one():
    vectors, ids, products = _toy_index()
    top = search_by_embedding(vectors[3], vectors, ids, products, top_k=1)[0]
    assert top["product_id"] == 103
    assert top["similarity_score"] == pytest.approx(1.0, abs=1e-6)


def test_unnormalized_query_gives_same_ranking():
    vectors, ids, products = _toy_index()
    a = search_by_embedding(vectors[1], vectors, ids, products, top_k=6)
    b = search_by_embedding(vectors[1] * 37.5, vectors, ids, products, top_k=6)
    assert [r["product_id"] for r in a] == [r["product_id"] for r in b]


def test_top_k_larger_than_catalog_is_capped():
    vectors, ids, products = _toy_index(n=4)
    assert len(search_by_embedding(vectors[0], vectors, ids, products, top_k=10)) == 4


@pytest.mark.parametrize(
    "case",
    ["zero-query", "wrong-dimension", "ids-misaligned", "products-misaligned"],
)
def test_invalid_ranking_inputs_raise(case):
    vectors, ids, products = _toy_index()
    query = vectors[0]
    if case == "zero-query":
        query = np.zeros(2048, dtype=np.float32)
    elif case == "wrong-dimension":
        query = np.ones(512, dtype=np.float32)
    elif case == "ids-misaligned":
        ids = ids[:-1]
    elif case == "products-misaligned":
        products = products.iloc[:-1]
    with pytest.raises(ValueError):
        search_by_embedding(query, vectors, ids, products, top_k=3)


# --- Full search engine with real images ----------------------------------

def _check_result_list(results, expected_count, products):
    assert len(results) == expected_count

    scores = [r["similarity_score"] for r in results]
    assert all(np.isfinite(scores)), scores
    assert all(-1.0 - 1e-5 <= s <= 1.0 + 1e-5 for s in scores), scores
    assert scores == sorted(scores, reverse=True), "results not sorted by descending similarity"

    returned_ids = [r["product_id"] for r in results]
    assert len(set(returned_ids)) == len(returned_ids), f"duplicates in {returned_ids}"

    catalog = products.set_index("id")
    for result in results:
        assert result["product_id"] in catalog.index
        row = catalog.loc[result["product_id"]]
        assert result["name"] == row["productDisplayName"]
        assert result["image_path"] == row["image_path"]
        assert (PROJECT_DIR / result["image_path"]).is_file()


def test_default_search_returns_top_10(engine, products, sample_product):
    results = engine.search(sample_product["path"])
    _check_result_list(results, 10, products)


@pytest.mark.parametrize("top_k", [1, 5, 10, 25])
def test_search_returns_requested_count(engine, products, sample_product, top_k):
    results = engine.search(sample_product["path"], top_k=top_k)
    _check_result_list(results, top_k, products)


def test_catalog_image_finds_itself_first(engine, sample_product):
    top = engine.search(sample_product["path"], top_k=1)[0]
    assert top["product_id"] == sample_product["id"]
    assert top["similarity_score"] > 0.999


def test_search_is_deterministic(engine, sample_product):
    a = engine.search(sample_product["path"])
    b = engine.search(sample_product["path"])
    assert [r["product_id"] for r in a] == [r["product_id"] for r in b]
    np.testing.assert_allclose(
        [r["similarity_score"] for r in a], [r["similarity_score"] for r in b], atol=1e-6
    )


def _variants(image):
    """The same product photo in several file formats and colour modes."""
    rgba = image.convert("RGBA")
    rgba.putalpha(200)
    return {
        "jpeg": ("JPEG", image.convert("RGB"), {"quality": 90}),
        "png-rgb": ("PNG", image.convert("RGB"), {}),
        "png-rgba": ("PNG", rgba, {}),
        "png-grayscale": ("PNG", image.convert("L"), {}),
        "png-palette": ("PNG", image.convert("RGB").convert("P", palette=Image.Palette.ADAPTIVE), {}),
        "webp": ("WEBP", image.convert("RGB"), {"quality": 90}),
        "bmp": ("BMP", image.convert("RGB"), {}),
    }


@pytest.mark.parametrize(
    "variant", ["jpeg", "png-rgb", "png-rgba", "png-grayscale", "png-palette", "webp", "bmp"]
)
def test_search_works_for_image_formats(engine, products, catalog_image, sample_product, variant):
    """The engine accepts any format Pillow can decode.

    Note: the public API only accepts JPEG and PNG (see test_api.py).
    Colour-preserving formats should still find the source product first.
    """
    fmt, image, kwargs = _variants(catalog_image)[variant]
    reopened = Image.open(io.BytesIO(image_bytes(image, fmt, **kwargs)))
    results = engine.search(reopened, top_k=10)
    _check_result_list(results, 10, products)

    if variant != "png-grayscale":  # greyscale changes appearance; only require a valid list
        assert results[0]["product_id"] == sample_product["id"], (variant, results[0])


def test_missing_query_file_raises(engine, tmp_path):
    with pytest.raises(FileNotFoundError):
        engine.search(tmp_path / "does_not_exist.jpg")


@pytest.mark.parametrize("content", [b"", b"this is not an image", "truncated"])
def test_corrupt_query_file_raises_value_error(engine, tmp_path, sample_product, content):
    if content == "truncated":
        full = sample_product["path"].read_bytes()
        content = full[: len(full) // 2]
    path = tmp_path / "query.jpg"
    path.write_bytes(content)
    with pytest.raises(ValueError):
        engine.search(path)


def test_query_of_wrong_type_raises(engine):
    with pytest.raises(TypeError):
        engine.search(12345)


@pytest.mark.parametrize("top_k, error", [(0, ValueError), (-3, ValueError), ("5", TypeError), (True, TypeError), (2.5, TypeError)])
def test_invalid_top_k_raises(engine, sample_product, top_k, error):
    with pytest.raises(error):
        engine.search(sample_product["path"], top_k=top_k)
