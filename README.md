# Rubik's Cube solver — make.fun `rubiks-cube-solver-01-run-20261206`

One program answers 10 scrambled 3×3×3 cubes in a single run of at most 60 s:
it reads `/input/<id>/cube.txt` (54-letter facelet string, Kociemba's order)
and writes `/output/<id>/solution.txt` (moves separated by spaces, half-turn
metric). Node 22, no dependencies, nothing installed, no network, no clock:
every budget is a count of search nodes, so two executions write the same bytes.

## Approach

Herbert Kociemba's two-phase algorithm (cubejs 1.3.2, MIT — see `NOTICE`),
searched harder than the house baseline. The baseline (`two-phase 1.0.0` in
the kit) takes the **first** solution of at most 22 moves. This entry:

1. Takes that first ≤22-move solution as a fallback, so every cube always
   gets an answer.
2. Then searches six variants of the same cube and keeps the shortest
   solution found: **3 choices of UD axis** (which pair of faces is the
   `<U, D, R2, F2, L2, B2>` subgroup's axis) × **the cube and its inverse**.
   A two-phase solution's length depends on both, so the variants genuinely
   differ — on the practice set the best variant beats the plain orientation
   on 7 of 10 cubes.
3. Each variant gets a fixed budget of 4,000,000 search nodes
   (`NODES_PER_VARIANT` in `main.ts`); the search keeps looking for shorter
   solutions until the budget is spent, exactly as Cube Explorer does.

The solver itself is optimised without changing what it finds: pruning
tables are built by queue BFS with inlined transitions instead of rescanning
the whole table per depth level through a closure, the slice move table is
precomputed, and the search hoists its tables into locals. Table build
~1.5 s (was ~2.1 s), search ~18% faster — verified to return identical
solution lengths to the kit's `twophase.mjs` on the practice set and on 30
random 16–18-move scrambles × 18 orientations, with every mapped solution
replaying to solved.

Whole-cube rotations (`rotate.mjs`) are proper 3D rotations of the sticker
positions; colours are relabelled so the centres read U, R, F, D, L, B
again (the conjugated cube), and solution moves are mapped back through the
face the rotated face came from. The inverse cube is built at cubie level
(`inverseFacelets`), and its solutions are inverted back (reverse order,
invert each power).

## Files

- `main.ts` — the entry point: fallback + six variants, shortest wins.
- `twophase.mjs` — the two-phase solver (Kociemba/cubejs, optimised; see its header).
- `cube.mjs` — the cubie model (kit's, unchanged).
- `rotate.mjs` — whole-cube rotations and the inverse cube.
- `LICENSE`, `NOTICE` — MIT licence and upstream attribution.

## Results (practice set, kit's scorer)

| solver | mean length | score / 1,000,000 | wall (this machine) |
| --- | --- | --- | --- |
| house baseline, first ≤22 | 21.7 | 585,405 | ~1.9 s |
| this entry, 6 variants × 4M nodes | **19.1** | **700,906** | ~16 s |
| same, 6 variants × 10M nodes | 19.0 | 711,462 | ~35 s |

The 4M-node budget is the shipped one: it scores exactly the same as 5M
on the practice set (700,906) in ~20% less wall time, and the 10M budget
gains only ~10k points for twice the wall time. The run must stay well
inside the 60 s wall on a slower sandbox machine. Per-instance practice lengths:
19, 20, 20, 19, 19, 19, 20, 19, 20, 16 (pars 16, 14, 15, 14, 16, 14, 16,
15, 15, 15). Score formula per instance: 200 + 800·min(1, par/moves)².

## Run locally

```sh
mkdir -p out
MAKEFUN_INPUT_DIR=../kit/rubiks-cube-solver-01-run-20261206-kit/practice/input \
MAKEFUN_OUTPUT_DIR=out node main.ts
```

Grade exactly as the server will (from the kit directory):

```sh
node cli/makefun.mjs grade-local --kit . --bot /path/to/this/repo
```

## Determinism and limits

- No clock reads, no randomness, no environment reads for variation; the
  only input is the ten `cube.txt` files. Two runs are byte-identical.
- Repository is ~35 KB, far under the 1 MiB cap; everything the program
  runs is in the repository (tables are generated at start-up, not shipped).
- A variant that throws, a cube that parses to nothing, or a search that
  finds nothing never loses the fallback answer; the worst case for an
  instance is an empty (valid, 0-point) solution file.
