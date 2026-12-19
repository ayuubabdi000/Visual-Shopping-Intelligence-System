# Backend image: FastAPI + ResNet50 search, CPU only.
# Product photos are NOT inside: attach dataset/images/ to /app/dataset/images (read-only).

# --- Step 1: get the ResNet50 weights (103 MB) ---
# Built into the image, so starting the backend needs no internet.
# The checksum makes the build fail if the download is damaged or changed.
FROM scratch AS weights
ADD --chmod=644 --checksum=sha256:11ad3fa62ca79e40addfd354a8ec4b7c75143b3038b8d2a807fbc68deab379ca \
    https://download.pytorch.org/models/resnet50-11ad3fa6.pth /

# --- Step 2: the backend itself ---
# Python 3.15 is the version the project is developed and tested with.
FROM python:3.15-slim

WORKDIR /app

# PYTHONUNBUFFERED: show logs immediately.
# TORCH_HOME: where PyTorch looks for the weights.
# OMP_NUM_THREADS: CPU threads for PyTorch; 2 suits a 2-core VPS.
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    TORCH_HOME=/app/.torch \
    OMP_NUM_THREADS=2

# Packages are installed before the code is copied, so a code change does not
# reinstall them. The cache keeps finished downloads out of the image but
# available to the next build.
COPY backend/requirements-render.txt backend/requirements-render.txt
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install --timeout 60 --retries 10 --progress-bar off -r backend/requirements-render.txt

COPY --from=weights /resnet50-11ad3fa6.pth .torch/hub/checkpoints/

COPY artifacts artifacts
COPY src src
COPY backend backend

# Run as a normal user, not root
RUN useradd --create-home --uid 10001 app
USER app

EXPOSE 8000

# /api/health returns 503 when the model or index did not load
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
    CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/api/health', timeout=5)"]

# One process only: each process would load its own copy of the model (about 600 MB)
# --no-access-log: the app writes its own line per request (backend/middleware.py)
CMD ["uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000", "--no-access-log"]
