---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

New: Timer, a time that runs: a countdown from `startMs` to `targetMs`, or a stopwatch. `autoStart`, `interval`, `onTick` (React) or `tick` (Vue) with the time in milliseconds and in its parts, `onComplete` or `complete` as the timer shows its end. `controls` adds buttons to start, pause, resume and reset it, named from the texts and shown only while they would do something. It shows minutes and seconds, and hours and days when it can reach them, and names the time for screen readers in the language of the texts ("2 minutes 5 seconds", `uz`: "2 daqiqa 5 soniya", `ru`: "2 минуты 5 секунд"). Changes from the engine: a countdown completes as it shows its end, not a tick later; ticks tell the time on the page (in React they told the one before); a new `startMs` runs the timer only if it ran or `autoStart` is on; Reset stops the timer at its start, also after a countdown ended; times below zero, an interval of zero and an action it does not know no longer break the page. Parts, `useTimer`, and kit styles.
