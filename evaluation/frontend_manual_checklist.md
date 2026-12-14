# Frontend Manual Browser Checklist

**Status: NOT TESTED â€” pending manual execution.**

The automated checks (`npm run lint`, `npx tsc --noEmit`, `npm run build`,
`evaluation/integration_smoke.py`) confirm that the frontend compiles, that the
built page and sample photos are served, and that the backend returns
everything the result cards need. They do **not** run the page's JavaScript,
so the items below must be checked by a person in a browser.

## Setup

```powershell
# Terminal 1 (project root)
.venv\Scripts\python -m uvicorn backend.main:app --port 8000
# Terminal 2
cd frontend; npm run build; npm run start
```

Open http://localhost:3000. Record the browser and version below.

| Field | Value |
|---|---|
| Tester | |
| Date | |
| Browser and version | |
| Screen size(s) tested | |

## Checks

Mark each row PASS / FAIL / NOT TESTED and add notes (screenshot file names welcome).

| # | Area | Steps | Expected | Result | Notes |
|---|---|---|---|---|---|
| 1 | Homepage loads | Open http://localhost:3000 | Header "Shop the match", upload area and 6 sample photos visible; no console errors | NOT TESTED | |
| 2 | Health badge | Look at the status badge with the backend running | Shows the catalog as ready (4,772 products) | NOT TESTED | |
| 3 | Health badge, backend down | Stop the backend, reload the page | Badge shows the service is not responding; page does not crash | NOT TESTED | |
| 4 | Sample search | Click a sample photo (e.g. Sneaker) | Loading state appears, then 10 result cards | NOT TESTED | |
| 5 | Product cards render | Inspect the result grid | 10 cards, ranked 1â€“10, first marked as best match | NOT TESTED | |
| 6 | Product images display | Inspect each card | Every card shows its product photo (no broken images) | NOT TESTED | |
| 7 | Product names display | Inspect each card | Each card shows the product name | NOT TESTED | |
| 8 | Similarity percentages | Inspect each card | Each card shows "NN%" and a match bar; values decrease (or stay equal) from rank 1 to 10 | NOT TESTED | |
| 9 | Upload a JPG | Choose a JPG from disk, press "Find similar products" | Preview shown; 10 results displayed | NOT TESTED | |
| 10 | Upload a PNG | Choose a PNG (ideally with transparency) | 10 results displayed | NOT TESTED | |
| 11 | Drag and drop | Drag a JPG onto the upload area | Same as row 9 | NOT TESTED | |
| 12 | Loading state | Start a search and watch before results arrive | Visible loading indicator; slow-search message after ~3 s if still waiting | NOT TESTED | |
| 13 | Unsupported file | Choose a .gif, .webp or .txt file | Clear message asking for JPG/PNG; no request sent | NOT TESTED | |
| 14 | Empty file | Choose a 0-byte .jpg | "This file is empty" message | NOT TESTED | |
| 15 | Oversized file | Choose a JPG larger than 10 MB | "too large" message (max 10 MB) | NOT TESTED | |
| 16 | Corrupt image | Rename a text file to .jpg and upload it | Error from the backend shown ("not a valid image or is corrupted") | NOT TESTED | |
| 17 | Backend down during search | Stop the backend, run a search | Error state with a retry option; page does not crash | NOT TESTED | |
| 18 | Cancel / back | Start a search, cancel; use "Back" after a second search | Previous results are restored | NOT TESTED | |
| 19 | Search from a result | Click a result card to search with it (if offered) | New result set for that product | NOT TESTED | |
| 20 | Mobile layout | Narrow the window to ~375 px | Layout stacks; cards and upload usable | NOT TESTED | |
| 21 | Keyboard access | Tab through the page, start a search with Enter/Space | All controls reachable and visibly focused | NOT TESTED | |

## Summary

| PASS | FAIL | NOT TESTED |
|---|---|---|
| 0 | 0 | 21 |
