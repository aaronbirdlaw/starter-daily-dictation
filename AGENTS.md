# Codex Project Instructions

Read `README.md` and `PROJECT_CONTEXT.md` before changing code.

## Product invariants

- Preserve existing user progress across upgrades.
- Keep the localStorage key `starter-dictation-v2` unless a task explicitly requires a migration to a new key.
- When changing stored data, add a backward-compatible migration and tests.
- Use the learner's local calendar date, not UTC, for daily plans.
- A completed word must remain visibly crossed out.
- Completed items must not be discarded when daily quantity settings change.
- Apply the planning rules below for the active book and learner-local date.
- Reset clears learning data and restores a 5-new-word target with a derived 15-word suggested total. Preserve legacy reviewCount=5 for backward compatibility; it no longer caps reviews.

## Engineering rules

- Keep the app usable as a static site with no backend requirement.
- Avoid adding runtime dependencies unless the task clearly needs them.
- Maintain responsive behavior for narrow iPhone-sized screens.
- Preserve accessible labels for audio and interactive controls.
- Treat the embedded word list as product data; do not remove or rename entries casually.
- Keep British English speech (`en-GB`) as the default.

## Verification

- Run `npm test` after logic changes.
- Run a JavaScript syntax check for inline scripts after editing `index.html`.
- Manually verify the Today, Word Bank, Progress/Settings, speech, and Reset flows when UI behavior changes.
- Report what was tested and any browser-dependent behavior.

## Git and deployment

- Use a focused branch for each feature or fix.
- Do not combine unrelated changes.
- Do not deploy to production unless the user explicitly asks.
- The production URL is `https://starter-daily-dictation.pages.dev` on Cloudflare Pages.
- Never clear `starter-dictation-v2` after cloud import; keep the D1 migration backup and verification flow intact.

## Daily planning

- Regular mode reserves the configured new-word target when enough unseen words remain. Fill remaining slots with due first reviews, then other due reviews, oldest due first within each group. The suggested total limits new assignments. Keep completed work even if the resulting total exceeds the suggestion.
- Keep excess reviews at their original dates and show a separate backlog count. Completion is possible with backlog. Continue review explicitly adds up to five words. Merge daily extraReview by maximum, never sum (default zero). Do not refill automatically on completion or sync.
- When beeSprintActive applies, follow the sprint section of PROJECT_CONTEXT.md and tests/bee-sprint.test.cjs. Use the day's total budget and coverage priorities instead of the regular quota and queue. A temporary reduction must preserve completed work and must not advance memory. Keep the saved new-word target for regular mode.
- For scheduling changes, check both modes, the return to regular mode on the exclusive end date, and isolation of other books.
