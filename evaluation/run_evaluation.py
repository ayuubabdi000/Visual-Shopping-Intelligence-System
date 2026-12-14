"""Search-quality and performance evaluation (reproducible, read-only).

Run from the project root, after prepare_queries.py:
    .venv\\Scripts\\python evaluation\\run_evaluation.py

What it does
------------
1. Quality, primary run (held-out): the 70 queries in evaluation/query_set.csv
   (products NOT in the catalog) are searched with the real engine
   (VisualSearchEngine.search, Top-10).
2. Quality, secondary run (catalog leave-one-out): 70 catalog products,
   sampled with the same seed, are searched using their stored embeddings,
   with the query product itself removed from the ranking. This covers
   Sporting Goods, which has no held-out products.
3. Relevance is a METADATA PROXY at four levels of strictness:
       master         same masterCategory
       sub            same subCategory
       article        same articleType
       article_colour same articleType AND same baseColour
   Similarity scores are never used as relevance labels.
4. Metrics per query and level: Precision@5/10, Recall@5/10 (denominator =
   relevant products in the 4,772 catalog, excluding the query itself), the
   highest Recall@10 any ranking could reach, reciprocal rank (MRR@10), and
   the expected precision of a random ranking (baseline).
5. Performance: model/index initialisation, per-stage latency
   (preprocessing, feature extraction, similarity ranking), end-to-end
   engine latency, API latency through FastAPI's TestClient, throughput,
   and process memory. Each stage is repeated (default 3 repeats over all 70
   queries, after warm-up queries that are not counted).
6. Writes manual_relevance.csv with the Top-10 results of every held-out
   query and an EMPTY human label column (pending manual review).

Nothing under artifacts/ or dataset/ is written.
"""

import argparse
import hashlib
import json
import statistics
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from evaluation.common import (  # noqa: E402
    EVALUATION_DIR, PROJECT_DIR, QUERY_SET_CSV, RESULTS_DIR, SEED,
    environment_info, process_memory_mb,
)


ARTIFACTS_DIR = PROJECT_DIR / "artifacts"
TOP_K = 10

LEVELS = {
    "master": ["masterCategory"],
    "sub": ["subCategory"],
    "article": ["articleType"],
    "article_colour": ["articleType", "baseColour"],
}

# Secondary (catalog leave-one-out) sample: same idea as the held-out quotas,
# plus Sporting Goods. Home has one product, so nothing else could be relevant.
LOO_QUOTAS = {
    "Apparel": 22, "Accessories": 22, "Personal Care": 12,
    "Footwear": 7, "Free Items": 4, "Sporting Goods": 3,
}
MAX_PER_ARTICLE_TYPE = 3
NEAR_DUPLICATE_THRESHOLD = 0.99


# --- Metrics --------------------------------------------------------------

def relevance_mask(query_row, catalog, columns):
    mask = np.ones(len(catalog), dtype=bool)
    for column in columns:
        mask &= catalog[column].to_numpy() == query_row[column]
    return mask


def score_ranking(ranked_indices, relevant_mask, exclude_index=None):
    """Metrics for one ranked list against a boolean relevance mask over the catalog."""
    relevant_mask = relevant_mask.copy()
    if exclude_index is not None:
        relevant_mask[exclude_index] = False
    n_relevant = int(relevant_mask.sum())
    hits = relevant_mask[ranked_indices[:TOP_K]]

    first = np.flatnonzero(hits)
    in5, in10 = int(hits[:5].sum()), int(hits[:10].sum())
    catalog_size = len(relevant_mask) - (1 if exclude_index is not None else 0)
    return {
        "n_relevant_in_catalog": n_relevant,
        "relevant_in_top5": in5,
        "relevant_in_top10": in10,
        "precision@5": in5 / 5,
        "precision@10": in10 / 10,
        "recall@5": in5 / n_relevant if n_relevant else np.nan,
        "recall@10": in10 / n_relevant if n_relevant else np.nan,
        "max_recall@10": min(10, n_relevant) / n_relevant if n_relevant else np.nan,
        "reciprocal_rank@10": 1.0 / (first[0] + 1) if first.size else 0.0,
        "first_relevant_rank": int(first[0] + 1) if first.size else None,
        "random_precision_baseline": n_relevant / catalog_size,
    }


