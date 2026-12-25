# Mobile companion

- **REQ-MOB-001:** An Expo app for iOS and Android lists the flakiest tests for a chosen project.
- **REQ-MOB-002:** Tapping a test shows its score, label, result strip and latest failure message.
- **REQ-MOB-003:** Pull to refresh reloads data. Offline, the app shows the last loaded data with a "last updated" time.
- **REQ-MOB-004:** Every interactive element has an accessibility identifier matching the web `data-testid`.
- **REQ-MOB-010:** An answer that is not the radar's JSON, such as a Wi-Fi sign-in page with status 200, counts as a failed load. The app then follows REQ-MOB-003 and never saves that answer.
- **REQ-MOB-011:** A request without a complete answer after 10 seconds counts as a failed load, so the app never waits forever.
- **REQ-MOB-012:** The list and the test page only show data for the project or test that is open now. A late answer for an earlier one is ignored.

## Read API for the app

The app reads public, read-only JSON. The same data is already public on the web dashboard.

- **REQ-MOB-005:** `GET /api/projects` returns every project's slug and name, sorted by name.
- **REQ-MOB-009:** Sorting by project name ignores upper and lower case, and does not depend on the database's collation. The dashboard's project filter uses the same order.
- **REQ-MOB-006:** `GET /api/projects/<slug>/tests` returns all of the project's tests that ran in the scoring window, however many, with score, label, counts and last failure time, flakiest first (the web dashboard's order). An optional `branch` query narrows to one branch. An unknown slug returns 404.
- **REQ-MOB-007:** `GET /api/tests/<id>` returns the test's score, label, result history (oldest first, at most 50) and latest failure. An unknown id returns 404.
- **REQ-MOB-008:** Every read response is JSON with `generatedAt` (ISO time), dates as ISO strings, and `Access-Control-Allow-Origin: *` so the web build of the app can call it.
