// Whole-cube rotations and the inverse cube, for the multi-orientation search.
//
// A two-phase solution's length depends on which pair of faces is the UD axis
// (the <U, D, R2, F2, L2, B2> subgroup) and on whether the cube or its inverse
// is solved, so the driver tries 3 axes x {cube, inverse} and keeps the
// shortest solution. A rotation is a proper 3D rotation of the sticker
// positions; the colours are relabelled so the centres read U, R, F, D, L, B
// again, which is the conjugated cube, a valid fromFacelets input. A move on
// a face of the rotated cube is a move on the face it came from (faceMap).
//
// Sticker coordinates (x = right/R, y = up/U, z = front/F), from the facelet
// layout in cube.mjs's header: U:(c-1,1,r-1)  D:(c-1,-1,1-r)  F:(c-1,1-r,1)
// B:(1-c,1-r,-1)  R:(1,1-r,1-c)  L:(-1,1-r,c-1).
import { Cube } from './cube.mjs';

const FACES = 'URFDLB';
const NORM = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
const FACE_OF_NORMAL = { '0,1,0': 'U', '0,-1,0': 'D', '0,0,1': 'F', '0,0,-1': 'B', '1,0,0': 'R', '-1,0,0': 'L' };

function faceletCoord(face, r, c) {
  switch (face) {
    case 'U': return [c - 1, 1, r - 1];
    case 'D': return [c - 1, -1, 1 - r];
    case 'F': return [c - 1, 1 - r, 1];
    case 'B': return [1 - c, 1 - r, -1];
    case 'R': return [1, 1 - r, 1 - c];
    case 'L': return [-1, 1 - r, c - 1];
  }
}

function coordToFacelet(n, p) {
  const face = FACE_OF_NORMAL[n.join(',')];
  const [x, y, z] = p;
  let r, c;
  switch (face) {
    case 'U': r = z + 1; c = x + 1; break;
    case 'D': r = 1 - z; c = x + 1; break;
    case 'F': r = 1 - y; c = x + 1; break;
    case 'B': r = 1 - y; c = 1 - x; break;
    case 'R': r = 1 - y; c = 1 - z; break;
    case 'L': r = 1 - y; c = z + 1; break;
  }
  return 9 * FACES.indexOf(face) + 3 * r + c;
}

/** Build a rotation: rot maps old (x,y,z) -> new. perm[newIdx] = oldIdx;
 *  faceMap[newFace] = oldFace; labelMap[oldColour] = newColour. */
function makeRotation(rot) {
  const perm = new Array(54);
  for (let fi = 0; fi < 6; fi++) {
    const face = FACES[fi];
    const n = NORM[face];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      perm[coordToFacelet(rot(n), rot(faceletCoord(face, r, c)))] = 9 * fi + 3 * r + c;
    }
  }
  const faceMap = {};
  const labelMap = {};
  for (const f of FACES) {
    const nf = FACE_OF_NORMAL[rot(NORM[f]).join(',')];
    faceMap[nf] = f; // a move on new face nf == a move on old face f
    labelMap[f] = nf; // the colour f is renamed to the face its centre moved to
  }
  return { perm, faceMap, labelMap };
}

export const ROTATIONS = {
  UD: makeRotation(([x, y, z]) => [x, y, z]), // new U = old U
  RL: makeRotation(([x, y, z]) => [-y, x, z]), // new U = old R
  FB: makeRotation(([x, y, z]) => [x, z, -y]), // new U = old F
};

/** Rotate a 54-char facelet string, relabelling colours so centres stay U,R,F,D,L,B. */
export function rotateFacelets(s, rot) {
  const out = new Array(54);
  for (let i = 0; i < 54; i++) out[i] = rot.labelMap[s[rot.perm[i]]];
  return out.join('');
}

/** Map solution moves (numbers, face*3+power) from the rotated frame back to the original frame. */
export function unrotateMoves(moves, rot) {
  return moves.map((m) => FACES.indexOf(rot.faceMap[FACES[(m / 3) | 0]]) * 3 + (m % 3));
}

/** The inverse cube's facelet string. */
export function inverseFacelets(s) {
  const c = Cube.fromFacelets(s);
  const inv = new Cube();
  for (let to = 0; to < 8; to++) {
    inv.cp[c.cp[to]] = to;
    inv.co[c.cp[to]] = (3 - c.co[to]) % 3;
  }
  for (let to = 0; to < 12; to++) {
    inv.ep[c.ep[to]] = to;
    inv.eo[c.ep[to]] = c.eo[to];
  }
  return inv.toFacelets();
}

/** Inverse of a move list: reverse the order, invert each power (0<->2, 1 stays). */
export function invertMoves(moves) {
  return moves.slice().reverse().map((m) => ((m / 3) | 0) * 3 + (m % 3 === 1 ? 1 : 2 - (m % 3)));
}
