"""Frontend-backend integration smoke test against RUNNING servers.

Start both servers first (from the project root):
    .venv\\Scripts\\python -m uvicorn backend.main:app --port 8000
    cd frontend && npm run build && npm run start          (port 3000)

Then:
    .venv\\Scripts\\python evaluation\\integration_smoke.py

What it checks (without a browser):
  - the built homepage is served and contains the expected static text;
  - the 6 sample photos used by the UI are served, and are not catalog products
    (the UI says so in src/lib/insights.ts);
  - the backend answers the browser's CORS preflight and health requests
    from the frontend origin;
  - a search with each sample photo returns the 10 results the UI renders,
    with every field ProductCard needs, a score the UI can show as a
    percentage, and a working product image URL;
  - the backend error messages the UI displays for bad uploads.

What it cannot check: JavaScript rendering, clicks, upload interaction,
loading and error states in the page. Those are in
evaluation/frontend_manual_checklist.md.
"""

import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

import httpx
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from evaluation.common import PROJECT_DIR, RESULTS_DIR  # noqa: E402


SAMPLES = [33822, 16957, 30039, 47957, 53759, 39716]   # frontend/src/lib/insights.ts
# Text of the initial (idle) state. "Find similar products" is NOT expected:
# that button only renders after a photo is chosen (ImageUploader phase "ready").
HOMEPAGE_TEXT = ["Shop the match", "Visual Shopping Intelligence System",
                 "Find it from a photo", "Choose a photo", "Tap a photo to see its matches."]
CARD_FIELDS = ["rank", "product_id", "name", "similarity_score", "image_url",
               "category", "article_type", "colour", "gender"]


class Checks:
    def __init__(self):
        self.items = []

    def record(self, name, passed, detail=""):
        self.items.append({"check": name, "result": "PASS" if passed else "FAIL", "detail": detail})
        print(f"[{'PASS' if passed else 'FAIL'}] {name}" + (f" -- {detail}" if detail else ""))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--frontend", default="http://localhost:3000")
    parser.add_argument("--backend", default="http://localhost:8000")
    args = parser.parse_args()
    origin = args.frontend.rstrip("/")
    api = args.backend.rstrip("/")
    checks = Checks()
    catalog_ids = set(pd.read_csv(PROJECT_DIR / "artifacts" / "products.csv")["id"])

    with httpx.Client(timeout=60) as http:
        # Frontend
        page = http.get(f"{origin}/")
        checks.record("frontend homepage returns 200 HTML",
                      page.status_code == 200 and "text/html" in page.headers.get("content-type", ""),
                      f"HTTP {page.status_code}")
        missing = [t for t in HOMEPAGE_TEXT if t not in page.text]
        checks.record("homepage contains expected static text", not missing, f"missing: {missing}" if missing else "")
        checks.record("homepage has a JPG/PNG file input", 'type="file"' in page.text and ".jpg" in page.text)

        for pid in SAMPLES:
            sample = http.get(f"{origin}/samples/{pid}.jpg")
            checks.record(f"sample {pid} served by frontend",
                          sample.status_code == 200 and sample.headers.get("content-type", "").startswith("image/"),
                          f"HTTP {sample.status_code}")
        in_catalog = [pid for pid in SAMPLES if pid in catalog_ids]
        checks.record("sample photos are not catalog products", not in_catalog, f"in catalog: {in_catalog}")

        # Backend, as the browser calls it
        health = http.get(f"{api}/api/health", headers={"Origin": origin})
        checks.record("health ok from frontend origin",
                      health.status_code == 200 and health.json().get("status") == "ok",
                      f"HTTP {health.status_code} {health.text[:80]}")
        checks.record("health response has CORS header for frontend",
                      health.headers.get("access-control-allow-origin") == origin)
        preflight = http.options(f"{api}/api/search", headers={
            "Origin": origin, "Access-Control-Request-Method": "POST"})
        checks.record("CORS preflight for POST /api/search",
                      preflight.status_code == 200
                      and preflight.headers.get("access-control-allow-origin") == origin,
                      f"HTTP {preflight.status_code}")

        for pid in SAMPLES:
            image = (PROJECT_DIR / "frontend" / "public" / "samples" / f"{pid}.jpg").read_bytes()
            response = http.post(f"{api}/api/search", headers={"Origin": origin},
                                 files={"file": (f"{pid}.jpg", image, "image/jpeg")}, data={"top_k": "10"})
            body = response.json() if response.status_code == 200 else {}
            results = body.get("results", [])
            fields_ok = all(all(field in r and r[field] not in ("", None) for field in CARD_FIELDS) for r in results)
            scores_ok = all(0.0 <= r["similarity_score"] <= 1.0 for r in results)
            images_ok = all(http.get(f"{api}{r['image_url']}").status_code == 200 for r in results)
            percents = [round(min(1, max(0, r["similarity_score"])) * 100) for r in results]  # matchPercent()
            checks.record(
                f"search with sample {pid}: 10 complete results, valid scores, images served",
                response.status_code == 200 and len(results) == 10 and fields_ok and scores_ok and images_ok,
                f"HTTP {response.status_code}; top: {results[0]['name'] if results else '-'}; "
                f"match % shown: {percents[:3]}...")

        bad_cases = [
            ("empty file", ("empty.jpg", b"", "image/jpeg"), 400),
            ("unsupported type", ("notes.txt", b"hello", "text/plain"), 400),
            ("corrupt image", ("broken.jpg", b"not really a jpeg" * 20, "image/jpeg"), 400),
        ]
        for name, file_tuple, expected in bad_cases:
            response = http.post(f"{api}/api/search", headers={"Origin": origin}, files={"file": file_tuple})
            detail = response.json().get("detail", "")
            checks.record(f"error for {name} returns {expected} with a message",
                          response.status_code == expected and bool(detail),
                          f"HTTP {response.status_code}: {detail}")

    record = {
        "run_at_utc": datetime.now(timezone.utc).isoformat(),
        "frontend": origin,
        "backend": api,
        "passed": sum(c["result"] == "PASS" for c in checks.items),
        "failed": sum(c["result"] == "FAIL" for c in checks.items),
        "checks": checks.items,
    }
    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    (RESULTS_DIR / "integration_smoke.json").write_text(json.dumps(record, indent=2), encoding="utf-8")
    print(f"\n{record['passed']} passed, {record['failed']} failed")
    return 1 if record["failed"] else 0


if __name__ == "__main__":
    sys.exit(main())
