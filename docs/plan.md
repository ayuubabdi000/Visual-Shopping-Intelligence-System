# AI Visual Shopping Intelligence System
## Technical Implementation Plan

### 1. System Architecture

The project will be developed in two phases: Proof of Concept (PoC) and Final Application.

**Phase 1: Proof of Concept – Streamlit**

The PoC will verify that the visual search approach works using 100 fashion product images.

The system will:
1. Load 100 fashion product images and metadata.
2. Validate and preprocess the images.
3. Load pretrained ResNet50.
4. Extract 2,048-dimensional image embeddings.
5. Normalize and save the embeddings with product IDs.
6. Accept a customer query image through Streamlit.
7. Extract the query image embedding.
8. Calculate cosine similarity against catalog embeddings.
9. Retrieve and display the top 10 results.

**Phase 2: Final Application – Next.js**

After the PoC is successfully tested:
1. Expand the product catalog to 2,000–5,000 images.
2. Reuse the validated AI feature extraction and similarity search components.
3. Develop the final user interface using Next.js.
4. Integrate the Next.js frontend with the Python AI search functionality through an API or agreed integration layer.
5. Display the retrieved products with images, names and similarity scores.
6. Conduct integration and retrieval evaluation testing.

### 2. Architecture Diagrams

**2.1 Offline Pipeline: Catalog Indexing**

```mermaid
flowchart TD
    A["Fashion Product Catalog"] --> B["Load Images and Metadata"]
    B --> C["Image Validation"]
    C --> D["Image Preprocessing"]
    D --> E["Pretrained ResNet50"]
    E --> F["2048-D Feature Extraction"]
    F --> G["L2 Normalization"]
    G --> H["Save Embeddings and Product IDs"]
```

**2.2 Online Pipeline: PoC Search**

```mermaid
flowchart TD
    A["Customer Image Upload"] --> B["Streamlit Interface"]
    B --> C["Image Validation and Preprocessing"]
    C --> D["ResNet50 Feature Extraction"]
    D --> E["2048-D Query Embedding"]
    E --> F["L2 Normalization"]
    F --> G["Cosine Similarity"]
    H["Saved Catalog Embeddings"] --> G
    G --> I["Top-10 Ranking"]
    I --> J["Display Search Results"]
```

**2.3 Final Application Architecture**

```mermaid
flowchart TD
    A["Customer"] --> B["Next.js Frontend"]
    B --> C["API / Integration Layer"]
    C --> D["Python AI Search Engine"]
    D --> E["ResNet50 Feature Extraction"]
    E --> F["Cosine Similarity Search"]
    G["Saved Catalog Embeddings"] --> F
    F --> H["Top-10 Product Results"]
    H --> C
    C --> B
```

The exact backend and API implementation will follow the agreed project architecture.

### 3. Technology Stack

| Component | Technology | Purpose |
|---|---|---|
| Programming | Python | AI development and data processing |
| Data handling | Pandas, NumPy | Metadata management and numerical operations |
| Image processing | Pillow | Loading and validating images |
| Deep learning | PyTorch | Running the pretrained model |
| Model | ResNet50 | Extracting visual image features |
| Preprocessing | Torchvision | Applying consistent image transformations |
| Similarity search | Cosine Similarity | Comparing image embeddings |
| Storage | CSV, NumPy | Storing product metadata and embeddings |
| PoC interface | Streamlit | Quickly testing image upload and visual search |
| Final interface | Next.js | Building the final customer-facing application |
| Development | Google Colab / Jupyter | Experiments and model testing |
| Collaboration | Git and GitHub | Version control and team collaboration |

**Technology decisions:**

- Python and PyTorch are used because the project relies on a pretrained deep learning model.
- Torchvision provides the ResNet50 architecture, pretrained weights and required image transformations.
- NumPy supports efficient embedding storage and similarity calculations.
- Pandas manages product metadata.
- Streamlit is used for the PoC because it allows rapid testing of the AI functionality.
- Next.js is used for the final application to provide a dedicated web frontend.
- Git and GitHub support shared development and version control.

### 4. AI Model Specification

**Model:** ResNet50

**Configuration:**

| Setting | Configuration |
|---|---|
| Framework | PyTorch |
| Model library | Torchvision |
| Pretrained weights | ResNet50_Weights.DEFAULT |
| Pretraining dataset | ImageNet |
| Architecture | ResNet50 |
| Final classification layer | Replaced with nn.Identity() |
| Feature dimension | 2,048 |
| Model mode | model.eval() |
| Gradient calculation | torch.no_grad() |
| Embedding normalization | L2 normalization |
| Output | 2,048-dimensional feature vector |

**Feature extraction process:**

1. Load ResNet50 with ImageNet pretrained weights.
2. Replace the final fully connected classification layer with an identity layer.
3. Set the model to evaluation mode.
4. Disable gradient calculations during inference.
5. Pass the preprocessed image through the model.
6. Obtain the 2,048-dimensional feature vector.
7. Apply L2 normalization to the feature vector.

**Image preprocessing:**

- Convert images to RGB.
- Apply the transformations associated with the selected pretrained ResNet50 weights.
- Resize and crop images according to the selected weights' preprocessing configuration.
- Convert images into PyTorch tensors.
- Apply the required ImageNet normalization.

The exact same model weights and preprocessing transformations must be used for catalog images and customer query images.

**Training approach:**

