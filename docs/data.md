# Dataset Documentation

# Dataset: Fashion Product Images (Small)

## 1. Dataset Source

- **Name:** Fashion Product Images (Small)
- **Creator:** Param Aggarwal
- **Platform:** Kaggle
- **URL:** https://www.kaggle.com/datasets/paramaggarwal/fashion-product-images-small
- **Purpose:** Primary product catalog for the AI Visual Shopping Intelligence System.

### License and Access

- Review the dataset's Kaggle license and terms of use before downloading or using it.
- Confirm whether the dataset permits academic, research, and project use.
- Record any attribution or redistribution requirements.
- Do not assume the dataset is unrestricted without checking its license.

## 2. Dataset Files

- `images/`: Fashion product images.
- `styles.csv`: Product metadata and image-to-product mapping.

## 3. Metadata Fields

| Field | Description |
|---|---|
| id | Unique product ID |
| gender | Target gender |
| masterCategory | Main product category |
| subCategory | Product subcategory |
| articleType | Specific product type |
| baseColour | Product color |
| season | Product season |
| year | Product year |
| usage | Product usage |
| productDisplayName | Product name |

## 4. Image Mapping

Each product image is matched to its metadata using its product ID.

Example:
- CSV ID: `42431`
- Image path: `images/42431.jpg`

The original image filenames should not be renamed because the product ID is used to connect images with metadata.

## 5. Dataset Preparation

The dataset preparation process will include:

1. Download and extract the dataset after checking its license.
2. Load `styles.csv` using Pandas.
3. Match product IDs with image filenames.
4. Remove records with missing or invalid product IDs.
5. Identify records whose corresponding image files are missing.
6. Detect corrupted or unreadable images.
7. Identify duplicate records and duplicate images.
8. Convert valid images to RGB.
9. Create a clean product catalog containing valid image paths and metadata.
10. Preserve the mapping between product IDs, metadata, and image files.

## 6. Project Dataset Structure

```text
data/
└── fashion_dataset/
    ├── images/
    └── styles.csv
```

## 7. Dataset Scope

The project will use two stages of dataset development:

### Proof of Concept (PoC)

- Start with approximately 100 valid product images.
- Use one fashion category initially, such as footwear.
- Verify that image preprocessing, feature extraction, and visual similarity search work correctly.

### Expanded MVP

- Target approximately 2,000–5,000 valid product images.
- Initially focus on the selected category.
- Expand to additional fashion categories if the initial system performs successfully and the team approves the expansion.

The final number of images will depend on dataset validation and available computational resources.

### Query Images for Evaluation

- Prepare at least 30 independent query images.
- Query images must be separate from the indexed product catalog.
- Do not use the same images for both catalog indexing and independent evaluation.
- Manually identify relevant catalog products for each query.

## 8. AI Processing

The system will use pretrained ResNet50 for visual feature extraction.

Processing steps:

1. Load a product image.
2. Convert it to RGB.
3. Apply the same preprocessing transformations used for query images.
4. Pass the image through pretrained ResNet50.
5. Remove the final classification layer.
6. Extract a 2,048-dimensional feature vector.
7. Apply L2 normalization.
8. Store the embedding with its corresponding product ID.

### Embedding Storage

The generated embeddings will be stored together with their product ID mapping.

Proposed files:

- `embeddings.npy`: Stored product feature vectors.
- `product_ids.npy`: Corresponding product IDs.

Cosine similarity will compare the query embedding with catalog embeddings and rank the most visually similar products.

Similarity scores represent vector similarity, not probabilities.

## 9. Evaluation

The system will be evaluated using independent query images.

Evaluation steps:

1. Prepare at least 30 independent query images.
2. Search the indexed product catalog using each query.
3. Retrieve the Top-10 most similar products.
4. Manually identify relevant products based on visual characteristics such as product type, shape, color, pattern, and design.
5. Calculate evaluation metrics.

### Evaluation Metrics

- **Precision@5:** Measures the proportion of the Top-5 retrieved products that are relevant.
- **Recall@10:** Measures the proportion of all relevant catalog products retrieved in the Top-10. This requires exhaustive relevance labels for each query.
- **Search Latency:** Measures the time required to process a query and retrieve results.

## 10. Dataset Risks and Mitigation

| Risk | Mitigation |
|---|---|
| Missing image files | Remove records without corresponding images |
| Corrupted images | Validate images before processing |
| Duplicate products or images | Detect duplicates and avoid unnecessary repeated entries |
| Low-resolution images | Identify and document unsuitable images |
| Uneven category distribution | Analyze category counts before selecting the dataset |
| Incorrect image-to-product mapping | Validate product IDs and filenames |
| License restrictions | Check dataset terms before project use |

## 11. Dataset Validation Criteria

The dataset will be considered ready for indexing when:

- The dataset license and usage requirements have been reviewed.
- Product IDs are valid and correctly mapped.
- Image files can be opened successfully.
- Invalid and corrupted images have been identified or removed.
- Duplicate records have been checked.
- Required metadata is available.
- The selected category and dataset size have been documented.

