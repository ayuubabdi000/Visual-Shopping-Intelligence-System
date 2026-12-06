# Project Tasks and Team Responsibilities

## 1. Team Structure

| Member   | Responsibility                                                |
| -------- | ------------------------------------------------------------- |
| Member 1 | AI Developer: ResNet50 and feature extraction                 |
| Member 2 | Dataset Preparation and AI Development Assistant              |
| Member 3 | Frontend Developer: Streamlit PoC and Next.js final interface |
| Member 4 | Backend Developer: API and AI integration                     |
| Member 5 | Frontend and Backend Assistant                                |
| Member 6 | Presentation and Slide Designer                               |
| Member 7 | Testing, Evaluation, and Presentation Assistant               |

## 2. Day 1: Documentation and Planning Tasks

These tasks focus on preparing the project specification before implementation.

- [ ] Create and review `spec.md`.
- [ ] Define system architecture in `plan.md`.
- [ ] Research the dataset and prepare `data.md`.
- [ ] Document ResNet50 feature extraction.
- [ ] Document cosine similarity and Top-10 ranking.
- [ ] Define functional and non-functional requirements.
- [ ] Define evaluation metrics and test cases.
- [ ] Prepare `README.md`.
- [ ] Review all documents as a team.
- [ ] Submit the GitHub repository for mentor review.

**Day 1 completion:** All required documents should be reviewed by the team and submitted for mentor feedback before major implementation begins.

## 3. Development Phases

### Phase 1: Proof of Concept (PoC)

The purpose of this phase is to verify that the core visual search functionality works.

- Use approximately 100 product images.
- Start with one fashion category.
- Implement pretrained ResNet50 feature extraction.
- Generate and store image embeddings.
- Implement cosine similarity.
- Retrieve the Top-10 visually similar products.
- Build a simple Streamlit interface.
- Test the complete image search workflow.

### Phase 2: Final Application

After the PoC has been tested and approved:

- Expand the catalog toward 2,000–5,000 products.
- Improve dataset validation and indexing.
- Build the final frontend using Next.js.
- Implement the agreed backend/API integration.
- Connect the frontend to the Python AI search engine.
- Perform integration testing and evaluation.

The exact backend/API implementation will be confirmed by the team before development.

## 4. Development Responsibilities

### Member 1: AI Developer

**Tasks:**

- Implement pretrained ResNet50 using PyTorch.
- Implement consistent image preprocessing.
- Extract 2,048-dimensional image embeddings.
- Apply L2 normalization.
- Implement cosine similarity.
- Retrieve and rank the Top-10 similar products.
- Save and load catalog embeddings.
- Provide a clear interface for the AI search functionality.

**Dependencies:** Dataset images and metadata must be available and validated.

**Estimated effort:** 12–18 hours.

### Member 2: Dataset and AI Assistant

**Tasks:**

- Download Fashion Product Images (Small).
- Review dataset license and usage requirements.
- Analyze `styles.csv`.
- Validate product images and IDs.
- Identify missing and corrupted images.
- Check duplicate records and images.
- Organize the dataset and product ID mapping.
- Assist with AI feature extraction and testing.

**Dependencies:** Dataset source and access must be available.

**Estimated effort:** 8–12 hours.

### Member 3: Frontend Developer

**Tasks:**

- Build the simple Streamlit interface for the PoC.
- Implement image upload functionality.
- Display Top-10 search results.
- Create product result cards with images and names.
- Build the final application frontend using Next.js.
- Implement a responsive user interface.
- Connect the frontend to the agreed backend/API.

**Dependencies:** The PoC requires an agreed AI search interface. Final integration requires the agreed API contract and backend functionality.

**Estimated effort:** 15–22 hours.

### Member 4: Backend Developer

**Tasks:**

- Define and implement the agreed backend/API architecture.
- Create API endpoints for image search.
- Handle uploaded images and validation.
- Connect the backend with the Python AI search engine.
- Return product metadata, similarity scores, and image references.
- Handle API errors and responses.
- Support integration with the Next.js frontend.

**Dependencies:** AI search interface and final architecture/API agreement.

**Estimated effort:** 12–18 hours.

### Member 5: Frontend and Backend Assistant

