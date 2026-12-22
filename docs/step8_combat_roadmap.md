# Step 8 — Combat & Obstacle Layer

Adds a real combat/obstacle challenge to each chamber, so items are fought for
instead of just picked up. Builds on `Aja_Doshanirvarana_Story_and_Combat_Plan.docx`
(Dec 2026), which set the story and the challenge type for each chamber:

| Chamber | Challenge type | What it means to play |
|---|---|---|
| Mangal | Timing | Catch the blood-demons - don't strike them while they're charging |
| Shani | Endurance | Outlast the Shani-golem - survive, don't out-damage it |
| Kaal Sarp | Restraint | Walk the coil calmly - fighting back makes it worse |
| Peace | None | Stays exactly as it is today, by design |

Decisions already made for this step: full real-time combat (free movement,
live health, not simplified timing-prompts only); the player can genuinely lose
and must retry an obstacle on defeat; Mangal is being built first as the
complete pilot slice.

## 8A — Shared combat framework ✅ done

`src/engine/combat.js`: a reusable `createCombatEncounter()` - enemy health,
hit detection by distance (matches the game's existing collision style, no
physics engine added), a hearts system, a hit-cooldown so one hazard can't
drain several hearts in one instant, and a `reset()` for retrying an obstacle
from scratch. Levels opt in with a `combat` block in their level file; a level
with none keeps behaving exactly as before.

## 8B — Mangal: catch the blood-demons ✅ done

- Two blood-demon enemies added to `src/engine/levels/mangal.js`, each
  cycling between **vulnerable** (dim, safe to catch) and **charging**
  (bright, dangerous) on a timer, offset so they're never both vulnerable
  together.
- New catch input: SPACE on keyboard, a new on-screen catch button on phone
  (`src/engine/player.js`, `src/ui/touchControls.js`, `src/ui/hud.js`).
- `src/engine/ritual.js` now takes an optional `canPickup()` gate - Mangal's
  Samagri items stay locked until both demons are caught.
- Losing all 3 hearts sends the player back to the chamber's start and resets
  the obstacle (hearts and both demons) - `src/engine/levelManager.js`.
- HUD shows hearts (❤️/🖤) during a chamber with a combat obstacle, and a
  prompt line that reacts to it ("Catch the blood-demons...", "It's
  charging - step back...").
- Tests: `src/engine/combat.test.js` (the framework in isolation) plus new
  cases in `src/engine/levelManager.test.js` and `src/engine/levels/levels.test.js`
  covering the lock/unlock and the defeat/retry flow. Full suite green
  (93 tests) and `npm run build` succeeds.

## 8C — Shani: outlast the golem (next)

- An armored Shani-golem that cannot be hurt by catching/attacking - the only
  way through is to survive its attacks for a set duration (using the
  existing hearts/hit-cooldown system from 8A) without it ever "dying".
  Combine with the existing slow zones so standing still to wait it out has a
  real cost.
- Spinning-dice guardians as a secondary, lighter hazard patrolling between
  the slow zones.
- Same lock-the-items-until-cleared pattern as Mangal.

## 8D — Kaal Sarp: walk the coil, don't fight (next)

- The one chamber with *no* combat by design - the obstacle is a spiral
  serpent-path where *attacking* a guardian (or straying from the path) tightens
  the coil / spawns more, so the only way through is to stay calm and keep
  moving. Needs a new "path/coil" tracking shape rather than `combat.js`'s
  enemy model - likely its own small module (`src/engine/restraint.js` or
  similar) reusing the hearts/lock pattern from 8A without reusing "catch"
  input at all.

## 8E — Mobile polish & full QA pass (next)

- Confirm the new catch button and hearts HUD look right on a real phone
  screen (not just desktop), same way the original touch-control pass was
  verified.
- Playtest every chamber back-to-back once 8C and 8D are in, checking the
  pacing of "how hard is each obstacle" feels fair across all four chambers.
- Update `Project_Notes_Everything_Asked_and_Answered.docx`'s open items list
  (store-link/UTM items are unrelated to this step and stay as they were).

## Open decisions carried over (unchanged since the story/combat plan doc)

- Whether to include Dhaiya in the Shani dosha rule, whether Mars in house 2
  should count for Mangal, and how to treat a planet very close to the
  Rahu-Ketu line for Kaal Sarp - none of this affects Step 8's gameplay, only
  which chambers a given birth chart plays.
- Whether a jyotishi should review the mythological retellings before they go
  into any in-game dialogue text (no dialogue/story text has been added to
  the game yet - Step 8 so far is mechanics only, no narration).
