
# data.md

# Dataset: Fashion Product Images (Small)

## 1. Dataset Source

- **Name:** Fashion Product Images (Small)
- **Creator:** Param Aggarwal
- **Platform:** Kaggle
- **URL:** https://www.kaggle.com/datasets/paramaggarwal/fashion-product-images-small
- **Purpose:** Primary product catalog for visual fashion search.

## 2. Dataset Files

- `images/`: fashion product images.
- `styles.csv`: product metadata and image-to-product mapping.

## 3. Metadata Fields

| Field | Description |
|---|---|
| id | Unique product ID |
| gender | Target gender |
| masterCategory | Main category |
| subCategory | Product subcategory |
| articleType | Specific product type |
| baseColour | Product color |
| season | Product season |
| year | Product year |
| usage | Product usage |
| productDisplayName | Product name |

## 4. Image Mapping

Each image is matched using its product ID.

Example:
- CSV ID: `42431`
- Image: `images/42431.jpg`

Do not rename image files.

## 5. Dataset Preparation

1. Download and extract the dataset.
2. Load `styles.csv` using Pandas.
3. Match product IDs with image filenames.
4. Remove records with missing images or IDs.
5. Detect corrupt and duplicate images.
6. Convert valid images to RGB.
7. Create a clean product catalog.

## 6. Project Dataset Structure

```text
data/
└── fashion_dataset/
    ├── images/
    └── styles.csv
```

## 7. Dataset Scope

- Use all available fashion categories.
- Initial experiment: 2,000–5,000 products.
- Expand the catalog after successful testing.
- Use separate query images for retrieval evaluation.

## 8. AI Processing

- Model: Pretrained ResNet50.
- Input: Product image.
- Output: 2,048-dimensional feature vector.
- Normalize feature vectors.
- Store embeddings with corresponding product IDs.
- Use cosine similarity to retrieve visually similar products.

## 9. Evaluation

- Prepare at least 30 independent test queries.
- Manually identify relevant products.
- Measure Precision@5.
- Measure Recall@10 when exhaustive relevance labels are available.
- Measure search latency.

## 10. Dataset Risks

- Missing image files.
- Corrupt images.
- Duplicate products.
- Low-resolution images.
- Uneven category distribution.

