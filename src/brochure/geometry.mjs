/**
 * Pure geometry for the 3D tri-fold brochure (metres). No THREE import, so node tests can count
 * triangles and check the budget. brochure3d.mjs turns these plain arrays into BufferGeometry.
 *
 * Front face: three panels in reading order (cover, timeline, causes). The middle panel faces the
 * visitor; the two outer panels fold back by `foldAngle` at their hinges, like an open tri-fold.
 * Back face: one plain quad (no text), used for the paper's reverse.
 */

export const BROCHURE_SIZE = Object.freeze({ panelWidth: 0.3, panelHeight: 0.45, foldAngle: 0.35 });

function quad(corners, uv) {
  // corners: 4 [x,y,z] in order bottom-left, bottom-right, top-right, top-left.
  return {
    positions: corners.flat(),
    uvs: uv,
    indices: [0, 1, 2, 0, 2, 3],
  };
}

/** Front panels as an atlas of three equal columns. Returns {positions, uvs, indices, panels}. */
export function buildFrontGeometry(size = BROCHURE_SIZE) {
  const { panelWidth: W, panelHeight: H, foldAngle: a } = size;
  const hw = W / 2;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  // Panel centres: left flap hinged on x=-hw/... Build each panel from its two hinge edges.
  const left = [ // outer left panel, hinged at x = -hw (its right edge), folds back
    [-hw - W * cos, 0, -W * sin],
    [-hw, 0, 0],
    [-hw, H, 0],
    [-hw - W * cos, H, -W * sin],
  ];
  const middle = [
    [-hw, 0, 0],
    [hw, 0, 0],
    [hw, H, 0],
    [-hw, H, 0],
  ];
  const right = [
    [hw, 0, 0],
    [hw + W * cos, 0, -W * sin],
    [hw + W * cos, H, -W * sin],
    [hw, H, 0],
  ];
  const cols = [0, 1 / 3, 2 / 3, 1];
  const uv = (i) => [cols[i], 0, cols[i + 1], 0, cols[i + 1], 1, cols[i], 1];
  const panels = [left, middle, right];
  const positions = [];
  const uvs = [];
  const indices = [];
  panels.forEach((c, i) => {
    const q = quad(c, uv(i));
    const base = positions.length / 3;
    positions.push(...q.positions);
    uvs.push(...q.uvs);
    indices.push(...q.indices.map((k) => k + base));
  });
  return { positions, uvs, indices, panels: 3 };
}

/**
 * Plain back face: the same folded layout as the front, offset 2 mm behind it with reversed winding
 * so it is seen from behind. It carries no text (the paper colour comes from its material).
 */
export function buildBackGeometry(size = BROCHURE_SIZE) {
  const f = buildFrontGeometry(size);
  const positions = f.positions.map((v, i) => (i % 3 === 2 ? v - 0.002 : v));
  const indices = [];
  for (let t = 0; t < f.indices.length; t += 3) indices.push(f.indices[t], f.indices[t + 2], f.indices[t + 1]);
  return { positions, uvs: f.positions.map(() => 0).filter((_, i) => i % 3 === 0).flatMap(() => [0, 0]), indices, panels: 1 };
}

/** Triangle count for a geometry description. */
export function triangleCount(geom) {
  return geom.indices.length / 3;
}
