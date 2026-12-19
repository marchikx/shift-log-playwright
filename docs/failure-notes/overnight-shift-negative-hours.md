# Overnight shift counted as -16 hours

## What broke

The first version computed a shift's length as `end - start`. A night shift from 22:00 to 06:00 was shown as `-16 h`, and it pulled the employee's weekly total down. The overlap check used the same length, so it did not notice that a 22:00–06:00 shift collides with a 05:00 start the next morning.

## How it was found

Two end-to-end tests failed on the first run:

```
Expected substring: "22:00–06:00 · 8 h"
Received string:    "Taras · 2026-12-21 · 22:00–06:00 · -16 hDelete"
```

and `an overnight shift blocks an early shift on the next day` saw no error, because the overlap check never extended the night shift past midnight.

## Fix

A shift whose end is not after its start ends the next day: `d > 0 ? d : d + 24 * 60`. Intervals are measured in minutes from the shift's date, so a night shift reaches into the next day and the overlap check sees it.

## Proof the tests guard it

Reverting the fix makes both tests fail again (2 failed, 11 passed on desktop). Making the overlap check case-sensitive makes `refuses a shift that overlaps one the same person already has` fail.

## Out of scope

Shifts longer than 24 hours, and daylight-saving days, where a 22:00–06:00 night lasts 7 or 9 hours of wall-clock time.
