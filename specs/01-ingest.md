# Ingest

- **REQ-INGEST-001:** A CI job can upload a report with `POST /api/runs`, authenticated by a per-project API token.
- **REQ-INGEST-002:** Supported formats: JUnit XML and Playwright JSON reporter output.
- **REQ-INGEST-003:** Each upload records project, commit SHA, branch, CI run URL and start time.
- **REQ-INGEST-004:** Invalid or unsupported files return HTTP 400 with a message naming the problem. Nothing is stored.
- **REQ-INGEST-005:** Uploads over 10 MB return HTTP 413.
- **REQ-INGEST-006:** Re-uploading the same CI run (same run URL) replaces the earlier results instead of duplicating them.
- **REQ-INGEST-007:** A reusable GitHub Action step uploads results after a test job, even when tests failed.
