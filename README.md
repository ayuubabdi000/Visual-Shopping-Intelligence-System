# AI Visual Product Search System

## 1. Project Overview

The AI Visual Product Search System is an AI-powered fashion search application that allows customers to upload a product image and discover visually similar fashion products from a product catalog.

The system uses pretrained ResNet50 to extract visual image features and cosine similarity to retrieve and rank the Top-10 most visually similar products.

The project will be developed in two stages:
- **Proof of Concept (PoC):** A simple application built using Streamlit.
- **Final Application:** A web application with a Next.js frontend connected to the Python AI search system through an agreed API architecture.

## 2. Main Features

- Upload a fashion product image.
- Validate and preprocess uploaded images.
- Extract visual features using pretrained ResNet50.
- Generate 2,048-dimensional image embeddings.
- Compare image embeddings using cosine similarity.
- Retrieve and rank the Top-10 visually similar products.
- Display product names, images, and similarity scores.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| Python | Core AI development |
| PyTorch | Deep learning framework |
| Torchvision | Pretrained ResNet50 and image transformations |
| ResNet50 | Visual feature extraction |
| NumPy | Embedding storage and similarity calculations |
| Pandas | Dataset and metadata processing |
| Pillow | Image loading and processing |
| Streamlit | PoC user interface |
| Next.js | Final application frontend |
| Git and GitHub | Version control and team collaboration |

## 4. Dataset

**Fashion Product Images (Small)**

- **Creator:** Param Aggarwal
- **Platform:** Kaggle
- **Source:** https://www.kaggle.com/datasets/paramaggarwal/fashion-product-images-small

Dataset files:
- `images/`: Fashion product images.
- `styles.csv`: Product metadata and image-to-product mapping.

### Dataset Scope

**PoC:**
- Approximately 100 product images.
- Start with one fashion category.

**Expanded MVP:**
- Target approximately 2,000–5,000 valid product images.
- Expand to additional categories after successful testing.

Dataset license and usage requirements will be reviewed before project use.

## 5. System Architecture and Pipeline

### Offline Pipeline

1. Load fashion product images and metadata.
2. Validate product IDs and image files.
3. Preprocess valid images.
4. Extract visual features using pretrained ResNet50.
5. Generate 2,048-dimensional embeddings.
6. Apply L2 normalization.
7. Save embeddings with their corresponding product IDs.

### Online Search Pipeline

1. Customer uploads a product image.
2. Validate and preprocess the uploaded image.
3. Extract its ResNet50 embedding.
4. Apply L2 normalization.
5. Calculate cosine similarity against catalog embeddings.
6. Rank products by similarity.
7. Return and display the Top-10 results.

## 6. Repository Structure

```text
AI-Visual-Product-Search/
├── spec.md
├── plan.md
├── data.md
├── tasks.md
├── README.md
├── data/
│   └── fashion_dataset/
│       ├── images/
│       └── styles.csv
├── notebooks/
└── src/
```

Additional implementation files may be added as development progresses.

## 7. Project Documentation

| Document | Description |
|---|---|
| `spec.md` | Project requirements and expected system behavior |
| `plan.md` | System architecture, AI methodology, and development plan |
| `data.md` | Dataset source, preparation, mapping, and evaluation |
| `tasks.md` | Team responsibilities, task dependencies, and development phases |
| `README.md` | Project overview and setup information |

## 8. Installation and Setup

### Prerequisites

- Python 3.15 (the version the project is developed and tested with).
- Git.
- Visual Studio Code or another Python development environment.

### Clone the Repository

```bash
git clone https://github.com/ayuubabdi000/Visual-Shopping-Intelligence-System.git
cd Visual-Shopping-Intelligence-System
```

### Create a Virtual Environment

```bash
python -m venv venv
```

Activate it on Windows:

```bash
venv\Scripts\activate
```

### Install Dependencies

Dependency installation instructions and the `requirements.txt` file will be finalized during implementation.

### Run the PoC

The Streamlit application run command will be added after the PoC entry point has been implemented.

## 9. Project Status

**Current Phase:** Project Specification and Planning

- [x] Initial project specification prepared.
- [x] System architecture and development plan documented.
- [x] Dataset documentation prepared.
- [x] Team responsibilities defined.
- [ ] Mentor review and approval.
- [ ] Dataset preparation and validation.
- [ ] ResNet50 feature extraction implementation.
- [ ] Streamlit PoC implementation.
- [ ] Next.js final application development.
- [ ] Testing and evaluation.

## 10. Team

Seven team members collaborate through one shared GitHub repository.

The team responsibilities are documented in `tasks.md`.

## 11. Project Goal

Build a working AI-powered visual product search system that allows customers to upload fashion product images and discover relevant, visually similar products from a fashion catalog.