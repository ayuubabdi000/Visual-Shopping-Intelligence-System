# tasks.md

# Project Tasks

## Team Structure

| Member | Responsibility |
|---|---|
| Member 1 | AI Developer: ResNet50 and feature extraction |
| Member 2 | Dataset Preparation and AI Development Assistant |
| Member 3 | Frontend Developer |
| Member 4 | Backend Developer |
| Member 5 | Frontend and Backend Assistant |
| Member 6 | Presentation and Slide Designer  |
| Member 7 | Presentation Assistant & tester|

## Day 1 Tasks

- [ ] Create and review `spec.md`.
- [ ] Define system architecture in `plan.md`.
- [ ] Research dataset and prepare `data.md`.
- [ ] Document ResNet50 feature extraction.
- [ ] Document cosine similarity and Top-10 ranking.
- [ ] Define functional and non-functional requirements.
- [ ] Define evaluation metrics and test cases.
- [ ] Prepare `README.md`.
- [ ] Review all documents as a team.
- [ ] Submit GitHub repository for mentor review.

## Development Responsibilities

### Member 1: AI Developer
- Implement pretrained ResNet50 using PyTorch.
- Implement image preprocessing.
- Extract 2,048-dimensional image embeddings.
- Apply L2 normalization.
- Implement cosine similarity.
- Retrieve and rank the Top-10 similar products.

### Member 2: Dataset & AI Assistant
- Download Fashion Product Images (Small).
- Analyze `styles.csv`.
- Validate product images and IDs.
- Identify missing or corrupted images.
- Organize dataset and product ID mapping.
- Assist with AI feature extraction and testing.

### Member 3: Frontend Developer
- Build the web application interface.
- Implement image upload functionality.
- Create product result cards.
- Display Top-10 search results.
- Build a responsive user interface.

### Member 4: Backend Developer
- Build backend API endpoints.
- Handle uploaded images.
- Connect backend with the AI search engine.
- Return product search results.
- Handle API errors and responses.

### Member 5: Frontend & Backend Assistant
- Assist frontend development.
- Assist backend implementation.
- Test API endpoints.
- Support frontend-backend integration.
- Identify and fix application bugs.

### Member 6: Presentation & Slide Designer
- Prepare project presentation slides.
- Explain the problem and proposed solution.
- Present system architecture.
- Prepare technology and methodology slides.
- Organize final presentation.

### Member 7: Presentation Assistant
- Collect project screenshots.
- Assist with architecture diagrams.
- Organize research materials.
- Support slide preparation.
- Assist Member 6 with presentation organization.

## Development Rule

- AI and Web App teams can develop their components independently.
- AI developers must provide a clear interface for image search.
- Web developers must integrate with the AI search interface.
- Presentation members should collect verified project progress and screenshots.
- Do not claim features are implemented until they have been tested.
- Follow GitHub collaboration rules and commit actual contributions.

## Completion Criteria

- [ ] Dataset is downloaded and validated.
- [ ] ResNet50 feature extraction works.
- [ ] Image embeddings are generated and stored.
- [ ] Cosine similarity retrieves Top-10 products.
- [ ] Frontend image upload works.
- [ ] Backend API works.
- [ ] Frontend and AI search are integrated.
- [ ] Search results display correctly.
- [ ] Testing and evaluation are completed.
- [ ] Presentation slides are ready.
- [ ] Final project is reviewed by the team.