**Tasks:**

- Assist with the Streamlit PoC interface.
- Support Next.js frontend development.
- Assist backend implementation.
- Test API endpoints.
- Support frontend-backend integration.
- Identify and fix application bugs.
- Assist with application testing.

**Dependencies:** Tasks assigned by Members 3 and 4, and availability of components to test.

**Estimated effort:** 10–15 hours.

### Member 6: Presentation and Slide Designer

**Tasks:**

- Prepare project presentation slides.
- Explain the problem and proposed solution.
- Present system architecture.
- Prepare technology stack and AI methodology slides.
- Explain dataset and evaluation methodology.
- Organize the final presentation.
- Ensure that presentation claims match verified project progress.

**Dependencies:** Confirmed project documentation and verified development results.

**Estimated effort:** 6–10 hours.

### Member 7: Testing, Evaluation, and Presentation Assistant

**Tasks:**

- Prepare independent test query images.
- Create test cases for image upload and search.
- Test the Top-10 search results.
- Record bugs and report them to the responsible developers.
- Assist with Precision\@5 and Recall\@10 evaluation.
- Measure and record search latency.
- Collect verified screenshots of the application.
- Assist with architecture diagrams and presentation materials.
- Support Member 6 with presentation organization.

**Dependencies:** A working PoC or application build and an available product catalog.

**Estimated effort:** 10–15 hours.

## 5. Task Dependencies

| Task                                | Owner           | Depends On                             |
| ----------------------------------- | --------------- | -------------------------------------- |
| Dataset download and validation     | Member 2        | Dataset source and license review      |
| Image preprocessing and embeddings  | Member 1        | Validated images                       |
| Cosine similarity and Top-10 search | Member 1        | Generated embeddings                   |
| Streamlit PoC interface             | Member 3        | Agreed AI search interface             |
| Backend/API implementation          | Member 4        | Agreed architecture and AI interface   |
| Next.js frontend                    | Member 3        | Final frontend requirements            |
| Frontend-backend integration        | Members 3, 4, 5 | Working frontend and API               |
| Search testing and evaluation       | Member 7        | Working search system and test catalog |
| Final presentation                  | Members 6, 7    | Verified project progress and results  |

## 6. Development Rules

- AI and Web App teams can develop their components independently when their interfaces are agreed.
- AI developers must provide a clear interface for image search.
- Web developers must integrate with the agreed AI search interface.
- The team must agree on the API contract before frontend-backend integration.
- The PoC must use Streamlit.
- The final application frontend must use Next.js.
- Presentation members should collect verified project progress and screenshots.
- Do not claim features are implemented until they have been tested.
- Each member must commit their actual contributions to GitHub.
- Report blockers and dependencies to the team early.
- Review and test changes before integrating them into the shared project.

## 7. Testing and Evaluation Tasks

- [ ] Verify dataset loading and image mapping.
- [ ] Test image preprocessing.
- [ ] Verify 2,048-dimensional feature extraction.
- [ ] Verify L2 normalization.
- [ ] Test cosine similarity ranking.
- [ ] Confirm that the system returns up to 10 results when enough catalog products are available.
- [ ] Test invalid image uploads.
- [ ] Test missing and corrupted images.
- [ ] Prepare at least 30 independent query images.
- [ ] Evaluate Precision\@5.
- [ ] Evaluate Recall\@10 when exhaustive relevance labels are available.
- [ ] Measure search latency.
- [ ] Test frontend-backend integration.
- [ ] Record bugs and verify fixes.

## 8. Completion Criteria

The project will be considered complete when:

- [ ] Dataset is downloaded, license-reviewed, and validated.
- [ ] ResNet50 feature extraction works correctly.
- [ ] Image embeddings are generated and stored.
- [ ] Cosine similarity retrieves the Top-10 products.
- [ ] Streamlit PoC works.
- [ ] Next.js final frontend works.
- [ ] Agreed backend/API integration works.
- [ ] Uploaded images are processed correctly.
- [ ] Search results display product images, names, and similarity scores.
- [ ] Testing and evaluation are completed.
- [ ] Presentation slides are ready.
- [ ] Final project is reviewed by the team.

