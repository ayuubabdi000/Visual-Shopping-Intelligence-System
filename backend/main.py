"""FastAPI backend for the AI Visual Shopping system.

Run from the project root:
    .venv\\Scripts\\python -m uvicorn backend.main:app --reload --port 8000
"""

import logging
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from starlette.concurrency import run_in_threadpool

from backend import config
from backend.schemas import ErrorResponse, SearchResponse, SearchResult
from backend.validation import open_image, read_upload
from src.search_engine import VisualSearchEngine


logger = logging.getLogger("visual_search_api")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load the search engine once. If loading fails, keep the server up and report why."""

    app.state.engine = None
    app.state.engine_error = None
    app.state.image_paths = {}
    app.state.metadata = {}

    try:
        engine = VisualSearchEngine(config.ARTIFACTS_DIR)
        app.state.engine = engine
        # product_id -> relative image path, for the image endpoint
        app.state.image_paths = dict(
            zip(engine.products["id"].astype(int), engine.products["image_path"])
        )
        # product_id -> catalog metadata, for search results
        app.state.metadata = {
            int(row["id"]): row
            for row in engine.products.fillna("").to_dict(orient="records")
        }
        logger.info("Search engine ready: %d products", len(engine.product_ids))

    except FileNotFoundError as error:
        app.state.engine_error = (
            f"Catalog files are missing. Rebuild the index in artifacts/. ({error})"
        )
        logger.error(app.state.engine_error)

    except Exception as error:
        app.state.engine_error = f"Search engine failed to load: {error}"
        logger.exception("Search engine failed to load")

    yield


app = FastAPI(
    title="AI Visual Shopping API",
    description="Upload a product image and get visually similar catalog products.",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


# Every error response uses one shape: {"detail": "<human readable message>"}

@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    messages = []
    for error in exc.errors():
        field = error.get("loc", ["", "input"])[-1]
        messages.append(f"{field}: {error.get('msg', 'invalid value')}")
    return JSONResponse(status_code=422, content={"detail": "; ".join(messages)})


@app.exception_handler(Exception)
async def unexpected_error_handler(request: Request, exc: Exception):
    logger.exception("Unexpected error on %s", request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "Something went wrong. Please try again."},
    )


@app.get("/api/health")
def health(request: Request):
    engine = request.app.state.engine

    if engine is None:
        return JSONResponse(
            status_code=503,
            content={
                "status": "unavailable",
                "detail": request.app.state.engine_error or "Search engine is not loaded.",
            },
        )

    return {"status": "ok", "catalog_size": len(engine.product_ids)}


@app.get("/api/products/{product_id}/image")
def product_image(product_id: int, request: Request):
    # Paths come only from the catalog, never from the client
    relative_path = request.app.state.image_paths.get(product_id)

    if relative_path is None:
        raise HTTPException(status_code=404, detail="Product not found.")

    image_path = (config.PROJECT_DIR / Path(relative_path)).resolve()

    if not image_path.is_relative_to(config.PROJECT_DIR) or not image_path.is_file():
        raise HTTPException(status_code=404, detail="Product image not found.")

    return FileResponse(image_path)


@app.post(
    "/api/search",
    response_model=SearchResponse,
    responses={
        400: {"model": ErrorResponse, "description": "Invalid or corrupt image"},
        413: {"model": ErrorResponse, "description": "Image too large"},
        422: {"model": ErrorResponse, "description": "Invalid top_k"},
        500: {"model": ErrorResponse, "description": "Search failed"},
        503: {"model": ErrorResponse, "description": "Catalog unavailable"},
    },
)
async def search(
    request: Request,
    file: UploadFile = File(..., description="JPG, JPEG or PNG product image"),
    top_k: int = Form(config.MAX_TOP_K, description=f"Number of results (1-{config.MAX_TOP_K})"),
):
    if not 1 <= top_k <= config.MAX_TOP_K:
        raise HTTPException(
            status_code=422,
            detail=f"top_k must be between 1 and {config.MAX_TOP_K}.",
        )

    engine = request.app.state.engine
    if engine is None:
        raise HTTPException(
            status_code=503,
            detail=request.app.state.engine_error or "Search engine is not loaded.",
        )

    data = await read_upload(file, config.MAX_UPLOAD_MB)
    image = open_image(data)

    try:
        # The model is CPU-heavy: run it off the event loop.
        # preprocessing.py handles RGB conversion, EXIF rotation and transparency.
        matches = await run_in_threadpool(engine.search, image=image, top_k=top_k)
    except Exception:
        logger.exception("Search failed")
        raise HTTPException(status_code=500, detail="Search failed. Please try again.")
    finally:
        image.close()

    metadata = request.app.state.metadata
    results = []

    for rank, match in enumerate(matches, start=1):
        product_id = match["product_id"]
        info = metadata.get(product_id, {})
        results.append(
            SearchResult(
                rank=rank,
                product_id=product_id,
                name=match["name"],
                similarity_score=round(match["similarity_score"], 6),
                image_url=f"/api/products/{product_id}/image",
                category=str(info.get("masterCategory", "")),
                article_type=str(info.get("articleType", "")),
                colour=str(info.get("baseColour", "")),
                gender=str(info.get("gender", "")),
            )
        )

    return SearchResponse(count=len(results), results=results)
