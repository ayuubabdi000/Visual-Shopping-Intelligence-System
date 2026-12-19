"""Upload validation: file type, size and real image content."""

import io
import warnings
from pathlib import Path

from fastapi import HTTPException, UploadFile
from PIL import Image, UnidentifiedImageError

from backend import config


ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png"}
ALLOWED_FORMATS = {"JPEG", "PNG"}

UNSUPPORTED_TYPE = "Unsupported file type. Please upload a JPG, JPEG or PNG image."
INVALID_IMAGE = "The file is not a valid image or is corrupted."
TOO_MANY_PIXELS = "Image dimensions are too large to process."


async def read_upload(file: UploadFile, max_mb: int) -> bytes:
    """Check the extension and size, then return the file bytes."""

    extension = Path(file.filename or "").suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail=UNSUPPORTED_TYPE)

    max_bytes = max_mb * 1024 * 1024
    # Read one byte past the limit, so oversize files are detected without reading them fully
    data = await file.read(max_bytes + 1)

    if not data:
        raise HTTPException(status_code=400, detail="The uploaded file is empty.")

    if len(data) > max_bytes:
        raise HTTPException(
            status_code=413,
            detail=f"Image is too large. Maximum size is {max_mb} MB.",
        )

    return data


def open_image(data: bytes) -> Image.Image:
    """
    Open the bytes as an image and make sure it is a real, complete JPEG or PNG.
    The extension alone is not trusted.
    """

    try:
        with warnings.catch_warnings():
            # Treat very large pixel counts as errors (decompression bomb guard)
            warnings.simplefilter("error", Image.DecompressionBombWarning)

            # verify() checks the file structure, but leaves the image unusable,
            # so the image is opened a second time to decode all pixels.
            with Image.open(io.BytesIO(data)) as probe:
                real_format = probe.format
                width, height = probe.size  # read from the header, before decoding
                probe.verify()

            if real_format not in ALLOWED_FORMATS:
                raise HTTPException(status_code=400, detail=UNSUPPORTED_TYPE)

            if width * height > config.MAX_IMAGE_MEGAPIXELS * 1_000_000:
                raise HTTPException(status_code=400, detail=TOO_MANY_PIXELS)

            image = Image.open(io.BytesIO(data))
            image.load()  # truncated or corrupt pixel data fails here

    except HTTPException:
        raise
    except (Image.DecompressionBombError, Image.DecompressionBombWarning):
        raise HTTPException(
            status_code=400,
            detail=TOO_MANY_PIXELS,
        )
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError):
        raise HTTPException(status_code=400, detail=INVALID_IMAGE)

    return image
