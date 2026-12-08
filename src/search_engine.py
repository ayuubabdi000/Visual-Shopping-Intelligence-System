
from pathlib import Path

from src.feature_extraction import FeatureExtractor
from src.preprocessing import preprocess_image
from src.indexing import load_index
from src.similarity_search import search_by_embedding


class VisualSearchEngine:

    def __init__(self, artifacts_dir):
        """
        Initialize the model and catalog index once.
        """

        print("Initializing Visual Search Engine...")

        # Load ResNet50 feature extractor once
        self.extractor = FeatureExtractor()

        # Load catalog index once
        self.embeddings, self.product_ids, self.products = (
            load_index(artifacts_dir)
        )

        print("Visual Search Engine ready!")
        print("Catalog products:", len(self.product_ids))

    def search(self, image, top_k=10):
        """
        Search for visually similar products using an image.
        """

        if not isinstance(top_k, int) or isinstance(top_k, bool):
            raise TypeError("top_k must be an integer.")

        if top_k <= 0:
            raise ValueError("top_k must be greater than zero.")

        # Preprocess query image
        processed_image = preprocess_image(
            image,
            self.extractor.preprocess
        )

        # Add batch dimension
        processed_image = processed_image.unsqueeze(0)

        # Extract query embedding
        query_features = self.extractor.extract_features(
            processed_image
        )

        query_embedding = query_features.cpu().numpy()[0]

        # Search catalog
        results = search_by_embedding(
            query_embedding=query_embedding,
            embeddings=self.embeddings,
            product_ids=self.product_ids,
            products=self.products,
            top_k=top_k
        )

        return results
