
import numpy as np


def search_by_embedding(
    query_embedding,
    embeddings,
    product_ids,
    products,
    top_k=10
):
    """
    Find the most visually similar products using cosine similarity.
    """

    query_embedding = np.asarray(query_embedding).reshape(-1)
    embeddings = np.asarray(embeddings)

    # Validate dimensions
    if query_embedding.shape[0] != embeddings.shape[1]:
        raise ValueError("Query embedding must have 2048 features.")

    if len(product_ids) != len(embeddings):
        raise ValueError("Product IDs and embeddings are not aligned.")

    if len(products) != len(embeddings):
        raise ValueError("Products and embeddings are not aligned.")

    # Limit the number of results
    top_k = min(top_k, len(embeddings))

    # Calculate cosine similarity
    # Both query and catalog embeddings must be L2 normalized
    query_norm = np.linalg.norm(query_embedding)

    if query_norm == 0:
        raise ValueError("Query embedding cannot be a zero vector.")

    query_embedding = query_embedding / query_norm

    similarities = embeddings @ query_embedding

    # Get indices of highest similarity scores
    top_indices = np.argsort(similarities)[::-1][:top_k]

    # Build ranked results
    results = []

    for index in top_indices:
        product = products.iloc[index]

        results.append({
            "product_id": int(product_ids[index]),
            "name": product["productDisplayName"],
            "image_path": product["image_path"],
            "similarity_score": float(similarities[index])
        })

    return results
