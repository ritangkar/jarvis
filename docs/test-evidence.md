# Test evidence

Words used: Implemented, Tested successfully, Tested with limitations, Not tested, Failed, Deferred. A simulated phone is not a real phone.

## Run on 28 December 2026 (cloud container, Chromium, Google's Firestore emulator 1.23.0)

| Test | Result | Requirement |
|---|---|---|
| Money, dates, habits, goals: 17 reference cases | Tested successfully | NFR-10 and the areas' sums |
| 600 random runs with two devices, lost answers, repeats and restarts | Tested successfully | NFR-09, FR-SYS-05 |
| Security rules: 80 cases, all 53 record types, owner, other account, signed out | Tested successfully | FR-SYS-02, NFR-03 |
| App store and sync against the emulator with the real rules: 3 cases | Tested successfully | FR-SYS-04, FR-SYS-05, FR-SYS-14 |
| Sign-in answer checks: state, nonce, age, replay | Tested successfully | FR-SYS-01 |
| Laptop lock: 2 hours, sleep, waiting entries | Tested with limitations: simulated clock | FR-SYS-03 |
| Sign-in, set-up, offline, two devices in a browser | Tested with limitations: Google itself is replaced by a stand-in | FR-SYS-01, 02, 04, 05 |
| Install file and opening offline | Tested with limitations: desktop Chromium | FR-SYS-13 |
| Contrast of all text colours in both themes | Tested successfully | NFR-07, FR-SYS-11 |
| Real Google sign-in on Android, iPhone and laptop | Not tested | FR-SYS-01, FR-SYS-13 |
