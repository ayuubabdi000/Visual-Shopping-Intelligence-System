"""Score the human relevance labels in evaluation/manual_relevance.csv.

Labels (filled in by reviewers looking at the images, not the metadata):
    2 = highly relevant, 1 = partially relevant, 0 = not relevant

Reported only for queries whose 10 results are ALL labelled:
    Precision@5 / @10 (lenient: label >= 1, strict: label == 2),
    MRR@10 (lenient), nDCG@10 (graded, ideal = sorted labels of the same list).

Recall@K is NOT computed from manual labels: it would need every relevant
product in the 4,772 catalog to be labelled, not only the retrieved ones.

Until labels exist the script reports PENDING and writes nothing.
"""

import sys
from pathlib import Path

import numpy as np
import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from evaluation.common import EVALUATION_DIR, RESULTS_DIR  # noqa: E402


def dcg(gains):
    return float(sum(g / np.log2(i + 2) for i, g in enumerate(gains)))


def main():
    sheet = pd.read_csv(EVALUATION_DIR / "manual_relevance.csv", dtype={"human_relevance_label": str},
                        keep_default_na=False)
    labels = sheet["human_relevance_label"].str.strip()
    invalid = sheet[(labels != "") & ~labels.isin(["0", "1", "2"])]
    if not invalid.empty:
        sys.exit(f"Invalid labels (use 0, 1 or 2) in rows: {invalid.index[:20].tolist()}")

    sheet["label"] = pd.to_numeric(labels.replace("", np.nan))
    labelled = sheet["label"].notna().sum()
    total_queries = sheet["query_id"].nunique()
    print(f"Labelled rows: {labelled} / {len(sheet)}")

    complete = sheet.groupby("query_id").filter(lambda g: g["label"].notna().all() and len(g) == 10)
    if complete.empty:
        print(f"Status: PENDING MANUAL REVIEW (0 of {total_queries} queries fully labelled). No metrics computed.")
        return

    rows = []
    for query_id, group in complete.sort_values("rank").groupby("query_id"):
        gains = group["label"].to_numpy()
        lenient, strict = gains >= 1, gains == 2
        first = np.flatnonzero(lenient)
        ideal = dcg(sorted(gains, reverse=True))
        rows.append({
            "query_id": query_id,
            "precision@5_lenient": lenient[:5].mean(),
            "precision@10_lenient": lenient.mean(),
            "precision@5_strict": strict[:5].mean(),
            "precision@10_strict": strict.mean(),
            "reciprocal_rank@10_lenient": 1 / (first[0] + 1) if first.size else 0.0,
            "ndcg@10": dcg(gains) / ideal if ideal > 0 else 0.0,
        })
    per_query = pd.DataFrame(rows)
    per_query.to_csv(RESULTS_DIR / "manual_metrics_per_query.csv", index=False)
    summary = per_query.drop(columns="query_id").mean().rename("mean").to_frame()
    summary.loc["queries_fully_labelled"] = len(per_query)
    summary.to_csv(RESULTS_DIR / "manual_metrics_summary.csv")
    print(f"Fully labelled queries: {len(per_query)} / {total_queries}")
    print(summary.round(4).to_string())


if __name__ == "__main__":
    main()
