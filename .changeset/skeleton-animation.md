---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

Skeleton: `animation` chooses how it moves: `pulse` (the default, as before), `wave` (a soft band of light, the way of reading, the other way in right-to-left text), `shimmer` (one light for the whole page, fixed to the screen, so every skeleton shows it at the same place), `breathe` (its colour, not its opacity) or `none`. A word the kit does not know pulses. The kit reads `--shapeon-skeleton-duration`, `--shapeon-skeleton-delay` (one shape after the other), `--shapeon-skeleton-angle`, `--shapeon-skeleton-band` and `--shapeon-skeleton-strength`, inherited from any element around. Where less motion is asked for, every kind stands still and the light of `shimmer` is gone.
