/**
 * 3D brochure prop for the Social Studies stop. Browser only (needs THREE and a document).
 * Lazy-load it from the tour on first arrival: `const m = await import('./src/brochure/brochure3d.mjs')`.
 *
 * Draw cost while visible: 3 meshes (front, back, stand) = 3 draw calls, under the 15-draw ceiling.
 * Geometry: 24 triangles total for the paper, plus a box stand. Texture: one 1920x960 canvas
 * (about 7.4 MB RGBA uncompressed). Zero cost until `group.visible` is set true.
 * No DOM overlay: all text is painted into the 3D panel texture.
 */
import { buildFrontGeometry, buildBackGeometry, BROCHURE_SIZE, triangleCount } from './geometry.mjs';
import { layoutPanel, PANEL_PX } from './panels.mjs';
import { PANELS } from './data.mjs';

const PAPER = '#f4ead7';
const INK = '#2b2118';
const ACCENT = '#1f7a72';

/**
 * @param {typeof THREE} THREE  the global THREE (vendor/three.min.js)
 * @param {Document} doc
 * @returns {{group: any, dispose: () => void, stats: object}}
 */
export function createBrochureDisplay(THREE, doc = globalThis.document) {
  const canvas = doc.createElement('canvas');
  canvas.width = PANEL_PX.width * PANELS.length;
  canvas.height = PANEL_PX.height;
  const ctx = canvas.getContext('2d');

  const measure = (text, px, bold) => {
    ctx.font = `${bold ? 'bold ' : ''}${px}px Georgia, "Times New Roman", serif`;
    return ctx.measureText(text).width;
  };

  // Paint the three panels side by side into the atlas.
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const report = [];
  PANELS.forEach((panel, i) => {
    const x0 = i * PANEL_PX.width;
    const layout = layoutPanel(panel.id, { measure });
    report.push({ id: panel.id, px: layout.px, fits: layout.fits, lines: layout.lines.length });
    ctx.strokeStyle = ACCENT;
    ctx.lineWidth = 4;
    ctx.strokeRect(x0 + 6, 6, PANEL_PX.width - 12, PANEL_PX.height - 12);
    ctx.fillStyle = INK;
    ctx.textBaseline = 'alphabetic';
    for (const line of layout.lines) {
      ctx.font = `${line.bold ? 'bold ' : ''}${line.px}px Georgia, "Times New Roman", serif`;
      ctx.fillStyle = line.kind === 'h' ? ACCENT : INK;
      ctx.fillText(line.text, x0 + PANEL_PX.margin, line.y);
    }
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  const group = new THREE.Group();
  group.name = 'brochure-display';
  group.visible = false; // zero cost until the visitor arrives at the stop

  const front = buildFrontGeometry(BROCHURE_SIZE);
  const frontGeom = new THREE.BufferGeometry();
  frontGeom.setAttribute('position', new THREE.Float32BufferAttribute(front.positions, 3));
  frontGeom.setAttribute('uv', new THREE.Float32BufferAttribute(front.uvs, 2));
  frontGeom.setIndex(front.indices);
  frontGeom.computeVertexNormals();
  const frontMat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9, metalness: 0 });
  const frontMesh = new THREE.Mesh(frontGeom, frontMat);
  frontMesh.name = 'brochure-front';

  const back = buildBackGeometry(BROCHURE_SIZE);
  const backGeom = new THREE.BufferGeometry();
  backGeom.setAttribute('position', new THREE.Float32BufferAttribute(back.positions, 3));
  backGeom.setAttribute('uv', new THREE.Float32BufferAttribute(back.uvs, 2));
  backGeom.setIndex(back.indices);
  backGeom.computeVertexNormals();
  const backMat = new THREE.MeshStandardMaterial({ color: PAPER, roughness: 0.9, metalness: 0 });
  const backMesh = new THREE.Mesh(backGeom, backMat);
  backMesh.name = 'brochure-back';

  const standGeom = new THREE.BoxGeometry(0.42, 0.9, 0.08);
  const standMat = new THREE.MeshStandardMaterial({ color: ACCENT, roughness: 0.8, metalness: 0 });
  const standMesh = new THREE.Mesh(standGeom, standMat);
  standMesh.name = 'brochure-stand';
  standMesh.position.set(0, -0.45, -0.05);

  group.add(frontMesh, backMesh, standMesh);

  return {
    group,
    stats: {
      drawCalls: 3,
      triangles: triangleCount(front) + triangleCount(back) + 12,
      textureBytes: canvas.width * canvas.height * 4,
      panels: report,
    },
    dispose() {
      frontGeom.dispose();
      backGeom.dispose();
      standGeom.dispose();
      frontMat.dispose();
      backMat.dispose();
      standMat.dispose();
      texture.dispose();
      group.clear();
    },
  };
}
