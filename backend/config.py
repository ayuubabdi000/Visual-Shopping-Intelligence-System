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

# Largest accepted photo, in megapixels. A small file can decode to a huge image.
MAX_IMAGE_MEGAPIXELS = float(os.getenv("MAX_IMAGE_MEGAPIXELS", "25"))

# Searches that may run at the same time. Others wait, so memory use stays limited.
MAX_CONCURRENT_SEARCHES = max(1, int(os.getenv("MAX_CONCURRENT_SEARCHES", "2")))

LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()

# Comma-separated list of frontend origins allowed to call the API
ALLOWED_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
    if origin.strip()
]
