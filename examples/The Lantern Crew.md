---
tags: [crew, forged-in-the-dark]
---

# The Lantern Crew

*Smugglers of the canal district · Tier 1 · Hold: weak*
<!-- An example sheet for clocks (type: clock): progress clocks, threats and countdowns,
     in the style of Forged in the Dark games. Click a segment to fill up to it,
     click the last filled one to empty it. -->

## Current score

```ttrpgsk-counters
label: The salt barge job
layout: horizontal
plan: { label: Get the manifest, type: clock, max: 4, value: 1 }
heist: { label: Unload the cargo, type: clock, max: 6, value: 2 }
alarm: { label: Harbour watch, type: clock, max: 4, value: 0, color: red }
escape: { label: Out before dawn, type: clock, max: 8, value: 3, color: orange }
```

## Crew

> [!ttrpgsk-columns|plain]
> ```ttrpgsk-counters
> label: Crew
> rep: { label: Reputation, type: clock, max: 12, value: 5, color: green }
> heat: { label: Heat, type: track, max: 9, value: 3, reset: { on: downtime, to: min } }
> wanted: { label: Wanted level, value: 0, max: 4 }
> coin: { label: Coin, value: 2 }
> ```
> ```ttrpgsk-counters
> label: Long-term projects
> boat: { label: Repair the old barge, type: clock, max: 8, value: 6, color: green }
> contact: { label: Win over the dockmaster, type: clock, max: 6, value: 0 }
> ```

## Factions

```ttrpgsk-counters
layout: horizontal
guild: { label: Ferrymen's Guild, type: clock, max: 6, value: 4, color: purple }
gang: { label: The Grey Hooks, type: clock, max: 8, value: 2, color: red }
watch: { label: Canal Watch, type: clock, max: 4, value: 1, color: "#3b82f6" }
```

## Edge cases

Clocks of every size, to test clicking on thin segments and the fallback to a number.

```ttrpgsk-counters
layout: horizontal
one: { label: One segment, type: clock, max: 1, value: 0 }
three: { label: Three, type: clock, max: 3, value: 3 }
twelve: { label: Twelve, type: clock, max: 12, value: 7 }
# Without max, or with more than 12 segments: shown as a plain number
nomax: { label: No max, type: clock, value: 2 }
toomany: { label: 24 segments, type: clock, max: 24, value: 10 }
```

```ttrpgsk-counters
label: Countdown (Reset… → scene empties it)
doom: { label: The bridge collapses, type: clock, max: 6, value: 4, color: red, reset: { on: scene, to: min } }
```
