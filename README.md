# AI Visual Product Search System

## 1. Project Overview

The AI Visual Product Search System is an AI-powered fashion search application. A shopper uploads a photo of a fashion item and gets back the most visually similar products from a product catalog.

The system uses a pretrained ResNet50 model to extract visual features from images, then uses cosine similarity to find and rank the Top-10 most similar products.

The project was built in two stages:
- **Proof of Concept (PoC):** a notebook that proved the ResNet50 and cosine-similarity search pipeline on a small set of images.
- **Final Application:** a Next.js web frontend connected to a FastAPI backend that runs the Python AI search engine.

## 2. Main Features

- Upload a fashion product photo (JPG, JPEG or PNG, up to 10 MB).
- Preview the photo before searching.
- Validate and preprocess uploaded images, and reject unsupported or corrupted files with clear messages.
- Extract visual features with pretrained ResNet50.
- Generate 2,048-dimensional, L2-normalized image embeddings.
- Compare embeddings with cosine similarity.
- Retrieve and rank the Top-10 visually similar products.
- Show each product's image, name, type, colour, gender and match percentage, with the best match highlighted.
- "More like this" on any result runs a new search from that product.
- Sample photos let a visitor try the search without uploading anything.
- Responsive layout for mobile, tablet and desktop.

## 3. Technology Stack

| Technology | Purpose |
|---|---|
| Python | Core AI and backend development |
| PyTorch | Deep learning framework |
| Torchvision | Pretrained ResNet50 and image transformations |
| ResNet50 | Visual feature extraction |
| NumPy | Embedding storage and similarity calculations |
| Pandas | Dataset and metadata processing |
| Pillow | Image loading and validation |
| FastAPI and Uvicorn | REST API serving the search engine |
| Next.js 16, React 19 and TypeScript | Web frontend |
| Tailwind CSS 4 | Frontend styling |
| Jupyter Notebooks | PoC and dataset analysis |
| Git and GitHub | Version control and team collaboration |

## 4. Dataset

**Fashion Product Images (Small)**

- **Creator:** Param Aggarwal
- **Platform:** Kaggle
- **Source:** https://www.kaggle.com/datasets/paramaggarwal/fashion-product-images-small

Dataset files:
- `images/`: fashion product images (not stored in the repository; download from Kaggle).
- `styles.csv`: product metadata and image-to-product mapping (about 44,000 products).

### Catalog Used by the Application

The search index currently holds **4,772 approved products**. The main categories are Apparel, Accessories, Personal Care and Footwear, with a small number of Free Items, Sporting Goods and Home products.

The approved catalog is stored in `artifacts/products.csv` with these columns: `id`, `productDisplayName`, `masterCategory`, `subCategory`, `articleType`, `baseColour`, `gender` and `image_path`.

The dataset licence and usage requirements must be respected when using the data.

## 5. System Architecture and Pipeline

```text
Next.js frontend  ──HTTP──▶  FastAPI backend  ──▶  Search engine (ResNet50 + cosine similarity)
 (localhost:3000)           (localhost:8000)            │
                                                        ▼
                                          artifacts/ (embeddings, IDs, catalog)
```

### Offline Pipeline (building the index)

1. Load the approved catalog from `artifacts/products.csv`.
2. Validate product IDs and image files; skip missing or corrupted images.
3. Preprocess valid images.
4. Extract visual features with pretrained ResNet50, in batches.
5. Generate 2,048-dimensional embeddings.
6. Apply L2 normalization.
7. Save `embeddings.npy`, `product_ids.npy` and the matching `products.csv`.

The index builder (`src/indexing.py`) is safe to rerun: it removes duplicate IDs and reuses embeddings from a previous run.

### Online Search Pipeline

1. The shopper uploads a photo in the web app.
2. The backend validates the file type, size and image content.
3. The image is preprocessed and its ResNet50 embedding is extracted.
4. The embedding is L2-normalized.
5. Cosine similarity is calculated against all catalog embeddings.
6. Products are ranked by similarity.
7. The Top-10 results are returned and displayed.

### API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Reports whether the search engine is loaded, and the catalog size |
| POST | `/api/search` | Multipart upload: `file` (image) and optional `top_k` (1–10, default 10). Returns ranked products with similarity scores |
| GET | `/api/products/{product_id}/image` | Returns a catalog product's image |

Interactive API documentation is available at `http://localhost:8000/docs` while the backend is running.

