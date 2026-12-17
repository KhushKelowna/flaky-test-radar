# Flaky score

The score answers: how likely is this test to give a different result with no code change?

- **REQ-SCORE-001:** Only `passed` and `failed` results count. `skipped` results are ignored.
- **REQ-SCORE-002:** A test needs at least 5 counted results in the window before it gets a score. Below that it shows "Not enough data".
- **REQ-SCORE-003:** The window is the last 30 days of runs on any branch.
- **REQ-SCORE-004:** For each commit with 2 or more results for the test, the commit is a flip if it has both a pass and a fail.
- **REQ-SCORE-005:** Flip rate = flipped commits / commits with 2 or more results.
- **REQ-SCORE-006:** Results from the last 7 days weigh twice as much as older results, so fixed tests fall off the list quickly.
- **REQ-SCORE-007:** The score is shown as a percentage from 0 to 100, rounded to a whole number.
- **REQ-SCORE-008:** A test with a score of 10 or more is labelled **Flaky**. 1 to 9 is **Watch**. 0 is **Stable**.

Open question: should a test that always fails on one commit and always passes on the next
count as flaky? Current answer: no, that is a real regression and fix.
