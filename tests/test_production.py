"""E. Production behaviour: limits, CORS on errors, safe errors, logging headers."""

import asyncio
import importlib

import pytest
from PIL import Image

from backend import config, main
from conftest import image_bytes
from test_api import patched_state


ORIGIN = {"Origin": config.ALLOWED_ORIGINS[0]}


def _search(client, data, **kwargs):
    return client.post("/api/search", files={"file": ("q.jpg", data, "image/jpeg")}, **kwargs)


@pytest.fixture
def small_jpeg():
    return image_bytes(Image.new("RGB", (64, 64), "navy"), "JPEG")


# --- CPU only ---------------------------------------------------------------

def test_model_runs_on_cpu(engine):
    assert engine.extractor.device.type == "cpu"
    assert {p.device.type for p in engine.extractor.model.parameters()} == {"cpu"}


# --- Upload limits ----------------------------------------------------------

def test_image_with_too_many_pixels_is_refused(client, monkeypatch, small_jpeg):
    monkeypatch.setattr(config, "MAX_IMAGE_MEGAPIXELS", 0.001)
    response = _search(client, small_jpeg)
    assert response.status_code == 400
    assert response.json()["detail"] == "Image dimensions are too large to process."


def test_small_file_with_huge_dimensions_is_refused(client):
    bomb = image_bytes(Image.new("1", (6000, 6000)), "PNG")  # 36 MP in a few KB
    assert len(bomb) < 100_000
    response = _search(client, bomb)
    assert response.status_code == 400


def test_oversized_request_is_refused_by_content_length(client):
    body = b"x" * ((config.MAX_UPLOAD_MB + 2) * 1024 * 1024)
    response = _search(client, body, headers=ORIGIN)
    assert response.status_code == 413
    assert "Maximum size" in response.json()["detail"]
    assert response.headers["access-control-allow-origin"] == ORIGIN["Origin"]


def test_oversized_request_without_content_length_is_refused(client):
    def chunks():
        yield b'--b\r\nContent-Disposition: form-data; name="file"; filename="a.jpg"\r\n\r\n'
        for _ in range(config.MAX_UPLOAD_MB + 2):
            yield b"x" * (1024 * 1024)
        yield b"\r\n--b--\r\n"

    response = client.post(
        "/api/search", content=chunks(),
        headers={"Content-Type": "multipart/form-data; boundary=b"},
    )
    assert response.status_code == 413


# --- Product images ------------------------------------------------------------

def test_product_image_can_be_cached(client, sample_product):
    response = client.get(f"/api/products/{sample_product['id']}/image")
    assert response.status_code == 200
    assert response.headers["cache-control"] == "public, max-age=86400"


# --- Errors and logs ----------------------------------------------------------

def test_busy_server_answers_503_and_recovers(client, monkeypatch, small_jpeg):
    monkeypatch.setattr(main, "SEARCH_QUEUE_SECONDS", 0.05)
    with patched_state(client.app.state, search_slots=asyncio.Semaphore(0)):
        response = _search(client, small_jpeg, headers=ORIGIN)
    assert response.status_code == 503
    assert response.headers["retry-after"] == "5"
    assert "busy" in response.json()["detail"]
    assert _search(client, small_jpeg).status_code == 200


def test_search_slot_is_released_after_errors(client, small_jpeg):
    for _ in range(config.MAX_CONCURRENT_SEARCHES + 2):
        assert _search(client, b"not an image").status_code == 400
    assert _search(client, small_jpeg).status_code == 200


def test_unexpected_error_is_clean_json_with_cors(client, monkeypatch, small_jpeg):
    def fail(**_):
        raise RuntimeError("secret path C:/private")

    monkeypatch.setattr(main, "SearchResult", fail)
    response = _search(client, small_jpeg, headers=ORIGIN)
    assert response.status_code == 500
    assert response.json() == {"detail": "Something went wrong. Please try again."}
    assert response.headers["access-control-allow-origin"] == ORIGIN["Origin"]


def test_startup_error_does_not_reveal_paths(monkeypatch, tmp_path):
    from fastapi.testclient import TestClient

    app = main.app
    saved = dict(app.state._state)
    monkeypatch.setattr(config, "ARTIFACTS_DIR", tmp_path / "private-folder")
    try:
        with TestClient(app) as broken:
            response = broken.get("/api/health")
        assert response.status_code == 503
        assert "private-folder" not in response.text
    finally:
        app.state._state.clear()
        app.state._state.update(saved)


def test_responses_have_request_id_and_nosniff(client):
    response = client.get("/api/health")
    assert len(response.headers["x-request-id"]) == 12
    assert response.headers["x-content-type-options"] == "nosniff"


def test_unknown_origin_gets_no_cors_header(client):
    response = client.get("/api/health", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in response.headers


# --- Settings -----------------------------------------------------------------

def test_settings_are_cleaned(monkeypatch):
    with monkeypatch.context() as env:
        env.setenv("ALLOWED_ORIGINS", "https://shop.vercel.app/, http://localhost:3000 ,")
        importlib.reload(config)
        assert config.ALLOWED_ORIGINS == ["https://shop.vercel.app", "http://localhost:3000"]
    importlib.reload(config)
