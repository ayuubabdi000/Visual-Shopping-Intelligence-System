
# AI Visual Shopping Intelligence System
## Technical Implementation Plan

### 1. System Architecture

The system contains two pipelines:

**Offline Pipeline: Catalog Indexing**
1. Load fashion product images and metadata.
2. Validate and preprocess images.
3. Load pretrained ResNet50.
4. Remove the final classification layer.
5. Extract 2,048-dimensional feature vectors.
6. Normalize feature vectors.
7. Save embeddings and product ID mappings.

**Online Pipeline: Customer Search**
1. Receive customer image upload.
2. Validate and preprocess the image.
3. Extract features using the same ResNet50 model.
4. Normalize the query embedding.
5. Calculate cosine similarity against catalog embeddings.
6. Rank products by similarity.
7. Return the top 10 results.

### 2. Architecture Diagram

```mermaid
flowchart TD
    A["Fashion Product Catalog"] --> B["Image Validation & Preprocessing"]
    B --> C["Pretrained ResNet50"]
    C --> D["2048-D Feature Extraction"]
    D --> E["L2 Normalization"]
    E --> F["Save Embeddings & Product IDs"]

    G["Customer Image Upload"] --> H["Image Validation & Preprocessing"]
    H --> I["Same ResNet50 Model"]
    I --> J["2048-D Query Embedding"]
    J --> K["L2 Normalization"]
    K --> L["Cosine Similarity"]
    F --> L
    L --> M["Top-10 Ranking"]
    M --> N["Streamlit Results"]
```

### 3. Technology Stack

| Component | Technology |
|---|---|
| Programming | Python |
| Data handling | Pandas, NumPy |
| Image processing | Pillow |
| Deep learning | PyTorch |
| Model | ResNet50 |
| Preprocessing | torchvision |
| Similarity search | Cosine Similarity |
| Storage | CSV, NumPy |
| Interface | NextJs |
| Development | Google Colab / Jupyter |
| Collaboration | Git and GitHub |

### 4. AI Model Approach

- Use ImageNet-pretrained ResNet50.
- Remove the final classification layer.
- Set the model to evaluation mode.
- Disable gradient calculations.
- Extract 2,048-dimensional feature vectors.
- Apply identical preprocessing to catalog and query images.
- Normalize all embeddings before comparison.

No model training or fine-tuning is required.

### 5. Similarity Search

Use cosine similarity to compare the query embedding against catalog embeddings.

For normalized vectors:

Similarity = Query Embedding · Catalog Embedding

Sort similarity scores in descending order and retrieve the top 10 products.

Similarity scores represent visual similarity, not probabilities.

### 6. Data Storage

| File | Purpose |
|---|---|
| products.csv | Product IDs, names and image paths |
| embeddings.npy | Saved catalog feature vectors |
| product_ids.npy | Product ID mapping |
| images/ | Fashion product images |

### 7. Model Loading and Indexing

- Load ResNet50 once and reuse it for both pipelines.
- Generate catalog embeddings during offline indexing.
- Save embeddings to avoid extracting catalog features on every search.
- Extract only the uploaded image embedding during online search.
- Re-index the catalog when new products are added.

### 8. Testing Strategy

- Test valid and invalid image uploads.
- Verify embedding dimensions are 2,048.
- Verify embedding normalization.
- Test cosine similarity ranking.
- Confirm the top 10 results are correctly ordered.
- Evaluate using at least 30 independent query images.
- Measure Precision@5, Recall@10 where applicable, and search latency.

### 9. Technical Risks

| Risk | Mitigation |
|---|---|
| Corrupt images | Validate images before processing |
| Missing product IDs | Validate metadata mapping |
| Slow inference | Use available GPU acceleration |
| Poor visual retrieval | Evaluate independent queries |
| Large catalog | Save embeddings instead of recomputing |

### 10. MVP Boundary

The implementation follows the agreed pretrained ResNet50 retrieval approach.

All fashion categories are proposed for the initial catalog, subject to mentor approval.
