/**
 * Geometry of the CUBYC cube, redrawn from the fest logo.
 * Everything is drawn in a 0..1 glyph square, then mapped onto a face of an isometric cube of
 * radius 1 centred on (0, 0): pointy top at (0, -1), front corner (the centre) at (0, 0).
 *   left face  (C): glyph (0,0) = upper-left corner, x runs to the centre seam
 *   right face (U): glyph (0,0) = centre, x runs to the upper-right corner
 *   top face       : glyph (0,0) = back corner, x runs to the right corner, y to the left corner
 */
const K = 0.8660254; // cos 30°

export const FACE_MATRIX = {
  left: `matrix(${K} 0.5 0 1 ${-K} -0.5)`,
  right: `matrix(${K} -0.5 0 1 0 0)`,
  top: `matrix(${K} 0.5 ${-K} 0.5 0 -1)`,
} as const;

/** Face counters: the dark cut that turns a white face into its letter. */
export const COUNTER = {
  // a C open toward the seam, as on the logo's left face
  C: "M0.34 0.33 H1.01 V0.74 H0.34 Z",
  // a U slot cut down from the top edge
  U: "M0.36 -0.01 H0.68 V0.7 H0.36 Z",
} as const;

/** Blocky letters for the top tiles, in a 0..1 tile square (evenodd). */
export const LETTER = {
  B: "M0.16 0.16 H0.74 L0.86 0.28 V0.42 L0.78 0.5 L0.86 0.58 V0.72 L0.74 0.84 H0.16 Z M0.38 0.3 H0.64 V0.43 H0.38 Z M0.38 0.57 H0.64 V0.7 H0.38 Z",
  Y: "M0.12 0.16 H0.37 L0.5 0.42 L0.63 0.16 H0.88 L0.62 0.58 V0.86 H0.38 V0.58 Z",
  C: "M0.16 0.16 H0.86 V0.38 H0.4 V0.62 H0.86 V0.84 H0.16 Z",
} as const;

/** Where each top tile sits on the top face (glyph space), and the floating C's lift. */
export const TILE = {
  C2: { x: 0.04, y: 0.04, lift: 0.16 }, // back corner, raised like the logo
  B: { x: 0.04, y: 0.54, lift: 0 }, // left corner
  Y: { x: 0.54, y: 0.54, lift: 0 }, // front corner
} as const;
export const TILE_SIZE = 0.42;

/** Inset that leaves a dark seam between faces. */
export const SEAM = 0.035;
