# shift-log-playwright

[![e2e](https://github.com/marchikx/shift-log-playwright/actions/workflows/e2e.yml/badge.svg)](https://github.com/marchikx/shift-log-playwright/actions/workflows/e2e.yml)

A Playwright + TypeScript end-to-end suite for a small shift-logging web app (employees, shifts, hours per person). The app is deliberately small; the point is the tests: what they check, how they found a real bug, and how to see that they would catch it again.

## What the suite checks

13 tests, each run on two projects: desktop Chromium and a Pixel 7 phone viewport (26 runs, about 45 s locally).

| Area | Tests |
|---|---|
| Happy path | add a shift, see it in the list and in the hours report; focus returns to the first field |
| Validation | missing fields refused and input kept; start = end refused |
| Business rules | overnight shift 22:00–06:00 counts 8 h; overlapping shift for the same person refused (case-insensitive name); a night shift blocks an early start the next day; back-to-back shifts and other people allowed |
| State | shifts survive a reload; delete updates totals; corrupted saved state does not break the page |
| Accessibility | no axe-core violations on the empty page and after an error; the whole form works by keyboard alone; inputs and buttons are at least 44 px high |

Locators are roles and labels (`getByRole`, `getByLabel`) behind a small page object, so a test reads as a user story and survives markup changes.

## A bug the tests found

The first version showed a 22:00–06:00 shift as **-16 h** and let a 05:00 shift the next morning overlap it. Two tests failed on the first run; the fix and the reasoning are in [docs/failure-notes/overnight-shift-negative-hours.md](docs/failure-notes/overnight-shift-negative-hours.md).

## Do the tests bite?

Two mutations, run by hand:

| Mutation | Result |
|---|---|
| Revert the overnight fix (`return d`) | 2 tests fail |
| Compare names case-sensitively in the overlap check | 1 test fails |

## Run it

```bash
npm ci
npx playwright install chromium
npm run verify        # typecheck + all tests
npx playwright test --project=mobile-pixel   # phone viewport only
npx playwright show-report                   # after a run with the html reporter
```

CI runs the same `npm run verify` on every push and uploads the HTML report when a test fails.

## How it was built

Written with Claude Code; I set the cases, read every test and ran each mutation myself. The app has no dependencies: `app/` is plain HTML, CSS and JS, served by `server.mjs` through Playwright's `webServer`.

## License

MIT
