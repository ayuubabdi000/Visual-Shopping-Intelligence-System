# AI Visual Shopping Intelligence System
## Product Specification (MVP)

### 1. Problem Statement

Traditional e-commerce search depends on keywords. Customers may struggle to describe products they see in images.

Our system allows customers to search for fashion products using images instead of text.

### 2. Proposed Solution

Build an AI-powered visual product search system using a pretrained ResNet50 model.

Users upload a product photograph, and the system retrieves the 10 most visually similar products from the fashion catalog.

Each result displays:
- Product image
- Product name
- Similarity score

### 3. Target Users

- Online fashion shoppers
- Customers looking for visually similar products
- E-commerce product discovery users

### 4. MVP Scope

**Included:**
- Fashion product catalog.
- Final MVP catalog target: 2,000–5,000 images.
- Initial Proof of Concept (PoC): 100 product images.
- Image upload and validation.
- ResNet50 feature extraction.
- 2,048-dimensional image embeddings.
- Cosine similarity ranking.
- Top-10 product retrieval.
- Product names, images and similarity scores.
- Streamlit interface for the PoC.
- Next.js interface for the final application.

**Excluded:**
- Model training and fine-tuning.
- User accounts and authentication.
- Shopping cart and payments.
- Mobile application.
- Unnecessary complex backend services.

**Category scope:** The team proposes using all available fashion categories. The initial PoC will use 100 product images. The category scope for the expanded MVP should be confirmed with the mentor, since starting with one category may make initial evaluation easier.

### 5. User Journey

1. Customer opens the application.
2. Customer uploads a fashion product image.
3. System validates the uploaded image.
4. System preprocesses the image.
5. ResNet50 extracts its visual features.
6. System compares the query embedding with saved catalog embeddings.
7. Cosine similarity ranks the products.
8. System displays the top 10 matching products.

### 6. Functional Requirements

| ID | Requirement | Acceptance Criteria |
|---|---|---|
| FR-01 | Load product catalog | Valid catalog images and metadata are loaded and associated with their product IDs. |
| FR-02 | Upload image | Supported image formats are accepted through the application interface. |
| FR-03 | Validate image | Invalid, unsupported or corrupt images produce clear error messages. |
| FR-04 | Preprocess image | Catalog and query images use the same preprocessing pipeline. |
| FR-05 | Extract features | ResNet50 generates a 2,048-dimensional feature vector for each valid image. |
| FR-06 | Save embeddings | Catalog embeddings are stored with their corresponding product IDs. |
| FR-07 | Calculate similarity | L2-normalized embeddings are compared using cosine similarity. |
| FR-08 | Rank products | Products are ranked in descending order of cosine similarity. |
| FR-09 | Display results | The system displays up to 10 products with their images, names and similarity scores. |
| FR-10 | Handle empty or failed searches | The system displays a clear message when no valid results can be returned. |

### 7. Model Specification

**Model:** ResNet50

**Configuration:**
- Framework: PyTorch.
- Library: Torchvision.
- Pretrained weights: ImageNet pretrained weights (`ResNet50_Weights.DEFAULT`).
- Architecture: ResNet50.
- Classification layer: Removed by replacing the final fully connected layer (`fc`) with an identity layer.
- Feature dimension: 2,048.
- Model mode: Evaluation mode (`model.eval()`).
- Gradient calculation: Disabled during feature extraction using `torch.no_grad()`.
- Embedding normalization: L2 normalization.
- Similarity method: Cosine similarity.

**Image preprocessing:**
- Convert images to RGB.
- Resize and crop according to the pretrained ResNet50 weight transforms.
- Convert images to tensors.
- Apply the normalization values required by the selected pretrained weights.

**Important implementation requirement:**

The same model weights and preprocessing steps must be used for both catalog images and uploaded query images. This ensures that their embeddings can be compared consistently.

The system uses ResNet50 for feature extraction only. It does not train or fine-tune the model.

### 8. Non-Functional Requirements

- Supported formats: JPG, JPEG and PNG.
- Maximum upload size: 10 MB (proposed).
- Search latency: Target under 3 seconds on the selected hardware (proposed and subject to testing).
- Reproducibility: Identical inputs, preprocessing and model weights should produce consistent embeddings.
- Privacy: Uploaded customer images should not be retained unnecessarily.
- Reliability: Missing and corrupt catalog images must be handled safely.
- Maintainability: AI feature extraction and similarity search should be implemented in reusable modules.

### 9. Evaluation and Testing Criteria

**9.1 Definition of Relevant Products**

A product is considered relevant when it is visually similar to the uploaded query image based on its visible characteristics.

Evaluation should consider:
- Product category and type.
- Overall shape and structure.
- Main colours and patterns.
- Visual design and appearance.

A product is not considered relevant simply because it belongs to the same broad fashion category. The evaluation should consider actual visual similarity.

**9.2 Test Dataset**

- PoC: Use 100 catalog product images.
- Use separate query images that are not included in the indexed catalog.
- Prepare at least 30 independent query images for the expanded evaluation.
- Assign relevance labels to retrieved products through manual review.

**9.3 Evaluation Metrics**

- **Precision@5:** Measures the proportion of relevant products among the first five retrieved results.
- **Recall@10:** Measures the proportion of all relevant catalog products retrieved within the first ten results. This metric requires exhaustive relevance labels for each query.
- **Search Latency:** Measures the time taken to return search results after an image is submitted.

**9.4 Testing Criteria**

The system will be tested to verify that:
1. Valid query images are accepted.
2. Invalid and corrupt images are rejected safely.
3. ResNet50 generates 2,048-dimensional embeddings.
4. Catalog and query embeddings use consistent preprocessing.
5. Embeddings are correctly normalized and stored.
6. Cosine similarity ranks products correctly in descending order.
7. The system returns up to 10 results.
8. Retrieved products are manually checked for visual relevance.
9. Search latency is measured and recorded on the selected hardware.

### 10. Success Criteria

The project will be considered successful when:

- The PoC successfully processes 100 product images.
- The system generates reproducible ResNet50 embeddings.
- Embeddings are stored with their corresponding product IDs.
- Cosine similarity retrieves and ranks visually similar products.
- The PoC displays up to 10 results through Streamlit.
- The final application provides the visual search interface through Next.js.
- The expanded MVP successfully indexes 2,000–5,000 fashion images.
- At least 30 independent query images are used for the expanded evaluation.
- Precision@5, Recall@10 (when exhaustive relevance labels are available) and search latency are reported.

### 11. Project Development Phases

**Phase 1 – Proof of Concept (PoC)**
- Use 100 product images.
- Implement ResNet50 feature extraction.
- Generate and save image embeddings.
- Implement cosine similarity search.
- Build a basic Streamlit interface.
- Test whether the system retrieves visually relevant products.

**Phase 2 – Final Application**
- Expand and prepare the product catalog.
- Develop the final user interface using Next.js.
- Integrate the AI search functionality with the application.
- Implement the agreed backend/API architecture.
- Conduct integration and retrieval evaluation testing.

The final application development will follow the mentor-approved architecture and the results of the PoC.