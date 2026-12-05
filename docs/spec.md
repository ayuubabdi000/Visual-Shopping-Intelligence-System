
# AI Visual Shopping Intelligence System
## Product Specification (MVP)

### 1. Problem Statement
Traditional e-commerce search depends on keywords. Customers may struggle to describe products they see in images.

Our system allows customers to search for fashion products using images instead of text.

### 2. Proposed Solution
Build an AI-powered visual product search system using pretrained ResNet50.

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
- All fashion categories.
- Product catalog of 2,000–5,000 images.
- Image upload and validation.
- ResNet50 feature extraction.
- 2,048-dimensional image embeddings.
- Cosine similarity ranking.
- Top-10 product retrieval.
- Product names, images and similarity scores.
- Streamlit user interface.

**Excluded:**
- Model training and fine-tuning.
- User accounts and authentication.
- Shopping cart and payments.
- Mobile application.
- Complex backend services.

**Scope note:** All fashion categories are the team's proposed choice. Mentor approval is required because the assignment recommends one initial category.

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
| FR-01 | Load product catalog | Valid catalog images and metadata are loaded. |
| FR-02 | Upload image | Supported image formats are accepted. |
| FR-03 | Validate image | Invalid or corrupt images produce clear errors. |
| FR-04 | Preprocess image | Catalog and query images use identical preprocessing. |
| FR-05 | Extract features | ResNet50 generates 2,048-dimensional features. |
| FR-06 | Save embeddings | Catalog embeddings and product IDs are stored. |
| FR-07 | Calculate similarity | Normalized embeddings are compared using cosine similarity. |
| FR-08 | Rank products | Products are ranked by descending similarity. |
| FR-09 | Display results | The system displays up to 10 products with names, images and scores. |

### 7. Non-Functional Requirements

- Supported formats: JPG, JPEG and PNG.
- Maximum upload size: 10 MB (proposed).
- Search latency: Target under 3 seconds on the selected hardware (proposed, requires testing).
- Reproducibility: Identical inputs and model versions should produce consistent embeddings.
- Privacy: Uploaded customer images should not be retained unnecessarily.
- Reliability: Missing and corrupt catalog images must be handled safely.

### 8. Success Criteria

- Successfully index 2,000–5,000 fashion images.
- Generate reproducible ResNet50 embeddings.
- Retrieve and rank the top 10 visually similar products.
- Display results through Streamlit.
- Evaluate retrieval using at least 30 independent query images.
- Report Precision@5, Recall@10 (when relevance labels are exhaustive) and search latency.