The project uses transfer learning through pretrained feature extraction. The model will not be trained or fine-tuned during the MVP.

### 5. Similarity Search

The system uses cosine similarity to measure the similarity between a query embedding and catalog embeddings.

For L2-normalized vectors:

\[
\text{Similarity}(q,x)=q\cdot x
\]

Where:

- \(q\) represents the normalized query embedding.
- \(x\) represents a normalized catalog product embedding.
- The dot product produces the cosine similarity score.

**Retrieval process:**

1. Extract the query image embedding.
2. Normalize the query embedding.
3. Compare it with all saved catalog embeddings.
4. Calculate cosine similarity scores.
5. Sort the products in descending order of similarity.
6. Retrieve the top 10 products.

Similarity scores represent visual similarity, not probabilities or guarantees that two products are identical.

### 6. Data Storage

| File | Purpose |
|---|---|
| products.csv | Product IDs, product names and image paths |
| embeddings.npy | Saved catalog feature vectors |
| product_ids.npy | Product ID mapping for embeddings |
| images/ | Fashion product images |

Each embedding must remain associated with its corresponding product ID so that the system can retrieve the correct product image and metadata.

### 7. Model Loading and Catalog Indexing

**Offline indexing:**

- Load the product catalog and metadata.
- Validate product IDs and image files.
- Preprocess valid images.
- Load the pretrained ResNet50 model.
- Generate 2,048-dimensional embeddings.
- Normalize embeddings.
- Save embeddings and corresponding product IDs.

**Online search:**

- Load the saved catalog embeddings.
- Receive a customer image.
- Validate and preprocess the image.
- Extract and normalize its embedding.
- Calculate similarity against the saved catalog embeddings.
- Return the top 10 matching products.

The model should be loaded once and reused rather than loaded for every search request.

Catalog embeddings should not be regenerated for every customer search. The catalog should be re-indexed when products are added, removed or updated.

### 8. Evaluation and Testing Strategy

**8.1 Evaluation Dataset**

- PoC catalog: 100 product images.
- Expanded MVP catalog: 2,000–5,000 product images.
- Independent evaluation: At least 30 query images for the expanded evaluation.
- Query images must be separate from the indexed catalog images.

**8.2 Definition of Relevant Products**

A retrieved product is considered relevant when it has meaningful visual similarity to the query image.

Evaluation should consider:
- Product type and category.
- Overall shape and structure.
- Main colours and patterns.
- Design and visual appearance.

Products from the same broad category should not automatically be considered relevant if their visual appearance is substantially different.

Relevance labels should be assigned through manual review using consistent evaluation criteria.

**8.3 Evaluation Metrics**

- **Precision@5:** The proportion of relevant products among the first five retrieved products.
- **Recall@10:** The proportion of all relevant catalog products retrieved within the first ten results. This requires exhaustive relevance labels for each query.
- **Search Latency:** The time taken to process a query and return its search results.

**8.4 Testing Cases**

| Test | Expected Result |
|---|---|
| Valid image upload | Image is accepted |
| Unsupported image format | Clear error message |
| Corrupt image | Image is rejected safely |
| Feature extraction | Output contains 2,048 values |
| Embedding normalization | Valid embeddings have L2 norm approximately equal to 1 |
| Similarity calculation | Scores are calculated correctly |
| Product ranking | Results are ordered by descending similarity |
| Top-10 retrieval | Up to 10 valid products are returned |
| Product mapping | Correct product names and images are displayed |
| Independent queries | Retrieved products are manually evaluated for relevance |
| Latency testing | Search execution time is measured and recorded |

### 9. Technical Risks and Mitigation

| Risk | Mitigation |
|---|---|
| Corrupt images | Validate images before processing |
| Missing product IDs | Validate metadata and image mappings |
| Slow inference | Use available GPU acceleration where possible |
| Poor visual retrieval | Evaluate independent queries and inspect relevance |
| Large catalog | Save embeddings instead of recomputing them |
| Inconsistent preprocessing | Use the same transformation pipeline for all images |
| Incorrect product mapping | Store and validate product ID mappings |
| Integration difficulties | Test the AI engine separately before frontend integration |

### 10. MVP Boundary

The project follows a pretrained ResNet50 visual retrieval approach without model training or fine-tuning.

**PoC boundary:**
- 100 product images.
- ResNet50 feature extraction.
- 2,048-dimensional embeddings.
- Cosine similarity.
- Top-10 retrieval.
- Streamlit interface.

**Final MVP boundary:**
- 2,000–5,000 product images.
- Reusable AI search engine.
- Next.js customer interface.
- Agreed backend/API integration.
- Product image, name and similarity score display.
- Retrieval evaluation and testing.

All fashion categories are proposed for the expanded catalog, subject to mentor approval.

### 11. Development Phases

**Phase 1 – Proof of Concept**
- Prepare 100 product images.
- Implement image preprocessing.
- Extract ResNet50 features.
- Generate and save embeddings.
- Implement cosine similarity search.
- Build the Streamlit interface.
- Test and evaluate retrieval results.

**Phase 2 – Final Application**
- Expand and validate the product catalog.
- Reuse the tested AI search components.
- Develop the Next.js frontend.
- Implement the agreed API/integration architecture.
- Connect the frontend to the AI search engine.
- Perform integration testing.
- Evaluate retrieval quality and search latency.

The final application development will build upon the validated results of the PoC.