## 6. Repository Structure

```text
Visual-Shopping-Intelligence-System/
├── README.md
├── requirements.txt
├── artifacts/                  # Search index
│   ├── embeddings.npy
│   ├── product_ids.npy
│   └── products.csv
├── backend/                    # FastAPI application
│   ├── config.py
│   ├── main.py
│   ├── schemas.py
│   └── validation.py
├── dataset/
│   ├── images/                 # Downloaded from Kaggle (not in Git)
│   └── styles.csv
├── docs/
│   ├── spec.md
│   ├── plan.md
│   ├── data.md
│   └── tasks.md
├── frontend/                   # Next.js web application
│   ├── public/samples/         # Sample photos
│   └── src/
│       ├── app/
│       ├── components/
│       └── lib/
├── notebooks/
│   ├── POC_Visual_Product_Search.ipynb
│   └── 02_dataset_analysis.ipynb
└── src/                        # AI search pipeline
    ├── preprocessing.py
    ├── feature_extraction.py
    ├── indexing.py
    ├── similarity_search.py
    └── search_engine.py
```

## 7. Project Documentation

| Document | Description |
|---|---|
| `docs/spec.md` | Project requirements and expected system behaviour |
| `docs/plan.md` | System architecture, AI methodology and development plan |
| `docs/data.md` | Dataset source, preparation, mapping and evaluation |
| `docs/tasks.md` | Team responsibilities, task dependencies and development phases |
| `README.md` | Project overview and setup information |

## 8. Installation and Setup

### Prerequisites

- Python 3.10 or a compatible version.
- Node.js 20 or newer, with npm.
- Git.
- Visual Studio Code or another development environment.

### Clone the Repository

```bash
git clone https://github.com/ayuubabdi000/Visual-Shopping-Intelligence-System.git
cd Visual-Shopping-Intelligence-System
```

### Add the Dataset Images

Download the dataset from Kaggle and place the images in `dataset/images/`, so that paths such as `dataset/images/1550.jpg` exist. The backend serves product images from this folder.

### Backend Setup

Create and activate a virtual environment:

```bash
python -m venv .venv
```

On Windows:

```bash
.venv\Scripts\activate
```

On macOS or Linux:

```bash
source .venv/bin/activate
```

Install the Python dependencies:

```bash
pip install -r requirements.txt
```

Start the API server from the project root:

```bash
uvicorn backend.main:app --port 8000
```

Check that it is running by opening `http://localhost:8000/api/health`.

#### Backend Settings (optional)

All settings can be changed with environment variables:

| Variable | Default | Description |
|---|---|---|
| `ARTIFACTS_DIR` | `artifacts/` | Folder containing the search index |
| `MAX_UPLOAD_MB` | `10` | Largest accepted upload, in MB |
| `MAX_TOP_K` | `10` | Largest number of results per search |
| `ALLOWED_ORIGINS` | `http://localhost:3000` | Comma-separated frontend origins allowed to call the API |

### Frontend Setup

In a second terminal:

```bash
cd frontend
npm install
```

Create `frontend/.env.local` from the example file:

```bash
cp .env.local.example .env.local
```

It contains the backend URL:

```text
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Start the development server:

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

Other frontend commands:

```bash
npm run build   # Production build
npm run start   # Run the production build
npm run lint    # Lint the code
```

### Rebuilding the Search Index (optional)

The repository already includes a built index in `artifacts/`. To rebuild it after changing the catalog, use `build_index` in `src/indexing.py` (see `notebooks/POC_Visual_Product_Search.ipynb` for an example run).

## 9. Project Status

**Current Phase:** Final Application, testing and evaluation

- [x] Initial project specification prepared.
- [x] System architecture and development plan documented.
- [x] Dataset documentation prepared.
- [x] Team responsibilities defined.
- [x] Dataset preparation, validation and analysis.
- [x] ResNet50 feature extraction implementation.
- [x] Search index built for 4,772 products.
- [x] Proof of Concept completed.
- [x] FastAPI backend with health, search and product image endpoints.
- [x] Next.js final application with all search states and responsive layout.
- [ ] Final testing and evaluation.
- [ ] Mentor review and approval.

## 10. Team

Seven team members collaborate through one shared GitHub repository.

Team responsibilities are documented in `docs/tasks.md`.

## 11. Project Goal

Build a working AI-powered visual product search system that lets customers upload fashion product photos and discover relevant, visually similar products from a fashion catalog.
