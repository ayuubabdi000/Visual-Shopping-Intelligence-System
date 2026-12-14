"""D. Backend API tests (FastAPI TestClient against the real app and index).

Expected status codes come from the implementation in backend/main.py and
backend/validation.py:
    400 unsupported / empty / corrupt image, 413 too large, 422 invalid top_k,
    404 unknown product or missing image file, 500 search failure,
    503 engine not loaded.

Failure states (missing image file, engine not loaded, engine error) are
simulated with monkeypatch on the in-memory app state only; files on disk are
never touched and every patch is undone after its test.
"""

import io
from contextlib import contextmanager

import pytest
from PIL import Image

from backend import config
from conftest import EXPECTED_PRODUCTS, image_bytes


@contextmanager
def patched_state(state, **values):
    """Temporarily replace app.state attributes and always restore them.

    monkeypatch.setattr is not used here: on Starlette's State object its undo
    deletes the attribute instead of restoring it (pytest 9.2).
    """
    saved = {name: getattr(state, name) for name in values}
    try:
        for name, value in values.items():
            setattr(state, name, value)
        yield
    finally:
        for name, value in saved.items():
            setattr(state, name, value)


def _search(client, data, filename="query.jpg", content_type="image/jpeg", **form):
    return client.post(
        "/api/search",
        files={"file": (filename, data, content_type)},
        data={k: str(v) for k, v in form.items()},
    )


@pytest.fixture(scope="module")
def jpeg_bytes(sample_product):
    return sample_product["path"].read_bytes()


# --- GET /api/health -------------------------------------------------------

