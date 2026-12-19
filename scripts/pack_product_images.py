"""Pack the photos of the catalog products into one file, to copy to a server.

dataset/images/ holds many photos that the catalog does not use. This reads
artifacts/products.csv and packs only the needed ones. Originals are only read.

Run from anywhere:
    .venv\\Scripts\\python scripts/pack_product_images.py

Creates deploy/product-images.tar, which unpacks to a folder named images/.
"""

import csv
import hashlib
import os
import sys
import tarfile
from pathlib import Path


PROJECT_DIR = Path(__file__).resolve().parent.parent
OUTPUT = PROJECT_DIR / "deploy" / "product-images.tar"


def linux_permissions(info):
    """Readable by every user on the server: the backend does not run as root."""
    info.mode = 0o644
    info.uid = info.gid = 0
    info.uname = info.gname = "root"
    return info


def main():
    with open(PROJECT_DIR / "artifacts" / "products.csv", encoding="utf-8", newline="") as file:
        photos = [PROJECT_DIR / row["image_path"] for row in csv.DictReader(file)]

    missing = [photo for photo in photos if not photo.is_file()]
    if missing:
        sys.exit(f"{len(missing)} photos are missing, for example {missing[0]}. Nothing was packed.")

    OUTPUT.parent.mkdir(exist_ok=True)
    temporary = OUTPUT.with_suffix(".tmp")  # an interrupted run never leaves a half-written .tar

    # No compression: JPG files are already compressed
    with tarfile.open(temporary, "w") as tar:
        folder = tarfile.TarInfo("images")
        folder.type = tarfile.DIRTYPE
        folder.mode = 0o755
        tar.addfile(folder)
        for photo in photos:
            tar.add(photo, arcname=f"images/{photo.name}", filter=linux_permissions)

    os.replace(temporary, OUTPUT)

    with open(OUTPUT, "rb") as file:
        checksum = hashlib.file_digest(file, "sha256").hexdigest()

    print(f"Packed {len(photos)} photos into {OUTPUT} ({OUTPUT.stat().st_size / 1e6:.0f} MB)")
    print(f"SHA-256: {checksum}")


if __name__ == "__main__":
    main()