def describe(values):
    values = [float(v) for v in values]
    return {
        "n": len(values),
        "mean": statistics.fmean(values),
        "median": statistics.median(values),
        "min": min(values),
        "max": max(values),
        "std": statistics.stdev(values) if len(values) > 1 else 0.0,
    }


# --- Query sets -------------------------------------------------------------

def load_heldout_queries(catalog):
    if not QUERY_SET_CSV.is_file():
        sys.exit("evaluation/query_set.csv not found. Run evaluation/prepare_queries.py first.")
    queries = pd.read_csv(QUERY_SET_CSV)

    overlap = set(queries["product_id"]) & set(catalog["id"])
    if overlap:
        sys.exit(f"Held-out queries overlap the catalog: {sorted(overlap)}")

    problems = []
    for row in queries.itertuples(index=False):
        path = PROJECT_DIR / row.query_image
        if not path.is_file():
            problems.append(f"{row.query_id}: missing {row.query_image}")
        elif hashlib.sha256(path.read_bytes()).hexdigest() != row.image_sha256:
            problems.append(f"{row.query_id}: image hash differs from query_set.csv")
    if problems:
        sys.exit("Query images are not the recorded set:\n  " + "\n  ".join(problems)
                 + "\nRe-create them with evaluation/prepare_queries.py.")
    return queries


def sample_catalog_queries(catalog, seed=SEED):
    rng = np.random.default_rng(seed)
    chosen = []
    for category, quota in LOO_QUOTAS.items():
        pool = catalog[catalog["masterCategory"] == category]
        per_type = {}
        for index in rng.permutation(pool.index.to_numpy()):
            article = catalog.at[index, "articleType"]
            # require at least one OTHER catalog product of the same articleType
            if (catalog["articleType"] == article).sum() < 2:
                continue
            if per_type.get(article, 0) >= MAX_PER_ARTICLE_TYPE:
                continue
            chosen.append(index)
            per_type[article] = per_type.get(article, 0) + 1
            if sum(per_type.values()) == quota:
                break
    return chosen


# --- Evaluation runs ------------------------------------------------------

def evaluate_heldout(engine, catalog, queries):
    rows, retrievals = [], []
    index_of = {int(pid): i for i, pid in enumerate(catalog["id"])}

    for query in queries.itertuples(index=False):
        query_dict = query._asdict()
        results = engine.search(PROJECT_DIR / query.query_image, top_k=TOP_K)
        ranked = np.array([index_of[r["product_id"]] for r in results])
        scores = [r["similarity_score"] for r in results]

        for rank, (result, catalog_index) in enumerate(zip(results, ranked), start=1):
            item = catalog.iloc[catalog_index]
            retrievals.append({
                "query_id": query.query_id,
                "query_product_id": query.product_id,
                "query_image": query.query_image,
                "query_name": query.productDisplayName,
                "rank": rank,
                "retrieved_product_id": result["product_id"],
                "retrieved_product_name": result["name"],
                "retrieved_image": result["image_path"],
                "similarity_score": round(result["similarity_score"], 6),
                "retrieved_masterCategory": item["masterCategory"],
                "retrieved_articleType": item["articleType"],
                "retrieved_baseColour": item["baseColour"],
            })

        for level, columns in LEVELS.items():
            metrics = score_ranking(ranked, relevance_mask(query_dict, catalog, columns))
            rows.append({
                "query_set": "heldout",
                "query_id": query.query_id,
                "product_id": query.product_id,
                "masterCategory": query.masterCategory,
                "articleType": query.articleType,
                "baseColour": query.baseColour,
                "level": level,
                **metrics,
                "top1_similarity": scores[0],
                "mean_similarity@10": float(np.mean(scores)),
            })
    return rows, retrievals


