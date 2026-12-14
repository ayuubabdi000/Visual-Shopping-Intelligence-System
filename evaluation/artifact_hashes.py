"""Record or compare SHA-256 hashes of the protected project artifacts.

The testing and evaluation phase must not change the index or the dataset.
Run this before and after testing:

    .venv\\Scripts\\python evaluation\\artifact_hashes.py --save evaluation\\results\\hashes_before.json
    ...run tests and evaluation...
    .venv\\Scripts\\python evaluation\\artifact_hashes.py --save evaluation\\results\\hashes_after.json ^
        --compare evaluation\\results\\hashes_before.json

The dataset images are hashed one by one and combined into a single
aggregate digest (SHA-256 over the sorted "name:sha256" lines).
"""

import argparse
import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path


PROJECT_DIR = Path(__file__).resolve().parent.parent

PROTECTED_FILES = [
    "artifacts/embeddings.npy",
    "artifacts/product_ids.npy",
    "artifacts/products.csv",
    "dataset/styles.csv",
]
IMAGES_DIR = "dataset/images"


def sha256_file(path):
    digest = hashlib.sha256()
    with open(path, "rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def collect_hashes():
    hashes = {}
    for relative in PROTECTED_FILES:
        path = PROJECT_DIR / relative
        hashes[relative] = sha256_file(path) if path.is_file() else None

    image_dir = PROJECT_DIR / IMAGES_DIR
    images = sorted(p for p in image_dir.iterdir() if p.is_file())
    lines = "\n".join(f"{p.name}:{sha256_file(p)}" for p in images)
    hashes[f"{IMAGES_DIR}/ (aggregate)"] = hashlib.sha256(lines.encode()).hexdigest()
    hashes[f"{IMAGES_DIR}/ (file count)"] = len(images)
    return hashes


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--save", type=Path, help="Write the hashes to this JSON file.")
    parser.add_argument("--compare", type=Path, help="Compare against an earlier JSON file.")
    args = parser.parse_args()

    hashes = collect_hashes()
    record = {"recorded_at": datetime.now(timezone.utc).isoformat(), "hashes": hashes}

    for name, value in hashes.items():
        print(f"{value}  {name}")

    if args.save:
        args.save.parent.mkdir(parents=True, exist_ok=True)
        args.save.write_text(json.dumps(record, indent=2), encoding="utf-8")
        print(f"Saved: {args.save}")

    if args.compare:
        earlier = json.loads(args.compare.read_text(encoding="utf-8"))["hashes"]
        changed = [k for k in sorted(set(earlier) | set(hashes)) if earlier.get(k) != hashes.get(k)]
        if changed:
            print("CHANGED:", ", ".join(changed))
            return 1
        print(f"UNCHANGED: all {len(hashes)} entries match {args.compare}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
