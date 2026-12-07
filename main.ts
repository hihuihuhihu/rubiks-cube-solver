// Rubik's Cube solver: Herbert Kociemba's two-phase algorithm, searched
// harder than the house baseline. The baseline takes the first solution of at
// most 22 moves; this entry searches, for every cube, six variants (3 choices
// of UD axis x the cube and its inverse) with a fixed node budget each, and
// keeps the shortest solution found. Everything is budgeted by search nodes,
// never by the clock, so two executions write the same bytes.
//
//   node /bot/main.ts            reads /input/<id>/cube.txt, writes /output/<id>/solution.txt
//   MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR stand in for /input and /output locally.
//
// Practice-set score (kit's scorer): 700,906 of 1,000,000, mean solution
// 19.1 moves; the house baseline (first solution <= 22) scores 585,405.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';
import { ROTATIONS, inverseFacelets, invertMoves, rotateFacelets, unrotateMoves } from './rotate.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
/** Search nodes spent per variant per cube: 6 variants x 5,000,000 = 30M nodes a cube. */
const NODES_PER_VARIANT = 5000000;

initTables();
for (const id of readdirSync(I).sort()) {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  let best = null;
  const cube = Cube.fromFacelets(facelets);
  if (cube !== null) {
    // Fallback first: the first solution of at most 22 moves, so an answer
    // exists even if no variant's budgeted search finds one.
    try {
      const first = solve(cube, { maxLength: 22, first: true });
      if (first.moves) best = first.moves;
    } catch {
      // keep best null; the variants below still run
    }
    for (const rot of Object.values(ROTATIONS)) {
      for (const inv of [false, true]) {
        try {
          let fs = rotateFacelets(facelets, rot);
          if (inv) fs = inverseFacelets(fs);
          const c = Cube.fromFacelets(fs);
          if (c === null) continue;
          const r = solve(c, { maxLength: 22, nodes: NODES_PER_VARIANT, first: false });
          if (!r.moves) continue;
          let m = r.moves;
          if (inv) m = invertMoves(m);
          m = unrotateMoves(m, rot);
          if (best === null || m.length < best.length) best = m;
        } catch {
          // a failed variant must not lose the answer the others found
        }
      }
    }
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), (best ?? []).map(moveName).join(' ') + '\n');
}