def evaluate_leave_one_out(embeddings, catalog, sample_indices):
    rows = []
    for number, index in enumerate(sample_indices, start=1):
        similarities = embeddings @ embeddings[index]
        similarities[index] = -np.inf  # remove the query product itself
        ranked = np.argsort(-similarities, kind="stable")[:TOP_K]
        scores = similarities[ranked]
        query_row = catalog.iloc[index].to_dict()

        for level, columns in LEVELS.items():
            metrics = score_ranking(ranked, relevance_mask(query_row, catalog, columns), exclude_index=index)
            rows.append({
                "query_set": "catalog_loo",
                "query_id": f"C{number:03d}",
                "product_id": int(query_row["id"]),
                "masterCategory": query_row["masterCategory"],
                "articleType": query_row["articleType"],
                "baseColour": query_row["baseColour"],
                "level": level,
                **metrics,
                "top1_similarity": float(scores[0]),
                "mean_similarity@10": float(np.mean(scores)),
            })
    return rows


def near_duplicate_analysis(embeddings, catalog, threshold=NEAR_DUPLICATE_THRESHOLD):
    """Pairs of DIFFERENT catalog products whose stored embeddings are almost identical."""
    pairs = []
    for start in range(0, len(embeddings), 512):
        block = embeddings[start:start + 512] @ embeddings.T
        for i, j in zip(*np.nonzero(block >= threshold)):
            a, b = start + i, j
            if a < b:
                pairs.append((a, b, float(block[i, j])))
    same_type = sum(catalog.iat[a, catalog.columns.get_loc("articleType")]
                    == catalog.iat[b, catalog.columns.get_loc("articleType")] for a, b, _ in pairs)
    products = {a for a, _, _ in pairs} | {b for _, b, _ in pairs}
    return {
        "threshold": threshold,
        "pairs": len(pairs),
        "pairs_same_articleType": int(same_type),
        "products_involved": len(products),
        "examples": [
            {"product_a": int(catalog.iat[a, 0]), "product_b": int(catalog.iat[b, 0]), "cosine": round(s, 6)}
            for a, b, s in sorted(pairs, key=lambda p: -p[2])[:10]
        ],
    }


# --- Performance ----------------------------------------------------------

def timed(function, *args, **kwargs):
    start = time.perf_counter()
    value = function(*args, **kwargs)
    return value, (time.perf_counter() - start) * 1000


def measure_performance(queries, catalog, repeats, warmup, skip_api):
    from src.feature_extraction import FeatureExtractor
    from src.indexing import load_index
    from src.preprocessing import preprocess_image
    from src.search_engine import VisualSearchEngine
    from src.similarity_search import search_by_embedding

    measurements = {}
    memory = {}
    memory["before_model_mb"], _ = process_memory_mb()

    # Initialisation (weights are read from the local torch cache; no download)
    init_model, init_index, init_engine = [], [], []
    for _ in range(3):
        _, ms = timed(FeatureExtractor); init_model.append(ms)
        _, ms = timed(load_index, ARTIFACTS_DIR); init_index.append(ms)
        engine, ms = timed(VisualSearchEngine, ARTIFACTS_DIR); init_engine.append(ms)
    measurements["model_initialisation (ResNet50 load)"] = ("ms", init_model, "3 loads in one process")
    measurements["index_loading (load_index + validation)"] = ("ms", init_index, "3 loads")
    measurements["engine_initialisation (model + index)"] = ("ms", init_engine, "3 loads")
    memory["after_engine_mb"], _ = process_memory_mb()

    extractor = engine.extractor
    paths = [PROJECT_DIR / p for p in queries["query_image"]]

    for path in paths[:warmup]:  # warm-up, not counted
        engine.search(path, top_k=TOP_K)

    pre, extract, rank, end_to_end = [], [], [], []
    for _ in range(repeats):
        for path in paths:
            tensor, ms = timed(preprocess_image, path, extractor.preprocess); pre.append(ms)
            features, ms = timed(extractor.extract_features, tensor.unsqueeze(0)); extract.append(ms)
            query = features.cpu().numpy()[0]
            _, ms = timed(search_by_embedding, query, engine.embeddings, engine.product_ids,
                          engine.products, TOP_K); rank.append(ms)
    for _ in range(repeats):
        for path in paths:
            _, ms = timed(engine.search, path, top_k=TOP_K); end_to_end.append(ms)

    measurements["preprocessing (load + resize + normalise)"] = ("ms", pre, f"{repeats} x {len(paths)} queries")
    measurements["feature_extraction (ResNet50 forward, batch 1)"] = ("ms", extract, f"{repeats} x {len(paths)} queries")
    measurements["similarity_ranking (4,772 x 2048 cosine + sort)"] = ("ms", rank, f"{repeats} x {len(paths)} queries")
    measurements["search_latency_engine (end to end from file)"] = ("ms", end_to_end, f"{repeats} x {len(paths)} queries")

    # Batched extraction throughput on catalog images (read only)
    batch_paths = [PROJECT_DIR / p for p in catalog["image_path"].iloc[:64]]
    batch_rates = []
    for _ in range(3):
        _, ms = timed(extractor.extract_image_features, batch_paths, 32)
        batch_rates.append(len(batch_paths) / (ms / 1000))
    measurements["batch_extraction_throughput (batch 32)"] = ("images/s", batch_rates, "64 catalog images x 3")

    if not skip_api:
        from fastapi.testclient import TestClient
        from backend.main import app

        api_ms = []
        with TestClient(app) as client:
            def post(path):
                with open(path, "rb") as handle:
                    response = client.post("/api/search", files={"file": (path.name, handle, "image/jpeg")},
                                           data={"top_k": str(TOP_K)})
                response.raise_for_status()
            for path in paths[:warmup]:
                post(path)
            for _ in range(repeats):
                for path in paths:
                    _, ms = timed(post, path); api_ms.append(ms)
        measurements["search_latency_api (TestClient POST /api/search)"] = (
            "ms", api_ms, f"{repeats} x {len(paths)} queries; in-process, no network")

    memory["after_all_mb"], memory["peak_mb"] = process_memory_mb()

    throughput = {
        "sequential_queries_per_second_engine": 1000 / statistics.fmean(end_to_end),
    }
    if not skip_api:
        throughput["sequential_queries_per_second_api"] = 1000 / statistics.fmean(api_ms)
    return engine, measurements, memory, throughput


