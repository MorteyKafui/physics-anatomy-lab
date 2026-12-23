# 0063. Heavier apparatus, and the sounds of the bench

- Status: accepted (Mortey, 2026-12-22, in chat, with the redesign plan; merging the pull request
  that adds this record accepts it)
- Date: 2026-12-23
- Builds on: the lab materials board (approved 10 December 2026) and the master
  plan's "Lab sounds"

## Context

The apparatus had real colours but little weight. Worktops were flat brown, shadows were faint or
missing, and a stopwatch or a meter seemed to float. With sound on, the jockey, the lid and the
stirrer made much the same click, water sounded like the swinging bob, and putting the pendulum's
parts on the stand made no sound at all.

## Decision

- **One helper draws every bench**: `packages/apparatus/figures/bench.mjs`. Every figure's build uses
  it for its worktop and its shadows, and so does every figure to come.
  - Wood has a grain that runs with the plank, wanders and parts round a knot. Its cut ends show
    growth rings.
  - A thing on a bench has two shadows: a dark one where it touches and a soft one that falls away
    from the light, longer for a taller thing. The light is the upper left's, as the kit shades.
  - A vessel of water gathers light inside its own shadow. Machined metal has hairlines; the
    calorimeter is polished.
- **The colours are in `packages/ui/src/materials.css`**, with the other materials.
- **A shadow belongs to its part.** `shadowsOf` (`packages/apparatus/src/shadows.ts`) takes away the
  shadow of a part that is not on the bench, and the touch of one that has been lifted.
- **It is all still.** Nothing here is worked out while the lab runs, and nothing moves.
- **Every action on a bench has a sound, or a decision that it has none**: the tables in
  `apps/web/src/app/lab/bench-sounds.ts`. They name every command a bench knows, so a new one does
  not build without a sound. The pendulum's parts sound of what they are made of.
- **Sounds stay synthesised, offline and off until the student turns sound on** (Settings), at the
  volume they choose. No sound carries anything the screen does not also say.

## Consequences

- A new experiment draws its bench with the helper and adds its table of sounds; tests fail without.
- When a figure or its materials change, its loader and the simulations' cards are drawn again
  (`packages/apparatus/scripts/loaders.ts` and `card-pictures.mjs`).
- The drawings are a little larger. The limits on the lab's JavaScript and the offline pack are
  unchanged.