def test_health_ok(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok", "catalog_size": EXPECTED_PRODUCTS}


def test_health_reports_unloaded_engine(client):
    with patched_state(client.app.state, engine=None, engine_error="simulated load failure"):
        response = client.get("/api/health")
    assert response.status_code == 503
    assert response.json() == {"status": "unavailable", "detail": "simulated load failure"}


# --- GET /api/products/{product_id}/image ---------------------------------

def test_product_image_ok(client, sample_product):
    response = client.get(f"/api/products/{sample_product['id']}/image")
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/jpeg"
    assert response.content == sample_product["path"].read_bytes()


def test_product_image_unknown_id(client):
    response = client.get("/api/products/999999999/image")
    assert response.status_code == 404
    assert response.json() == {"detail": "Product not found."}


@pytest.mark.parametrize("bad_id", ["abc", "1.5"])
def test_product_image_non_integer_id(client, bad_id):
    response = client.get(f"/api/products/{bad_id}/image")
    assert response.status_code == 422
    assert "product_id" in response.json()["detail"]


def test_product_image_missing_file(client, sample_product, monkeypatch):
    monkeypatch.setitem(
        client.app.state.image_paths, sample_product["id"], "dataset/images/__missing_test_file__.jpg"
    )
    response = client.get(f"/api/products/{sample_product['id']}/image")
    assert response.status_code == 404
    assert response.json() == {"detail": "Product image not found."}


def test_product_image_path_outside_project_is_refused(client, sample_product, monkeypatch):
    monkeypatch.setitem(client.app.state.image_paths, sample_product["id"], "../../../../Windows/win.ini")
    response = client.get(f"/api/products/{sample_product['id']}/image")
    assert response.status_code == 404


# --- POST /api/search: success ------------------------------------------

def test_search_default_returns_top_10(client, jpeg_bytes, sample_product):
    response = _search(client, jpeg_bytes)
    assert response.status_code == 200
    body = response.json()

    assert body["count"] == 10 == len(body["results"])
    assert [r["rank"] for r in body["results"]] == list(range(1, 11))

    scores = [r["similarity_score"] for r in body["results"]]
    assert scores == sorted(scores, reverse=True)
    assert len({r["product_id"] for r in body["results"]}) == 10

    top = body["results"][0]
    assert top["product_id"] == sample_product["id"]
    assert top["name"] == sample_product["name"]
    assert top["image_url"] == f"/api/products/{sample_product['id']}/image"
    for field in ["category", "article_type", "colour", "gender"]:
        assert top[field], f"empty {field}"


def test_search_result_images_are_served(client, jpeg_bytes):
    for result in _search(client, jpeg_bytes, top_k=5).json()["results"]:
        image = client.get(result["image_url"])
        assert image.status_code == 200, result
        assert image.headers["content-type"] == "image/jpeg"


@pytest.mark.parametrize("top_k", [1, 5, config.MAX_TOP_K])
def test_search_valid_top_k(client, jpeg_bytes, top_k):
    response = _search(client, jpeg_bytes, top_k=top_k)
    assert response.status_code == 200
    assert response.json()["count"] == top_k


def test_search_accepts_png(client, catalog_image, sample_product):
    data = image_bytes(catalog_image.convert("RGBA"), "PNG")
    response = _search(client, data, filename="query.png", content_type="image/png")
    assert response.status_code == 200
    assert response.json()["results"][0]["product_id"] == sample_product["id"]


def test_search_accepts_uppercase_jpeg_extension(client, jpeg_bytes):
    assert _search(client, jpeg_bytes, filename="PHOTO.JPEG").status_code == 200


def test_search_trusts_content_not_extension(client, catalog_image):
    """PNG bytes named .jpg are still a supported format, so they are accepted."""
    data = image_bytes(catalog_image.convert("RGB"), "PNG")
    assert _search(client, data, filename="actually_png.jpg").status_code == 200


def test_cors_allows_configured_frontend(client):
    origin = config.ALLOWED_ORIGINS[0]
    response = client.options(
        "/api/search",
        headers={"Origin": origin, "Access-Control-Request-Method": "POST"},
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == origin


# --- POST /api/search: invalid requests ---------------------------------

@pytest.mark.parametrize("top_k", [0, -1, config.MAX_TOP_K + 1, 1000])
def test_search_top_k_out_of_range(client, jpeg_bytes, top_k):
    response = _search(client, jpeg_bytes, top_k=top_k)
    assert response.status_code == 422
    assert response.json() == {"detail": f"top_k must be between 1 and {config.MAX_TOP_K}."}


@pytest.mark.parametrize("top_k", ["abc", "2.5"])
def test_search_top_k_not_an_integer(client, jpeg_bytes, top_k):
    response = _search(client, jpeg_bytes, top_k=top_k)
    assert response.status_code == 422
    assert "top_k" in response.json()["detail"]


def test_search_empty_top_k_uses_default(client, jpeg_bytes):
    """Observed behaviour, recorded as a finding: FastAPI treats an empty form
    value as "not provided", so top_k="" falls back to the default (10)
    instead of returning 422."""
    response = _search(client, jpeg_bytes, top_k="")
    assert response.status_code == 200
    assert response.json()["count"] == config.MAX_TOP_K


def test_search_without_file(client):
    response = client.post("/api/search", data={"top_k": "5"})
    assert response.status_code == 422
    assert "file" in response.json()["detail"]


def test_search_empty_upload(client):
    response = _search(client, b"")
    assert response.status_code == 400
    assert response.json() == {"detail": "The uploaded file is empty."}


@pytest.mark.parametrize("filename", ["query.gif", "query.webp", "query.txt", "query.pdf", "noextension"])
def test_search_rejects_unsupported_extension(client, jpeg_bytes, filename):
    response = _search(client, jpeg_bytes, filename=filename, content_type="application/octet-stream")
    assert response.status_code == 400
    assert response.json()["detail"].startswith("Unsupported file type")


@pytest.mark.parametrize("fmt", ["GIF", "WEBP", "BMP"])
def test_search_rejects_other_format_disguised_as_png(client, catalog_image, fmt):
    data = image_bytes(catalog_image.convert("RGB"), fmt)
    response = _search(client, data, filename="disguised.png", content_type="image/png")
    assert response.status_code == 400
    assert response.json()["detail"].startswith("Unsupported file type")


def test_search_rejects_non_image_bytes(client):
    response = _search(client, b"%PDF-1.4 definitely not an image" * 10)
    assert response.status_code == 400
    assert response.json() == {"detail": "The file is not a valid image or is corrupted."}


def test_search_rejects_truncated_jpeg(client, jpeg_bytes):
    response = _search(client, jpeg_bytes[: len(jpeg_bytes) // 2])
    assert response.status_code == 400
    assert response.json() == {"detail": "The file is not a valid image or is corrupted."}


def test_search_rejects_oversized_upload(client):
    too_big = b"\xff" * (config.MAX_UPLOAD_MB * 1024 * 1024 + 1)
    response = _search(client, too_big)
    assert response.status_code == 413
    assert response.json() == {"detail": f"Image is too large. Maximum size is {config.MAX_UPLOAD_MB} MB."}


def test_search_rejects_decompression_bomb(client):
    """A small PNG file that decodes to more pixels than Pillow's safety limit."""
    side = int((Image.MAX_IMAGE_PIXELS + 1) ** 0.5) + 1
    data = image_bytes(Image.new("1", (side, side)), "PNG", optimize=True)
    assert len(data) < config.MAX_UPLOAD_MB * 1024 * 1024
    response = _search(client, data, filename="bomb.png", content_type="image/png")
    assert response.status_code == 400
    assert response.json() == {"detail": "Image dimensions are too large to process."}


# --- POST /api/search: server-side failures ------------------------------

def test_search_when_engine_not_loaded(client, jpeg_bytes):
    with patched_state(client.app.state, engine=None, engine_error="simulated load failure"):
        response = _search(client, jpeg_bytes)
    assert response.status_code == 503
    assert response.json() == {"detail": "simulated load failure"}


def test_search_engine_exception_returns_500(client, jpeg_bytes, monkeypatch):
    def broken_search(*args, **kwargs):
        raise RuntimeError("simulated model failure")

    monkeypatch.setattr(client.app.state.engine, "search", broken_search)
    response = _search(client, jpeg_bytes)
    assert response.status_code == 500
    assert response.json() == {"detail": "Search failed. Please try again."}
    assert "simulated" not in response.text  # internal error text is not leaked


def test_app_state_restored_after_failure_simulations(client):
    """Guard: the simulations above must leave the real engine in place."""
    assert client.app.state.engine is not None
    assert client.get("/api/health").status_code == 200
