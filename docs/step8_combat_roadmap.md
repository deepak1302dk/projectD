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

## 8C — Shani: outlast the golem ✅ done

- `src/engine/combat.js` gained a second mode: `mode: 'endure'`. There is
  nothing to catch - the catch key does nothing, and the obstacle clears once
  the player has stayed alive for a set `surviveSeconds` (14s), using the same
  hearts/hit-cooldown system from 8A. A defeat resets the survival clock to
  zero, not just hearts, so there is no partial credit for a failed attempt.
- `src/engine/levels/shani.js`: a Shani-golem and a dice-guardian, placed
  right in the two existing slow zones (one of which already sits on top of
  the black sesame item), so reaching the items means passing close to a
  hazard while it charges.
- **Scope cut from the original plan:** both hazards are stationary, cycling
  in place between vulnerable/charging, rather than patrolling between the
  slow zones - patrol movement can be added later if the stationary version
  feels too easy once played by hand.
- Same lock-the-items-until-cleared pattern as Mangal, reusing `canPickup()`
  and the hearts HUD with no changes needed to either.
- Tests: new `'endure' mode` cases in `src/engine/combat.test.js`, plus
  lock/unlock and defeat/retry cases for Shani in `src/engine/levelManager.test.js`.
  Full suite green (100 tests) and `npm run build` succeeds.

## 8D — Kaal Sarp: walk the coil, don't fight ✅ done

- `src/engine/combat.js` gained a third mode: `mode: 'restraint'` - the
  opposite trigger from the other two. Standing near a coil guardian is
  always safe; the *only* way to get hurt is pressing the catch key next to
  one, which "lashes out" and costs a heart. Clears the same way as 'endure'
  mode - survive `surviveSeconds` (12s) - so the only way to win is to never
  react.
- `src/engine/levels/kaalsarp.js`: three calm coil guardians (teal, gently
  pulsing - no danger color, since they're never actually dangerous) placed
  near the three Samagri items.
- **Scope cut from the original plan:** this uses `combat.js`'s existing
  enemy-position model rather than a literal spiral serpent-path with its own
  tracking shape - the "don't react" rule carries the restraint theme without
  needing new geometry. A real coil path is still possible later if the
  chamber needs more visual presence.
- Same lock-the-items-until-cleared pattern as the other two chambers, and
  the HUD's instructions line and on-screen catch button now adapt per
  chamber too (a bug the user caught while testing Shani: the instructions
  used to always mention SPACE, even where it did nothing or actively hurt).
- Tests: new `'restraint' mode` cases in `src/engine/combat.test.js`, plus
  lock/unlock and lash-out cases for Kaal Sarp in `src/engine/levelManager.test.js`.
  Full suite green (108 tests) and `npm run build` succeeds.

All four chambers now have their obstacle (Peace has none, by design). 8E
(mobile polish and a full cross-chamber playtest) is next.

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