# --- Main -----------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(description="Run the search-quality and performance evaluation.")
    parser.add_argument("--repeats", type=int, default=3, help="Timed passes over all queries.")
    parser.add_argument("--warmup", type=int, default=3, help="Untimed warm-up queries.")
    parser.add_argument("--skip-api", action="store_true", help="Skip API latency (TestClient).")
    args = parser.parse_args()

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    started = datetime.now(timezone.utc)

    catalog = pd.read_csv(ARTIFACTS_DIR / "products.csv")
    queries = load_heldout_queries(catalog)
    env = environment_info()

    print("Device:", env["device_used"], "|", env["cpu"])
    engine, measurements, memory, throughput = measure_performance(
        queries, catalog, args.repeats, args.warmup, args.skip_api)

    # --- Quality --------------------------------------------------------
    heldout_rows, retrievals = evaluate_heldout(engine, catalog, queries)
    loo_indices = sample_catalog_queries(catalog)
    loo_rows = evaluate_leave_one_out(engine.embeddings, catalog, loo_indices)
    results = pd.DataFrame(heldout_rows + loo_rows)
    results.to_csv(EVALUATION_DIR / "evaluation_results.csv", index=False)

    metric_columns = ["precision@5", "precision@10", "recall@5", "recall@10",
                      "max_recall@10", "reciprocal_rank@10", "random_precision_baseline"]
    summary = (results.groupby(["query_set", "level"], sort=False)
               .agg(n_queries=("query_id", "count"),
                    median_relevant_in_catalog=("n_relevant_in_catalog", "median"),
                    **{c: (c, "mean") for c in metric_columns})
               .reset_index()
               .rename(columns={"reciprocal_rank@10": "MRR@10"}))
    summary.to_csv(RESULTS_DIR / "metrics_summary.csv", index=False)

    breakdown = (results[results["level"] == "article"]
                 .groupby(["query_set", "masterCategory"])
                 .agg(n_queries=("query_id", "count"),
                      **{c: (c, "mean") for c in ["precision@5", "precision@10", "recall@10", "reciprocal_rank@10"]},
                      mean_top1_similarity=("top1_similarity", "mean"))
                 .reset_index())
    breakdown.to_csv(RESULTS_DIR / "category_breakdown_articleType.csv", index=False)

    per_query = results[results["level"] == "master"]
    similarity = {
        query_set: {
            "top1": describe(group["top1_similarity"]),
            "mean_of_top10": describe(group["mean_similarity@10"]),
        }
        for query_set, group in per_query.groupby("query_set")
    }

    retrievals = pd.DataFrame(retrievals)
    retrievals.to_csv(RESULTS_DIR / "heldout_retrievals.csv", index=False)
    write_manual_sheet(retrievals)

    near_duplicates = near_duplicate_analysis(engine.embeddings, catalog)
    heldout_top1 = per_query[per_query["query_set"] == "heldout"]["top1_similarity"]
    near_duplicates["heldout_queries_with_top1_cosine_at_or_above_threshold"] = int(
        (heldout_top1 >= NEAR_DUPLICATE_THRESHOLD).sum())

    # --- Performance output --------------------------------------------
    performance = []
    for name, (unit, values, note) in measurements.items():
        performance.append({"measurement": name, "unit": unit, **describe(values), "notes": note})
    for name, value in throughput.items():
        performance.append({"measurement": name, "unit": "queries/s", "n": 1, "mean": value,
                            "median": value, "min": value, "max": value, "std": 0.0,
                            "notes": "1000 / mean end-to-end latency; single process, sequential"})
    for name, value in memory.items():
        if value is not None:
            performance.append({"measurement": f"process_memory_{name}", "unit": "MB", "n": 1,
                                "mean": value, "median": value, "min": value, "max": value, "std": 0.0,
                                "notes": "Windows working set (GetProcessMemoryInfo)"})
    performance = pd.DataFrame(performance)
    for column in ["mean", "median", "min", "max", "std"]:
        performance[column] = performance[column].round(3)
    performance.to_csv(EVALUATION_DIR / "performance_results.csv", index=False)

    record = {
        "started_utc": started.isoformat(),
        "finished_utc": datetime.now(timezone.utc).isoformat(),
        "seed": SEED,
        "top_k": TOP_K,
        "repeats": args.repeats,
        "warmup_queries": args.warmup,
        "environment": env,
        "heldout_queries": len(queries),
        "heldout_categories": queries["masterCategory"].value_counts().to_dict(),
        "catalog_loo_queries": len(loo_indices),
        "catalog_loo_categories": catalog.iloc[loo_indices]["masterCategory"].value_counts().to_dict(),
        "similarity_scores": similarity,
        "near_duplicates": near_duplicates,
        "memory_mb": memory,
    }
    (RESULTS_DIR / "environment.json").write_text(json.dumps(env, indent=2), encoding="utf-8")
    (RESULTS_DIR / "evaluation_summary.json").write_text(json.dumps(record, indent=2, default=str), encoding="utf-8")

    pd.set_option("display.width", 200)
    print("\n== Quality (metadata proxy) ==")
    print(summary.round(4).to_string(index=False))
    print("\n== Category breakdown (articleType level) ==")
    print(breakdown.round(4).to_string(index=False))
    print("\n== Similarity ==")
    print(json.dumps(similarity, indent=1))
    print("\n== Near duplicates ==")
    print(json.dumps(near_duplicates, indent=1))
    print("\n== Performance ==")
    print(performance.to_string(index=False))


def write_manual_sheet(retrievals):
    """Top-10 of every held-out query with an EMPTY human label column.

    If the sheet already contains labels it is never overwritten; a fresh
    sheet is written next to it instead.
    """
    sheet = retrievals[[
        "query_id", "query_product_id", "query_image", "query_name", "rank",
        "retrieved_product_id", "retrieved_product_name", "retrieved_image", "similarity_score",
    ]].copy()
    sheet["human_relevance_label"] = ""      # 2 = highly, 1 = partially, 0 = not relevant
    sheet["reviewer"] = ""
    sheet["notes"] = ""
    sheet["review_status"] = "PENDING_MANUAL_REVIEW"

    target = EVALUATION_DIR / "manual_relevance.csv"
    if target.exists():
        existing = pd.read_csv(target, dtype=str, keep_default_na=False)
        if existing.get("human_relevance_label", pd.Series(dtype=str)).str.strip().ne("").any():
            target = EVALUATION_DIR / "manual_relevance.new.csv"
            print(f"manual_relevance.csv already has labels; wrote fresh sheet to {target.name}")
    sheet.to_csv(target, index=False)


if __name__ == "__main__":
    main()
