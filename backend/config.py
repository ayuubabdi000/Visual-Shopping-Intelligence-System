"""Backend settings. Every value can be overridden with an environment variable."""

import os
from pathlib import Path


# Resolved from this file's location, so the server works from any directory
PROJECT_DIR = Path(
    os.getenv("PROJECT_DIR", Path(__file__).resolve().parent.parent)
).resolve()

ARTIFACTS_DIR = Path(
    os.getenv("ARTIFACTS_DIR", PROJECT_DIR / "artifacts")
).resolve()

MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "10"))
MAX_TOP_K = int(os.getenv("MAX_TOP_K", "10"))

# Comma-separated list of frontend origins allowed to call the API
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]
