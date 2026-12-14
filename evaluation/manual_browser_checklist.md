# Manual Browser Testing Checklist

**Project:** AI Visual Shopping Intelligence System
**Testing Date:** 14 December 2026
**Frontend:** Next.js 16.5.1
**Backend:** Python FastAPI
**Deep Learning:** PyTorch and Torchvision
**Feature Extraction:** Pretrained ResNet50
**Catalog Size:** 4,772 products

---

## 1. Testing Objectives

The purpose of manual browser testing was to verify that the AI Visual Shopping Intelligence System works correctly from the user's perspective.

The testing focused on:

1. Backend availability and initialization.
2. Frontend accessibility and rendering.
3. Product image display.
4. Image upload functionality.
5. Visual product search.
6. Search result presentation.
7. API input validation.
8. Error handling.
9. Browser Console errors.
10. Frontend-backend communication.

## 2. Test Environment

| Component | Configuration |
|---|---|
| Operating System | Windows |
| Frontend | Next.js 16.5.1 |
| Backend | Python FastAPI |
| Deep Learning Framework | PyTorch |
| Feature Extractor | ResNet50 |
| Processing Device | CPU |
| Backend URL | http://127.0.0.1:8000 |
| Frontend URL | http://localhost:3000 |
| Health Endpoint | GET /api/health |
| Search Endpoint | POST /api/search |
| Catalog Size | 4,772 products |

## 3. Backend Startup Test

**Test:** Start the FastAPI backend.

**Expected Result:** The backend should start successfully, initialize the ResNet50 feature extractor, and load the product catalog.

**Actual Result:**

- Uvicorn started successfully.
- ResNet50 Feature Extractor loaded successfully.
- Visual Search Engine initialized successfully.
- Device: CPU.
- Catalog products: 4,772.
- Application startup completed.

**Status:** PASS

## 4. Health Endpoint Test

**Test:** Open the backend health endpoint.

**Request:**

`GET /api/health`

**Actual Response:**

```json
{
  "status": "ok",
  "catalog_size": 4772
}
```

**Expected Result:** The API should return a successful status and the catalog size.

**Actual Result:** The endpoint returned HTTP 200 with the expected JSON response.

**Status:** PASS

## 5. Frontend Startup Test

**Test:** Start the Next.js development server.

**Command:**

```bash
npm run dev
```

**Actual Result:**

- Next.js 16.5.1 started successfully.
- The existing development server was available on port 3000.
- The application was accessible at `http://localhost:3000`.

A second startup attempt detected the existing development server. The existing server was used for testing.

**Status:** PASS

## 6. Homepage and Product Display Test

**Test:** Open the application in a web browser.

**Expected Result:**

- Homepage should load successfully.
- Product images should be displayed.
- Image upload interface should be available.

**Actual Result:**

- Homepage opened successfully.
- Product images were visible.
- Image upload interface was available.

**Status:** PASS

## 7. Image Upload Test

**Test:** Upload a supported product image through the frontend.

**Expected Result:** The application should accept a supported image and allow the user to perform a visual search.

**Actual Result:** Image upload worked successfully, and the search workflow was available.

**Status:** PASS

## 8. Visual Product Search Test

**Test:** Upload a product image and execute visual search.

**Expected Result:**

- The uploaded image should be processed.
- ResNet50 should extract visual features.
- The search engine should calculate similarity scores.
- Relevant product results should be returned.

**Actual Result:** The user confirmed that
