import * as T from 'three';
import { VEHICLES } from './fleet.js';
import {
  XS, ZS, roads, nodes, roadWidth, random, terrainY, clamp, mix, crosswalks, CAMERAS, FUEL,
  hasSignal, trafficLight, SPEED_BUMPS, HIGH_CHUNK, HIGH_LANES, highwayToll, highwayCamera, highwayBooths, FARES, FUEL_STOPS, CITY_BOUNDS,
} from './data.js';

const PI = Math.PI;
const TAU = 2 * PI;
const box = new T.BoxGeometry();
const cylinder = new T.CylinderGeometry(.5, .5, 1, 8);
const round = new T.IcosahedronGeometry(.5, 0);
const cone = new T.ConeGeometry(.5, 1, 7);
const ring = new T.TorusGeometry(.5, .055, 5, 24);
const shape = new T.Shape();
shape.moveTo(-.5, .5); shape.lineTo(.5, .5); shape.lineTo(.5, -.33);
for (let i = 0; i <= 8; i++) shape.lineTo(.5 - i / 8, i % 2 ? -.48 : -.34);
shape.lineTo(-.5, .5);
for (const [x, y] of [[0, .12], [-.23, -.07], [.23, -.07], [0, -.19]]) {
  const hole = new T.Path();
  hole.absellipse(x, y, .064, .088, 0, TAU, true);
  shape.holes.push(hole);
}
const flag = new T.ShapeGeometry(shape, 4);
const textures = new Map();
const matte = new T.MeshLambertMaterial();
const flags = new T.MeshLambertMaterial({ side: T.DoubleSide });
const unlit = new T.MeshBasicMaterial();
const rubber = new T.MeshLambertMaterial({ color: 0x171422 });
const steel = new T.MeshLambertMaterial({ color: 0x878b9c });
const glass = new T.MeshLambertMaterial({ color: 0x242b4a });
const chroma = new T.Color();

const groundPlane = new T.PlaneGeometry(1, 1);
groundPlane.rotateX(-PI / 2);
const glowMaterial = new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  vertexShader: `
    varying vec2 vUV;
    varying vec3 vColor;
    void main() {
      vUV = uv;
      vColor = instanceColor;
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
    }`,
  fragmentShader: `
    varying vec2 vUV;
    varying vec3 vColor;
    void main() {
      float d = length(vUV - .5) * 2.;
      gl_FragColor = vec4(vColor, pow(max(0.,1.-d),2.5)*.66);
    }`,
});

function grain(kind) {
  if (textures.has(kind)) return textures.get(kind);
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const ctx = c.getContext('2d');
  const rand = random(8171 + kind.length);
  const tile = ctx.createImageData(128, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
    const i = (y * 128 + x) * 4;
    let v = 242 - rand() * 20 - (rand() < .08 ? 29 : 0);
    if (kind === 'stone') {
      const tx = (x + (y >= 64 ? 32 : 0)) % 64;
      if (tx < 3 || y % 64 < 3) v *= .64;
      v *= .96 + .025 * Math.sin((x >> 6) + (y >> 6) * 2);
    }
    tile.data[i] = tile.data[i + 1] = tile.data[i + 2] = v;
    tile.data[i + 3] = 255;
  }
  ctx.putImageData(tile, 0, 0);
  const tex = new T.CanvasTexture(c);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.colorSpace = T.SRGBColorSpace;
  textures.set(kind, tex);
  return tex;
}

class Surface {
  constructor(material, h) {
    this.material = material;
    this.h = h;
    this.pos = []; this.colors = []; this.uv = []; this.index = [];
  }
  rect(x1, z1, x2, z2, offset, color, stride = 6, tile = 4) {
    const count = Math.ceil((z2 - z1) / stride);
    chroma.set(color);
    for (let row = 0; row <= count; row++) {
      const z = mix(z1, z2, row / count);
      const i = this.pos.length / 3;
      this.pos.push(x1, this.h(z) + offset, z, x2, this.h(z) + offset, z);
      this.uv.push(x1 / tile, z / tile, x2 / tile, z / tile);
      this.colors.push(chroma.r, chroma.g, chroma.b, chroma.r, chroma.g, chroma.b);
      if (row) this.index.push(i - 2, i, i - 1, i - 1, i, i + 1);
    }
  }
  addTo(parent) {
    if (!this.index.length) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2));
    geo.setIndex(this.index);
    geo.computeVertexNormals();
    parent.add(new T.Mesh(geo, this.material));
  }
}

class Batch {
  constructor(parent, height) {
    this.parent = parent; this.height = height; this.groups = new Map(); this.signs = []; this.halos = [];
    this.transform = new T.Object3D();
  }
  put(geo, mat, x, y, z, w, h, d, color, yaw = 0, roll = 0, pitch = 0, absolute = false) {
    const id = geo.id + ',' + mat.id;
    if (!this.groups.has(id)) this.groups.set(id, { geo, mat, items: [] });
    const o = this.transform;
    o.position.set(x, y + (absolute ? 0 : this.height(z)), z);
    o.rotation.set(pitch, yaw, roll, 'YXZ');
    o.scale.set(w, h, d);
    o.updateMatrix();
    this.groups.get(id).items.push([o.matrix.clone(), color]);
  }
  b(...args) { this.put(box, matte, ...args); }
  lit(...args) { this.put(box, unlit, ...args); }
  cyl(...args) { this.put(cylinder, matte, ...args); }
  orb(...args) { this.put(round, matte, ...args); }
  tip(...args) { this.put(cone, matte, ...args); }
  pool(x, z, w, color, y = .024) { this.put(groundPlane, glowMaterial, x, y, z, w, 1, w, color); }
  sign(text, x, y, z, width, height, yaw = 0, fill = '#281737', ink = '#ffdd94', sub = '') {
    this.signs.push({ text, x, y: y + this.height(z), z, width, height, yaw, fill, ink, sub });
  }
  wire(x1, y1, z1, x2, y2, z2, color, radius = .025) {
    y1 += this.height(z1); y2 += this.height(z2);
    const direction = new T.Vector3(x2 - x1, y2 - y1, z2 - z1);
    const o = this.transform;
    o.position.set((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2);
    o.quaternion.setFromUnitVectors(up, direction.clone().normalize());
    o.scale.set(radius, direction.length(), radius);
    o.updateMatrix();
    const id = cylinder.id + ',' + matte.id;
    if (!this.groups.has(id)) this.groups.set(id, { geo: cylinder, mat: matte, items: [] });
    this.groups.get(id).items.push([o.matrix.clone(), color]);
  }
  finish() {
    for (const { geo, mat, items } of this.groups.values()) {
      const mesh = new T.InstancedMesh(geo, mat, items.length);
      items.forEach(([matrix, color], i) => { mesh.setMatrixAt(i, matrix); mesh.setColorAt(i, chroma.set(color)); });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      if (mat === glowMaterial) mesh.renderOrder = 1;
      this.parent.add(mesh);
    }
    if (this.signs.length) this.addSigns();
    if (this.halos.length) this.addHalos();
  }
  addSigns() {
    const columns = 4, cellW = 256, cellH = 96, rows = Math.ceil(this.signs.length / columns);
    const c = Object.assign(document.createElement('canvas'), { width: columns * cellW, height: rows * cellH });
    const ctx = c.getContext('2d');
    const positions = [], uvs = [], indices = [];
    this.signs.forEach((s, i) => {
      const x = i % columns * cellW, y = Math.floor(i / columns) * cellH;
      ctx.fillStyle = s.fill; ctx.fillRect(x, y, cellW, cellH);
      ctx.strokeStyle = s.ink; ctx.globalAlpha = .65; ctx.lineWidth = 3; ctx.strokeRect(x + 6, y + 6, cellW - 12, cellH - 12); ctx.globalAlpha = 1;
      ctx.fillStyle = s.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 33px sans-serif';
      ctx.fillText(s.text, x + cellW / 2, y + (s.sub ? 38 : 49), cellW - 26);
      if (s.sub) { ctx.font = '700 14px monospace'; ctx.fillText(s.sub, x + cellW / 2, y + 68, cellW - 25); }
      const dx = Math.cos(s.yaw) * s.width / 2, dz = -Math.sin(s.yaw) * s.width / 2;
      const bottom = s.y - s.height / 2, top = s.y + s.height / 2;
      positions.push(s.x - dx, bottom, s.z - dz, s.x + dx, bottom, s.z + dz, s.x + dx, top, s.z + dz, s.x - dx, top, s.z - dz);
      const u = (x + 1) / c.width, u2 = (x + cellW - 1) / c.width;
      const v = 1 - (y + cellH - 1) / c.height, v2 = 1 - (y + 1) / c.height;
      uvs.push(u, v, u2, v, u2, v2, u, v2);
      indices.push(4*i, 4*i+1, 4*i+2, 4*i, 4*i+2, 4*i+3);
    });
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 2;
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ map, side: T.DoubleSide }));
    mesh.userData.owned = true;
    this.parent.add(mesh);
  }
  addHalos() {
    const pos = [], size = [], col = [];
    for (const [x, y, z, r, color] of this.halos) {
      pos.push(x, y + this.height(z), z); size.push(r);
      chroma.set(color); col.push(chroma.r, chroma.g, chroma.b);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('radius', new T.Float32BufferAttribute(size, 1));
    geo.setAttribute('tint', new T.Float32BufferAttribute(col, 3));
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { height: { value: 720 } },
      vertexShader: `
        attribute float radius;
        attribute vec3 tint;
        uniform float height;
        varying vec3 vTint;
        void main(){
          vec4 p = modelViewMatrix * vec4(position,1.);
          vTint=tint;
          gl_Position=projectionMatrix*p;
          gl_PointSize=clamp(radius*height / max(1.,-p.z),1.,140.);
        }`,
      fragmentShader: `
        varying vec3 vTint;
        void main(){
          float r=length(gl_PointCoord-.5)*2.;
          float a=exp(-r*r*7.)*smoothstep(1.,.55,r);
          gl_FragColor=vec4(vTint,a*.57);
        }`,
    });
    const points = new T.Points(geo, mat);
    points.userData.owned = true;
    this.parent.add(points);
  }
}
const up = new T.Vector3(0, 1, 0);
const roadMat = new T.MeshLambertMaterial({ map: grain('asphalt'), vertexColors: true });
const stoneMat = new T.MeshLambertMaterial({ map: grain('stone'), vertexColors: true });
const flatMat = new T.MeshLambertMaterial({ vertexColors: true });
const gold = 0xffac42;
const candles = 0xffd278;
const palette = [0x665674, 0x9a5b64, 0x79779a, 0x52797e, 0xaa7762, 0x69507a, 0x7e5869];
const flagsColors = [0xf99539, 0xfb5f7c, 0xa978f2, 0x42c2b0, 0xffca55, 0xe25287];

function nightTexture(highway) {
  const width=1024,height=512;
  const pixels=new Uint8Array(width*height*4);
  const m=new T.Vector3(.29,.34,-.89).normalize();
  const curve=(a,b,x)=>{
    const t=clamp((x-a)/(b-a),0,1);
    return t*t*(3-2*t);
  };
  const hash=(x,y)=>{
    const f=Math.sin(x*127.1+y*311.7)*43758.5453123;
    return f-Math.floor(f);
  };
  for(let row=0;row<height;row++) {
    const p=(1-(row+.5)/height)*PI,y=Math.cos(p),sinP=Math.sin(p);
    const elevation=curve(-.07,.70,y), ground=1-curve(-.18,.026,y);
    const bases=[
      mix(mix(highway?.30:.32,.063,elevation),.125,ground),
      mix(mix(highway?.126:.196,.064,elevation),.092,ground),
      mix(mix(highway?.27:.34,.178,elevation),.205,ground),
    ];
    for(let col=0;col<width;col++) {
      const t=(col+.5)/width*TAU,x=-Math.cos(t)*sinP,z=Math.sin(t)*sinP;
      const u=(t/TAU)*435,v=(row+.5)/height*213;
      const i=Math.floor(u),j=Math.floor(v);
      const seed=hash(i,j);
      let star=0;
      if(y>.03&&seed>.966) {
        const px=hash(i+2.3,j+2.3)*.66+.17,py=hash(i+7.5,j+7.5)*.66+.17;
        star=(1-curve(.025,.22,Math.hypot(u-i-px,v-j-py)))*curve(.03,.19,y);
      }
      const r=Math.hypot(x-m.x,y-m.y,z-m.z);
      const halo=Math.exp(-r*17);
      const moon=1-curve(.033,.037,r);
      const sea=moon>0
        ?Math.exp(-Math.hypot((x-m.x+.009)*3,(y-m.y-.007)*2)*46)
         +Math.exp(-Math.hypot((x-m.x-.013)*3,(y-m.y+.006)*2)*50)
        :0;
      const cloud=Math.sin(x*18+y*19)+Math.sin(z*30-y*31)*.52+Math.sin(x*23-y*52+Math.sin(z*16)*2)*.45;
      const clouds=curve(.55,1.40,cloud)*Math.exp(-Math.abs(y-.115)*25)*.19;
      const index=(row*width+col)*4;
      pixels[index]=255*clamp(mix(mix(bases[0]+star*.67+halo*.29,1-sea*.13,moon),.43,clouds),0,1);
      pixels[index+1]=255*clamp(mix(mix(bases[1]+star*.58+halo*.17,.87-sea*.115,moon),.25,clouds),0,1);
      pixels[index+2]=255*clamp(mix(mix(bases[2]+star*.49+halo*.06,.65-sea*.08,moon),.36,clouds),0,1);
      pixels[index+3]=255;
    }
  }
  const tex=new T.DataTexture(pixels,width,height);
  tex.minFilter=T.LinearFilter;tex.magFilter=T.LinearFilter;tex.wrapS=T.RepeatWrapping;tex.needsUpdate=true;
  return tex;
}
export function buildSky() {
  const mat=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{map:{value:nightTexture(false)}},
    vertexShader:'varying vec2 skyUV; void main(){skyUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader:'varying vec2 skyUV; uniform sampler2D map; void main(){gl_FragColor=texture2D(map,skyUV);}',
  });
  const mesh=new T.Mesh(new T.SphereGeometry(250,28,16),mat);
  const cityTexture=mat.uniforms.map.value;
  let roadTexture;
  mesh.userData.setMode=(mode)=>{
    if(mode==='highway')roadTexture??=nightTexture(true);
    mat.uniforms.map.value=mode==='highway'?roadTexture:cityTexture;
  };
  mesh.frustumCulled=false;mesh.renderOrder=100;
  return mesh;
}

function lamp(b, x, z, direction = 1, short = false) {
  const h = short ? 3.1 : 5.15;
  const arm = short ? .38 : .87;
  b.cyl(x, .17, z, .47, .32, .47, 0x454050);
  b.cyl(x, h / 2, z, .14, h, .14, 0x302638);
  b.b(x + direction * arm / 2, h, z, arm + .18, .12, .12, 0x302638);
  b.b(x + direction * arm, h - .10, z, .43, .24, .41, 0x3d2936);
  b.lit(x + direction * arm, h - .23, z, .31, .16, .32, 0xffca76);
  b.halos.push([x + direction * arm, h - .24, z, 1.8, 0xff9b46]);
  b.pool(x + direction * arm * 1.65, z, short ? 7 : 13, 0xff803a);
}
function planter(b, x, z, length = 2.4, yaw = 0) {
  b.b(x, .28, z, length, .48, .74, 0x7f505f, yaw);
  b.b(x, .53, z, length + .13, .13, .85, 0xcb8a72, yaw);
  for (let i = 0; i < Math.ceil(length * 3); i++) {
    const u = (i / Math.ceil(length * 3) - .46) * length;
    const tx = x + u * Math.cos(yaw), tz = z - u * Math.sin(yaw);
    b.orb(tx, .66, tz, .48, .32, .51, 0x535947);
    b.orb(tx, .82 + (i % 3) * .055, tz, .31, .31, .38, i % 3 ? 0xfc922a : 0xffc040);
    b.orb(tx + .13, .74, tz + .21, .25, .23, .24, 0xf69a30);
  }
}
function tree(b, x, z, s = 1) {
  b.cyl(x, 1.25*s, z, .45*s, 2.5*s, .45*s, 0x604253);
  b.orb(x, 3.10*s, z, 2.94*s, 2.5*s, 2.85*s, 0x466658);
  b.orb(x-.7*s, 3.64*s, z+.35*s, 1.9*s, 1.6*s, 1.9*s, 0x55766a);
  b.orb(x+.61*s, 3.51*s, z-.44*s, 1.8*s, 1.7*s, 1.8*s, 0x466e68);
}
function string(b, x, z, a, d, height, offset = 0, yaw = 0) {
  const n = Math.ceil(d / .95);
  const at = (t) => [x + (a + d*t)*Math.cos(yaw), height - Math.sin(t * PI)*1.16, z - (a+d*t)*Math.sin(yaw)];
  let last = at(0);
  for (let s = 1; s <= 6; s++) { const p = at(s / 6); b.wire(...last, ...p, 0x8a5f68, .036); last = p; }
  for (let i = 0; i < n; i++) {
    const t = (i + .5) / n;
    const [xx, yy, zz] = at(t);
    b.put(flag, flags, xx, yy - .40, zz, .69, .78, 1, flagsColors[(i + offset) % flagsColors.length], yaw, -.15 * Math.cos(t * PI), (i % 3 - 1) * .17);
    if (i % 3 === 0) {
      b.lit(xx, yy + .03, zz, .12, .11, .12, candles);
      b.halos.push([xx, yy+.03, zz, .38, 0xffab58]);
    }
  }
}
function altar(b, x, z, yaw, colliders, size = 1) {
  const local = (u, v) => [x + (u*Math.cos(yaw) + v*Math.sin(yaw))*size, z + (-u*Math.sin(yaw) + v*Math.cos(yaw))*size];
  const part = (fn, u, y, v, w, h, d, color) => {const [xx, zz] = local(u, v); b[fn](xx, y*size, zz, w*size, h*size, d*size, color, yaw);};
  for (let i = 0; i < 3; i++) {
    part('b', 0, .22 + i*.35, -i*.32, 4.35-i*.75, .38, 1.6-i*.25, i%2 ? 0x8d5388 : 0x633968);
    part('b', 0, .44+i*.35, .126-i*.27, 4.1-i*.74, .07, 1.24-i*.17, 0xc55575);
    for (let j = -3+i; j <= 3-i; j++) {
      const v = .58-i*.45;
      part('orb', j*.49, .55+i*.35, v, .43, .25, .33, j%2 ? 0xffa82e : 0xffbd45);
      part('cyl', j*.56+.19, .68+i*.35, v-.47, .085, .29, .085, 0xe4b98d);
      part('lit', j*.56+.19, .85+i*.35, v-.47, .043, .099, .043, candles);
      const [xx, zz] = local(j*.56+.19, v-.47);
      b.halos.push([xx, (.85+i*.35)*size, zz, .42, 0xff9b42]);
    }
  }
  part('b', 0, 1.53, -.96, .73, .79, .08, 0xffb75e);
  part('b', 0, 1.54, -.90, .60, .65, .05, 0x5a3b58);
  const [fx, fz] = local(0, -.86);
  b.sign('✣', fx, 1.54*size, fz, .55*size, .58*size, yaw, '#5c3656', '#ffdb9a');
  part('orb', -.88, 1.27, -.55, .40, .28, .29, 0xffb536);
  part('orb', .88, 1.27, -.55, .40, .28, .29, 0xffa233);
  const [px,pz] = local(0, .6); b.pool(px, pz, 10*size, 0xff662c);
  if (colliders) colliders.push(rect(x, z, 2.15*size, 1.08*size, 2*size));
}
const rect = (x, z, hx, hz, h = 2) => ({ x, z, hx, hz, h });

function arch(b, x, z, w, height, yaw, color, trim) {
  const r = w*.41, yBase = height-r;
  const add = (u, y, v, sx, sy, sz, c, roll=0) => {
    b.b(x+u*Math.cos(yaw)+v*Math.sin(yaw), y, z-u*Math.sin(yaw)+v*Math.cos(yaw), sx, sy, sz, c, yaw, roll);
  };
  for (const side of [-1, 1]) {
    add(side*r, yBase/2, 0, w*.19, yBase, .65, color);
    add(side*r, .24, .018, w*.23, .44, .77, trim);
    add(side*r, yBase, .018, w*.23, .22, .79, trim);
  }
  for (let i = 0; i <= 10; i++) {
    const angle = PI*i/10;
    add(Math.cos(angle)*r, yBase + Math.sin(angle)*r, 0, .58, w*.17, .65, i === 5 ? trim : color, angle - PI/2);
  }
}
function stall(b, x, z, yaw, color, name, rand, colliders) {
  const add = (fn, u, y, v, w, h, d, c, pitch = 0) => b[fn](x + u*Math.cos(yaw) + v*Math.sin(yaw), y, z - u*Math.sin(yaw)+v*Math.cos(yaw), w,h,d,c,yaw,0,pitch);
  add('b', 0, .65, .35, 3.8, .88, 1.09, 0x805062);
  add('b', 0, 1.11, .38, 4.05, .14, 1.2, 0xb67f60);
  for (const side of [-1, 1]) for (const v of [-1.08, 1.08]) add('b', side*1.81, 1.59, v, .135, 2.84, .135, 0x503c51);
  for (let i = 0; i < 8; i++) {
    add('b', (i-3.5)*.555, 3.02, -.03, .562, .075, 2.67, i%2 ? color : 0xd9ab9c, -.11);
    add('b', (i-3.5)*.555, 2.86, 1.30, .56, .26, .065, i%2 ? color : 0xdfb5a9);
  }
  const sx = x + Math.sin(yaw)*1.37, sz = z + Math.cos(yaw)*1.37;
  if (name) b.sign(name, sx, 2.66, sz, 2.54, .39, yaw, '#43283b', '#ffe0a2');
  for (let i=0; i<7; i++) {
    add('b', (i-3)*.46, 1.22, .28, .39, .14, .53, 0x9d6d55);
    for (let j=0;j<3;j++) add('orb', (i-3)*.46 + (rand()-.5)*.24, 1.35+rand()*.1, .25+(rand()-.5)*.4, .24, .24, .24, i%3===0 ? 0xbf5962 : i%3===1 ? 0xfaab36 : 0xc4a852);
  }
  add('lit', 0, 2.48, .84, .23, .24, .26, 0xffc662);
  b.halos.push([sx, 2.5, sz, 1.2, 0xffa13f]); b.pool(x,z+1.4,6,0xf88740);
  if (colliders) colliders.push(rect(x,z,(Math.abs(Math.cos(yaw))*2.05+Math.abs(Math.sin(yaw))*1.18), (Math.abs(Math.sin(yaw))*2.05+Math.abs(Math.cos(yaw))*1.18),3.1));
}

function building(b, x, z, w, d, h, color, yaw, rand, store, colliders, lite = false) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const floor = terrainY(z);
  const local = (u, v) => [x + u*c + v*s, z - u*s + v*c];
  const add = (fn, u, y, v, sx, sy, sz, tint, roll=0, pitch=0) => {
    const [xx, zz] = local(u, v);
    b[fn](xx, floor+y, zz, sx,sy,sz,tint,yaw,roll,pitch,true);
  };
  const trim = chroma.set(color).lerp(new T.Color(0xebac80), .34).getHex();
  const shadow = chroma.set(color).multiplyScalar(.50).getHex();
  add('b',0,(h-3)/2,0,w,h+3,d,color);
  add('b',0,.38,0,w+.15,.8,d+.16,shadow);
  add('b',0,h-.2,0,w+.34,.42,d+.42,trim);
  add('b',0,h+.16,0,w-.2,.29,d-.15,0x3c314b);
  add('b',0,3.28,0,w+.22,.16,d+.21,trim);
  for (const side of [-1,1]) add('b',side*(w/2-.23),h/2,d/2+.06,.41,h,.18,trim);
  const stories = Math.floor((h-2.8)/2.63);
  const n = Math.max(2, Math.floor(w/2.55));
  for (let j=0;j<stories;j++) for (let i=0;i<n;i++) {
    const u=((i+.5)/n-.5)*w, y=4.33+j*2.63;
    const lit = rand()>.35;
    const tint = [0xffbe72,0xe99b74,0xf4cc84,0xbca7dc][Math.floor(rand()*4)];
    add('b',u,y,d/2+.04,1.19,1.61,.15,trim);
    add(lit?'lit':'b',u,y,d/2+.132,.91,1.29,.06,lit?tint:0x30273c);
    add('b',u,y,d/2+.18,.055,1.30,.036,shadow);
    add('b',u,y-.13,d/2+.179,.91,.052,.039,shadow);
    if (!lite && (i+j)%3===0) {
      add('b',u,y-.78,d/2+.40,1.64,.17,.91,trim);
      add('b',u,y-.18,d/2+.82,1.65,.075,.077,0x392739);
      add('b',u,y-.60,d/2+.82,1.65,.063,.066,0x392739);
      for (let k=-3;k<=3;k++) add('b',u+k*.23,y-.43,d/2+.82,.061,.52,.059,0x402638);
      if (lit && j===0) add('orb',u+.53,y-.59,d/2+.52,.43,.31,.43,0xe68e3d);
    }
  }
  for (let i=0;i<Math.max(2,stories+1);i++) {
    const u=w/2+.025, y=2.42+i*2.19;
    for (const v of [-d*.27,d*.27]) {
      add('b',u,y,v,.14,1.29,.97,trim);
      add(i%2?'lit':'b',u+.085,y,v,.05,1.04,.72,i%2?0xd4a779:0x332b49);
    }
  }
  add('b', -w*.27, h+.52, -d*.22, w*.19, 1.13, 1.85, shadow);
  if (w>13) {
    add('cyl', w*.30,h+.68,-d*.28,1.26,1.1,1.26,0x423651);
    add('cyl', w*.3,h+1.27,-d*.28,1.32,.13,1.32,0x6c5170);
  }
  if (store) {
    add('b',0,1.62,d/2+.16,w*.76,2.51,.44,0x472b4f);
    add('lit',-w*.156,1.61,d/2+.39,w*.33,1.82,.035,0xbe845f);
    add('lit',w*.177,1.61,d/2+.39,w*.29,1.82,.035,0xe8b372);
    for (const u of [-.31,-.16,.0,.13,.22,.32]) add('b',u*w,1.61,d/2+.43,.085,1.94,.045,shadow);
    add('b',w*.026,1.26,d/2+.49,w*.075,2.08,.10,0x553453);
    const [sx,sz]=local(0,d/2+.47);
    const signY = floor - terrainY(sz) + 2.89;
    b.sign(store[0],sx,signY,sz,w*.74,.63,yaw,store[1],store[2] || '#fff0ad',store[3] || '');
    for (let i=0;i<12;i++) {
      const aw = w*.77/12;
      add('b',(i-5.5)*aw,2.49,d/2+.87,aw+.012,.077,1.22,i%2?store[4]:0xd6aaa1,0,-.18);
      add('b',(i-5.5)*aw,2.34,d/2+1.46,aw+.012,.24,.07,i%2?store[4]:0xd6aaa1);
    }
    const [px,pz]=local(0,d/2+1.5); b.pool(px,pz,7.1,0xed7739,.20);
  } else {
    add('b',0,1.25,d/2+.065,1.39,2.51,.16,trim);
    add('b',0,1.14,d/2+.177,1.12,2.25,.09,0x482d47);
    add('lit',0,2.79,d/2+.25,.18,.24,.17,0xeaae76);
  }
  colliders.push(rect(x,z,Math.abs(c)*w/2+Math.abs(s)*d/2,Math.abs(c)*d/2+Math.abs(s)*w/2,h));
}

const stores = [
  ['FLORERÍA LUPITA','#562a51','#ffe0a0','CEMPASÚCHIL',0xaa5262],
  ['CAFÉ DE OLLA','#392a53','#f7c884','PAN DULCE',0x7582a9],
  ['PANADERÍA LUNA','#643c44','#ffe6ac','DESDE 1978',0x99526b],
  ['ABARROTES SOL','#4c355a','#ffe0a1','LA ESQUINA',0x61938e],
  ['FONDA ESTELA','#553055','#ffd782','TAMALES Y ATOLE',0xa9657d],
  ['PAPEL Y LUZ','#3f3c63','#ffe1a7','VELAS Y FAROLES',0xa28db5],
];

function cityRoads(root) {
  const base = new Surface(flatMat, terrainY);
  const asphalt = new Surface(roadMat, terrainY);
  const stone = new Surface(stoneMat, terrainY);
  const paint = new Surface(flatMat, terrainY);
  base.rect(-530,-610,CITY_BOUNDS.maxX+3,510,-.075,0x43394d,5,5);
  for (const e of roads) {
    const vertical=e.axis==='z', along=vertical?'z':'x', across=vertical?'x':'z', center=e.a[across];
    const start = e.a[along] + (vertical ? 6.4 : roadWidth('z',e.a.x));
    const end = e.b[along] - (vertical ? 6.4 : roadWidth('z',e.b.x));
    const strip = (surface, l, h, p, q, y, color, tile) => {
      if (vertical) surface.rect(center+l,p,center+h,q,y,color,4,tile);
      else surface.rect(p,center+l,q,center+h,y,color,4,tile);
    };
    strip(asphalt,-e.width,e.width,start,end,.006,vertical&&e.a.x===0?0x36364b:0x3a374d,3);
    for (const s of [-1, 1]) {
      const low = Math.min(s*e.width,s*(e.width+2.4)), high = low+2.4;
      strip(stone,low,high,start,end,.195,0xa28a8d,1.7);
      const curbLow = s > 0 ? low : high-.23;
      strip(asphalt,curbLow,curbLow+.23,start,end,.217,0xcaa29a,1);
      strip(asphalt,curbLow-.04,curbLow+.06,start,end,.10,0x786674,1);
      const edgeLine = s*(e.width-.73);
      strip(paint,edgeLine-.055,edgeLine+.055,start+.35,end-.35,.015,0xa18c95);
    }
    if (vertical && e.a.x===0) {
      for (const s of [-1,1]) strip(paint,s*.14-.045,s*.14+.045,start+.4,end-.4,.025,0xf1ae58);
    } else {
      for (let p=start+2;p<end-2;p+=6) strip(paint,-.064,.064,p,Math.min(end-.5,p+2.3),.022,0xdeba7f);
    }
  }
  for (const n of nodes.values()) {
    const w=roadWidth('z',n.x), d=6.4;
    asphalt.rect(n.x-w,n.z-d,n.x+w,n.z+d,.006,0x39374d,3,3);
    for (const sx of [-1,1]) for (const sz of [-1,1]) {
      const x1=n.x+sx*(w+1.2)-1.2,z1=n.z+sz*(d+1.2)-1.2;
      stone.rect(x1,z1,x1+2.4,z1+2.4,.194,0xa28a8d,2,1.7);
    }
  }
  for (const walk of crosswalks) {
    for(let i=-walk.width+.7;i<walk.width-.4;i+=.83) {
      if (walk.along==='x') paint.rect(walk.x+i-.225,walk.z-1.18,walk.x+i+.225,walk.z+1.18,.027,0xbeb5bb);
      else paint.rect(walk.x-1.18,walk.z+i-.225,walk.x+1.18,walk.z+i+.225,.027,0xbeb5bb);
    }
  }
  for (const pos of [...Object.values(FARES).flatMap(list=>list.flatMap(job=>[job.pickup,job.drop])),...FUEL_STOPS]) {
    const p = roads.reduce((best,e)=>{
      const d = e.axis==='z' ? Math.abs(pos.x-e.a.x)+(pos.z<e.a.z||pos.z>e.b.z?100:0) : Math.abs(pos.z-e.a.z)+(pos.x<e.a.x||pos.x>e.b.x?100:0);
      return !best||d<best.d ? { e,d } : best;
    },null).e;
    const m = FUEL_STOPS.includes(pos)?0x86d3b8:0xc99c68;
    if (p.axis==='z') {
      for (const off of [-1.04,1.04]) paint.rect(pos.x+off-.075,pos.z-4.5,pos.x+off+.075,pos.z+4.5,.030,m);
      for (const off of [-4.5,4.5]) paint.rect(pos.x-1.09,pos.z+off-.07,pos.x+1.09,pos.z+off+.07,.030,m);
    } else {
      for (const off of [-1.02,1.02]) paint.rect(pos.x-4.3,pos.z+off-.075,pos.x+4.3,pos.z+off+.075,.030,m);
      for (const off of [-4.3,4.3]) paint.rect(pos.x+off-.07,pos.z-1.08,pos.x+off+.07,pos.z+1.08,.030,m);
    }
  }
  for (const {x,z,width} of SPEED_BUMPS) {
    paint.rect(x-width,z-.49,x+width,z+.49,.037,0x2c253c);
    for(let u=-width+.07;u<width-.64;u+=1.31)paint.rect(x+u,z-.30,x+u+.66,z+.30,.052,0xd59858);
  }
  base.addTo(root); asphalt.addTo(root); stone.addTo(root); paint.addTo(root);
}

function plaza(b, paving, colliders) {
  paving.rect(9,9,58,54,.20,0xbda096,4,2.7);
  paving.rect(19,14,45,49,.215,0xcb9c97,4,2);
  paving.rect(29,10,33,53,.224,0xdaba99,4,2);
  paving.rect(10,28,57,32,.225,0xdaba99,4,2);
  for (const [x,z] of [[15,16],[15,44],[49,16],[49,44]]) {
    lamp(b,x,z,1,true); tree(b,x+2,z+1,1.07);
    colliders.push(rect(x+2,z+1,.23,.23,4));
  }
  b.cyl(31,.36,30,7.15,.30,7.15,0xaf7b79);
  b.cyl(31,.61,30,6.09,.25,6.09,0x9c6f85);
  b.put(cylinder,unlit,31,.76,30,5.7,.06,5.7,0x6b89a5);
  b.cyl(31,1.02,30,.92,.63,.92,0xc19a8a);
  b.cyl(31,1.34,30,2.45,.22,2.45,0xd0a08a);
  b.put(cylinder,unlit,31,1.47,30,2.25,.039,2.25,0x7a9ccb);
  b.cyl(31,1.85,30,.3,.69,.3,0xb38b91);
  b.lit(31,2.18,30,.13,.18,.13,0xb5dcdb);
  colliders.push(rect(31,30,2.7,2.7,2.2));
  for (const [x,z,y] of [[14,38,PI/2],[14,23,PI/2],[45,42,0],[45,20,0]]) planter(b,x,z,4.5,y);
  altar(b,41,36,-PI/2,colliders,1.35);
  altar(b,18,47,0,colliders,.96);
  arch(b,16,33,8,5.6,PI/2,0xb87862,0xf5b97b);
  b.sign('PLAZA DE LAS FLORES',13.34,4.66,33,4.48,.49,-PI/2,'#53354f','#ffde91');
  for (const z of [18,27,39,49]) string(b,15,z,0,37,5.9,(z+2)%6);
  stall(b,51,33,-PI/2,0xbb6b8f,'ATOLE',random(197),colliders);
}
function market(b, paving, colliders, rand) {
  paving.rect(9,-54,58,-8,.195,0xa78d94,4,1.8);
  const names=['CHOCOLATE','PAPEL PICADO','PAN DE MUERTO','FRUTA','CEMPASÚCHIL','VELAS'];
  for(let i=0;i<6;i++) {
    stall(b,16+i*6.9,-14,0,[0x668bb4,0xb9639c,0xa76361][i%3],names[i],rand,colliders);
    stall(b,16+i*6.9,-42,PI,[0x976ec8,0x5b9992,0xac6b83][i%3],names[(i+2)%6],rand,colliders);
  }
  arch(b,30,-10.4,10,6,0,0xc08b76,0xf6bd84);
  b.sign('MERCADO NOCHEBUENA',30,5.24,-10,6.9,.61,0,'#613252','#ffdb96');
  for (const z of [-50,-39,-32,-24,-13]) string(b,12,z,0,45,5.8,(z+55)%6);
  for (const x of [13,29,48,55]) { lamp(b,x,-28,1,true); planter(b,x,-24,2.5); }
}
function courtyard(b, paving, colliders, rand) {
  paving.rect(14,-114,57,-72,.19,0xa4879d,4,1.8);
  const wall=0xa27f96;
  b.b(31,1.3,-113,34,2.6,.58,wall); colliders.push(rect(31,-113,17,.5,2.6));
  b.b(15,1.3,-93,.65,2.6,36,wall); colliders.push(rect(15,-93,.5,18,2.6));
  for(const z of [-80,-104]) {
    b.b(55,1.3,z,.6,2.6,11,wall);
    colliders.push(rect(55,z,.43,5.5,2.6));
  }
  arch(b,55,-93,10,6,-PI/2,0xb5879a,0xdab1a6);
  b.sign('PATIO DE LAS ÁNIMAS',55.36,5.22,-93,6.6,.58,PI/2,'#512e53','#ffd2aa');
  altar(b,30,-98,PI/2,colliders,2.0);
  altar(b,43,-105,0,colliders,1.2);
  altar(b,43,-79,PI,colliders,1.2);
  building(b,30,-80,12,10,9.2,0x9c739a,PI/2,rand,null,colliders,true);
  b.b(28,11.0,-80,3.9,4.0,3.9,0xb08aab);
  b.b(28,13.11,-80,4.2,.3,4.2,0xdbadbb);
  b.tip(28,14.51,-80,4.3,2.8,4.3,0x744b80);
  b.b(28,16.34,-80,.15,1.2,.15,0xdfaa88);
  b.b(28,16.51,-80,.64,.15,.16,0xdfaa88);
  b.lit(28,11.5,-77.97,1.03,1.4,.06,0xffc089);
  for (const z of [-109,-102,-92,-83,-75]) {
    string(b,17,z,0,38,5.75,(z+111)%6);
    for (const x of [18,50]) {
      b.cyl(x,.29,z,.58,.54,.58,0xa67076);
      b.lit(x,.65,z,.19,.31,.19,0xffce8c);
      b.halos.push([x,.82,z,.59,0xffaa62]); b.pool(x,z,4.7,0xff7b3e,.215);
    }
  }
}
function lookout(b, paving, colliders, rand) {
  paving.rect(9,-180,57,-132,.20,0xaa8d9f,3,1.9);
  const y = 1.12;
  for(const [x,z,w,d] of [[32,-178,46,.48],[55,-155,.5,45],[32,-133,46,.48]]) {
    b.b(x,y/2,z,w,y,d,0xac899e);
    b.b(x,y,z,w+.12,.22,d+.12,0xd3a4a2);
    colliders.push(rect(x,z,w/2,d/2,y));
  }
  for(const z of [-170,-157,-144]) {
    lamp(b,49,z,-1,true); planter(b,51,z,3,PI/2);
    string(b,11,z,0,39,5.6,(z+175)%6);
  }
  for(const x of [24,35])for(const z of [-162,-149]) b.b(x,2.4,z,.42,4.8,.42,0x8c647e);
  for(let i=0;i<9;i++) b.b(23.8+i*1.43,4.78,-155.5,.25,.27,15.7,0x9f698d);
  for(const z of [-162,-149]) b.b(29.4,4.58,z,12.3,.4,.35,0xb78390);
  altar(b,37,-160,-PI/2,colliders,1.5);
  stall(b,19,-148,PI/2,0x8075b7,'MIRADOR',rand,colliders);
  b.sign('MIRADOR DE LA LUNA',9.3,3.1,-163,5.4,.66,-PI/2,'#40345b','#ffe39a');
  for(const [x,z] of [[12,-174],[43,-173],[17,-142]]) tree(b,x,z,.8);
}
function gasStation(b, paving, colliders) {
  paving.rect(-124,9,-73,52,.16,0x918694);
  b.b(-85,4.45,27,17.4,.51,15.1,0x7d7a9e);
  b.b(-85,4.72,27,17.8,.18,15.53,0x8ac3ac);
  for (const x of [-92,-80]) for (const z of [21,33]) {
    b.b(x,2.11,z,.38,4.2,.39,0x704c6b);
    colliders.push(rect(x,z,.28,.28,4.6));
  }
  for(const z of [23.5,29.5]) {
    b.b(-87,.88,z,.75,1.55,1.05,0x71ac9c);
    b.lit(-86.605,1.16,z,.035,.43,.62,0xf4d0a7);
    b.lit(-87,4.16,z,7,.08,.41,0xade8ce);
    b.pool(-84,z,10,0x6aa989,.18);
    colliders.push(rect(-87,z,.44,.58,1.7));
  }
  b.sign('GASOLINERA LA LUNA',-76.3,4.45,27,12.6,.66,PI/2,'#394c59','#c8edc6','SERVICIO NOCTURNO');
  b.b(-75.8,2.02,15,.21,4.02,.22,0x756174);
  b.sign('LA LUNA',-75.8,3.9,15,3.4,1.22,PI/2,'#36535b','#d5ebbd','GASOLINA');
}
function cameraProp(b,x,z,limit,yaw) {
  b.cyl(x,1.82,z,.14,3.62,.14,0x454259);
  b.b(x,3.7,z,.51,.29,.46,0x6f718d,yaw);
  b.lit(x+Math.sin(yaw)*.23,3.70,z+Math.cos(yaw)*.23,.105,.11,.105,0xf09b80,yaw);
  b.sign(String(limit),x+Math.sin(yaw)*.09,2.56,z+Math.cos(yaw)*.09,.62,.62,yaw,'#efe3d0','#9f304e','KM/H');
}

function agave(b,x,z,size) {
  for(let i=0;i<5;i++) {
    const angle=i*TAU/5;
    b.tip(x+.28*size*Math.sin(angle),.54*size,z+.28*size*Math.cos(angle),
      .29*size,1.38*size,.32*size,i%2?0x73968a:0x587f77,angle,0,.62);
  }
}
function fieldBlock(b,paving,colliders,x,z,rand) {
  paving.rect(x+9,z+9,x+57,z+53,.087,0x706254,5,3.5);
  const hub=x===-264&&[0,62,124].includes(z);
  const name=z===0?'VIVERO DEL MAGUEY':z===62?'MOLINO VIEJO':'HACIENDA LOS HORNOS';
  for(let row=0;row<5;row++) {
    const left=x+12+row*8.7;
    paving.rect(left-1.1,z+12,left+1.1,z+(hub?33:50),.106,0x5e5451,7,3);
    for(let zz=z+14;zz<z+(hub?34:49);zz+=6.2)agave(b,left,zz,.62+rand()*.35);
  }
  if(hub) {
    building(b,x+38,z+42,21,12,7.2,0x98775f,0,rand,[name,'#523f48','#ffe0ad','VALLE DEL MAGUEY',0x779174],colliders,true);
    b.cyl(x+19,2.3,z+40,3.8,4.6,3.8,0x88756f);
    b.tip(x+19,5.1,z+40,4.8,1.6,4.8,0x83506c);
    colliders.push(rect(x+19,z+40,1.8,1.8,5));
  } else {
    tree(b,x+50,z+47,1.28);
    b.b(x+36,.54,z+51,33,1,.42,0x9a856e);
    colliders.push(rect(x+36,z+51,16.5,.21,1));
  }
}
function coastBlock(b,paving,colliders,x,z,rand) {
  paving.rect(x+9,z+9,x+57,z+53,.185,0x958491,4,1.8);
  const shore=x===198;
  const landmark=z===0?'FARO DE LA PERLA':z===124?'LONJA DEL PACÍFICO':z===186?'MUELLE SUR':'PASEO DE LA SAL';
  if(shore&&z===0) {
    const cx=x+51,cz=z+30;
    b.cyl(cx,6.9,cz,5.9,13.8,5.9,0xd1b3a0);
    for(const y of [2.7,7.6,11.8])b.cyl(cx,y,cz,6,.95,6,0x92556c);
    b.cyl(cx,14.0,cz,7.2,.55,7.2,0x705778);
    b.put(cylinder,unlit,cx,15.2,cz,4.65,1.95,4.65,0xffc884);
    b.tip(cx,17.4,cz,6.6,2.3,6.6,0x805276);
    b.halos.push([cx,15.3,cz,7.6,0xffb25c]);
    b.sign(landmark,cx,4,cz+3.1,5.4,.79,0,'#4f5367','#f9daa3');
    colliders.push(rect(cx,cz,3,3,17));
    tree(b,x+29,z+28,1.0);
  } else {
    const store=[shore?landmark:'BODEGA DEL PUERTO','#325a65','#f9dda2','PUERTO LA PERLA',0x64aaa4];
    building(b,x+37,z+18,25,11,6.6,0x6d9c9c,0,rand,store,colliders,true);
    building(b,x+31,z+43,22,11,8.3,0xb17b7d,PI,rand,null,colliders,true);
    for(const dx of [17,22,47])for(const dz of [29,34]) {
      b.b(x+dx,.71,z+dz,1.6,1.16,1.15,0x996b58);
      b.b(x+dx,1.32,z+dz,1.61,.09,1.18,0xc89973);
    }
    string(b,x+11,z+34,0,44,5.5,2);
  }
}
function ridgeBlock(b,paving,colliders,x,z,rand) {
  paving.rect(x+9,z+9,x+57,z+53,.12,0x736786,5,2.1);
  const observatory=x===0&&z===-310;
  if(observatory) {
    b.cyl(x+30,2.4,z+31,23,4.8,23,0xaca2bc);
    b.orb(x+30,4.75,z+31,20,14,20,0xc5b3c7);
    b.b(x+30,6.55,z+39.2,2.6,7.9,.6,0x52465e,-.10);
    b.sign('OBSERVATORIO DEL VIENTO',x+31,2.6,z+42.6,12.5,1.05,0,'#443b56','#f5d5a4','SIERRA DEL VIENTO');
    colliders.push(rect(x+30,z+31,9.5,9.5,12));
  } else if(x===132&&z===-310) {
    building(b,x+34,z+36,19,14,7,0x9e857d,0,rand,['REFUGIO DEL PINAR','#52384e','#ffe0a5','SIERRA DEL VIENTO',0x7d6f9c],colliders,true);
  } else {
    const h=3+rand()*4;
    b.orb(x+34,h*.21,z+31,12,h,10,0x625978);
    colliders.push(rect(x+34,z+31,4.3,3.8,h));
  }
  for(const [dx,dz] of [[13,18],[13,42],[47,16],[53,29],[49,47]]) {
    const h=5+rand()*3;
    b.cyl(x+dx,1.04,z+dz,.42,2,.42,0x775961);
    for(let i=0;i<3;i++)b.tip(x+dx,2.7+i*1.25,z+dz,h*(.85-i*.17),h*.61,h*(.78-i*.15),i%2?0x527674:0x456267);
    colliders.push(rect(x+dx,z+dz,.3,.3,h));
  }
}
function shoreline(b) {
  for(let z=-173;z<244;z+=7) {
    b.b(273.8,.52,z,.58,1.04,7.15,0x9b7988);
    if(z%21===0)lamp(b,272.4,z,-1,true);
  }
  for(let i=0;i<13;i++) {
    const z=8+i*17.7, x=286+(i%3)*10;
    b.b(278.5,.05,z,9,.62,3.9,0x77616d);
    b.orb(x,-.47,z,7.3,1.14,2.85,i%2?0x6787a2:0xba7883);
    b.b(x,.35,z,3.07,.77,1.48,0xc2a4a2);
    b.cyl(x,.94,z,.12,2.7,.12,0x96838d);
    if(i%3===0)b.lit(x,2.36,z,.24,.21,.24,0xffb16d);
  }
}
function indexObstacles(colliders) {
  const cells=new Map(), size=32, cell=v=>Math.floor(v/size);
  for(const item of colliders) {
    for(let x=cell(item.x-item.hx);x<=cell(item.x+item.hx);x++)for(let z=cell(item.z-item.hz);z<=cell(item.z+item.hz);z++) {
      const id=x+','+z;
      if(!cells.has(id))cells.set(id,[]);
      cells.get(id).push(item);
    }
  }
  return (p,radius)=>{
    const nearby=new Set();
    for(let x=cell(p.x-radius);x<=cell(p.x+radius);x++)for(let z=cell(p.z-radius);z<=cell(p.z+radius);z++) {
      for(const item of cells.get(x+','+z)??[])nearby.add(item);
    }
    return nearby;
  };
}
function civicSquare(b,paving,colliders) {
  paving.rect(-57,13,-11,53,.20,0xb69a92,4,1.1);
  for(let z=16;z<51;z+=3) {
    paving.rect(-55,z,-13,z+.13,.212,0xcdb698,4,1);
  }
  // The clock tower anchors the west side and gives the avenue a readable skyline.
  for(const [x,w,h] of [[-48,10,10],[-32,18,14]]) {
    b.b(x,h*.5,27,w,h,11,0xb98477);
    b.b(x,h,27,w+.6,.44,11.55,0xe4b497);
    colliders.push(rect(x,27,w*.5,5.5,h));
    for(let j=-1;j<=1;j++){
      const xx=x+j*w*.28;
      b.b(xx,5.7,32.57,1.52,3.7,.24,0x84596d);
      b.lit(xx,5.85,32.72,.9,2.3,.05,0xffbb6e);
    }
  }
  for(const x of [-39,-25]) {
    b.b(x,9.25,27,4.4,18.5,5.2,0xc18b80);
    b.b(x,18.7,27,5,.5,5.8,0xe1b28e);
    b.tip(x,20.5,27,6,3.55,6,0x81485e);
    b.lit(x,16.4,29.65,1.95,1.95,.09,0xffc372);
    b.b(x,16.7,29.74,.13,.86,.05,0x714c67);
    b.b(x+.32,16.4,29.74,.7,.13,.05,0x714c67);
    colliders.push(rect(x,27,2.2,2.6,22));
  }
  b.sign('PLAZA DEL RELOJ',-32,4.9,33.1,7.1,.65,0,'#5f475a','#fce1ad');
  for(let x=-49;x<=-14;x+=7){
    lamp(b,x,44,1,true);planter(b,x,50,3.1);
  }
  string(b,-56,42,0,42,6.2,1);
}
function arrivalPark(b,paving,colliders) {
  paving.rect(11,73,58,114,.20,0xac8f88,4,1.4);
  for(let x=14;x<=54;x+=8){
    paving.rect(x,74,x+.18,114,.212,0xd0ae96,6,1);
    tree(b,x,108,1.2);
    planter(b,x,78,3.1);
  }
  // A raised kiosk behind the cab provides an arrival landmark without occupying the road.
  const x=36,z=91;
  b.cyl(x,.65,z,13,1.3,13,0x967386);
  b.cyl(x,1.39,z,12,.26,12,0xc6a08c);
  for(let i=0;i<8;i++){
    const a=i*PI/4;
    b.cyl(x+5.2*Math.cos(a),3.39,z+5.2*Math.sin(a),.31,3.6,.31,0xb497a9);
  }
  b.tip(x,6.1,z,13,3.4,13,0x995874);
  b.cyl(x,7.95,z,.18,.8,.18,0xffbd74);
  b.pool(x,z,14,0xf3bc71,1.54);
  colliders.push(rect(x,z,4.6,4.6,8.4));
  b.sign('TERMINAL DE LAS FLORES',17,4.4,88,7.3,.86,-PI/2,'#50435f','#ffdd9e','SITIO DE TAXIS');
  for(const v of [78,99,113])string(b,13,v,0,42,5.6,4);
}
export function buildCity(scene) {
  const root = new T.Group(); scene.add(root);
  const colliders = [], blocks = [];
  cityRoads(root);
  const water=new Surface(flatMat,()=>0);
  water.rect(CITY_BOUNDS.maxX+3,-620,740,510,-.83,0x39566f,24,5);
  for(let i=0;i<156;i++) {
    const rr=random(37+i*362),x=278+rr()*132,z=-160+rr()*432;
    water.rect(x,z,x+2+rr()*9,z+.12+rr()*.24,-.80,i%4===0?0x776b89:0x456581);
  }
  water.addTo(root);
  const rand = random(937870);
  const fixtures = new Batch(root, terrainY);
  const paving = new Surface(stoneMat, terrainY);
  shoreline(fixtures);
  for(const z of [18,94,144,207]) {
    fixtures.b(284.3,.41,z,21.2,.71,5.9,0x9b7886);
    for(const x of [277,285,292])for(const dz of [-2.7,2.7]) {
      fixtures.cyl(x,.65,z+dz,.66,3.3,.66,0x795d72);
      fixtures.lit(x,2.29,z+dz,.23,.18,.23,0xf3bf77);
    }
    fixtures.sign('PASEO DEL MAR',272.9,2.8,z,4.9,.66,-PI/2,'#3b5d74','#ffe3ae');
  }
  for (let zi=0;zi<ZS.length-1;zi++) for(let xi=0;xi<XS.length-1;xi++) {
    const x0=XS[xi],x1=XS[xi+1],z0=ZS[zi],z1=ZS[zi+1];
    const block = new T.Group(), b = new Batch(block,terrainY);
    root.add(block);
    blocks.push({ block,x0,x1,z0,z1 });
    if(x0===-66&&z0===0)civicSquare(b,paving,colliders);
    else if(x0===0&&z0===62)arrivalPark(b,paving,colliders);
    else if(x0===0&&z0===0) plaza(b,paving,colliders);
    else if(x0===0&&z0===-62) market(b,paving,colliders,rand);
    else if(x0===0&&z0===-124) courtyard(b,paving,colliders,rand);
    else if(x0===0&&z0===-186) lookout(b,paving,colliders,rand);
    else if(x0===-132&&z0===0) gasStation(b,paving,colliders);
    else if(z0< -186) ridgeBlock(b,paving,colliders,x0,z0,rand);
    else if(x0< -132) fieldBlock(b,paving,colliders,x0,z0,rand);
    else if(x0>=132) coastBlock(b,paving,colliders,x0,z0,rand);
    else {
      paving.rect(x0+roadWidth('z',x0)+2.4,z0+8.8,x1-roadWidth('z',x1)-2.4,z1-8.8,.17,0xa18a95,4,1.4);
      const alley=(x0+x1)/2;
      paving.rect(alley-2.5,z0+8.8,alley+2.5,z1-8.8,.185,0x675b73,4,1.1);
      for(const z of [z0+25,z0+43]) {
        lamp(b,alley-3.25,z,1,true);
        if(zi%2===0)planter(b,alley+3.5,z,2.75,PI/2);
      }
      for (const side of [0,1]) {
        const roadX=side?x1:x0, sign=side?1:-1;
        let along=z0+10.2;
        for(let n=0;n<3;n++) {
          const remaining=z1-9-along;
          const w=Math.min(remaining- (2-n)*10,11+rand()*4.3);
          const d=8+rand()*5.4;
          const x=roadX-sign*(roadWidth('z',roadX)+2.9+d/2);
          const z=along+w/2;
          const store=roadX===0 || (n===1&&rand()<.45)?stores[(zi*3+xi+side+n)%stores.length]:null;
          building(b,x,z,w,d,(n===1?8.4:4.6)+rand()*(n===1?8.9:5.1),palette[(xi*3+zi*5+side+n)%palette.length],sign*PI/2,rand,store,colliders,Math.abs(roadX)>70);
          along+=w+1.5;
        }
      }
      for (let i=0;i<2;i++) {
        const x=(x0+x1)/2+(i-.5)*12, d=7.4+rand()*4.5;
        const northZ=z0+9.8+d/2,southZ=z1-9.8-d/2;
        building(b,x,northZ,9+rand()*2,d,6.0+rand()*4.2,palette[(zi+xi+i)%palette.length],PI,rand,null,colliders,true);
        building(b,x,southZ,9+rand()*2,d,6.0+rand()*4.2,palette[(zi+xi+i+3)%palette.length],0,rand,i===0&&Math.abs(x)<60?stores[(xi+zi)%stores.length]:null,colliders,true);
      }
      tree(b,(x0+x1)/2, (z0+z1)/2,1.1);
      if (Math.abs(x0)<70&&Math.abs(z0)<100) {
        const x = x0+roadWidth('z',x0)+4.4;
        planter(b,x,z0+9.7,2.3,PI/2);
      }
    }
    b.finish();
  }
  for (const x of XS) for (let i=0;i<ZS.length-1;i++) {
    const z=ZS[i], w=roadWidth('z',x);
    if(x!==0&&(Math.abs(x)>132||z< -186||z>=124)) {
      lamp(fixtures,x+w+.47,z+30,-1);
      continue;
    }
    for(const side of [-1,1]) {
      lamp(fixtures,x+side*(w+.47),z+18, -side);
      lamp(fixtures,x+side*(w+.47),z+43, -side);
    }
  }
  for (const z of ZS) for(let i=0;i<XS.length-1;i++) {
    const x = XS[i]+32;
    lamp(fixtures,x,z+6.9, 1);
    if ((i+ZS.indexOf(z))%2===0) lamp(fixtures,x-12,z-6.9,-1);
  }
  for(const [z,h] of [[108,6.7],[76,7.5],[65,8.5],[52,7.6],[24,7.5],[7,8],[ -23,7.6],[-55,8.0],[-130,8.0],[-165,8.0]]) {
    string(fixtures,-12.9,z,0,25.8,h,(z+165)%6);
    for(const side of [-1,1]) fixtures.cyl(side*12.9,h/2,z,.114,h,.114,0x554051);
  }
  for(const [x,z] of [[8.9,81],[-8.9,73],[9,68],[-9,55],[9.35,43],[9.4,35],[-9.35,23],[12.1,10],[9.5,-27],[8.9,-152]]) {
    planter(fixtures,x,z,3.7,PI/2);
  }
  altar(fixtures,11.6,70,-PI/2,colliders,.70);
  CAMERAS.forEach(c => cameraProp(fixtures,c.x+(c.axis==='z'?roadWidth('z',c.x)+.65:0),c.z+(c.axis==='x'?7.1:0),c.limit,0));

  // Silhouettes beyond the drivable district frame the elevated lookout.
  for(const side of [-1,1]) {
    for(let i=0;i<11;i++) {
      const x=side*(350+i*25),z=-355+rand()*160;
      if(side>0&&z> -285)continue;
      fixtures.tip(x,8+rand()*11,z,112+rand()*100,27+rand()*48,70+rand()*90,0x453954);
    }
  }
  for(let i=0;i<18;i++) {
    const x=-240+rand()*480,z=-371-rand()*130;
    fixtures.tip(x,14+rand()*12,z,96+rand()*107,35+rand()*60,85+rand()*106,i%2?0x50405a:0x463951);
  }
  for(let i=0;i<95;i++) {
    const x=(rand()-.5)*380,z=-334-rand()*55;
    const h=1+rand()*5;
    fixtures.b(x,h/2,z,2+rand()*5,h,2+rand()*4,0x56445c);
    if (i%2) fixtures.lit(x,h*.61,z+1.8,.55,.35,.1,i%4===0?0xeb986b:0xb086aa);
  }

  for(const stop of FUEL_STOPS.slice(1)) {
    const x=stop.x+(stop.x>198?-3.8:3.8);
    fixtures.b(x,.61,stop.z,.75,1.22,.70,0x556c6e);
    fixtures.lit(x,1.22,stop.z,.52,.26,.46,0xabe6cf);
    fixtures.sign('GASOLINA',x,2.1,stop.z,2.55,.58,PI/2,'#345b62','#c6f4ce');
    fixtures.pool(x,stop.z,5.6,0x93d2ad);
  }
  const signals = [];
  for (const n of nodes.values()) if (hasSignal(n)) {
    for (const axis of ['x','z']) {
      const x = n.x + (axis==='z' ? roadWidth('z',n.x)+.49 : -roadWidth('z',n.x)-.52);
      const z = n.z + (axis==='z' ? 6.9 : 7.1);
      fixtures.cyl(x,2.29,z,.12,4.55,.12,0x42384e);
      fixtures.b(x,4.17,z,.34,.81,.38,0x34283e);
      signals.push({x:x-(axis==='x'?.195:0),z:z+(axis==='z'?.209:0),y:terrainY(z)+4.22,axis,n});
    }
  }
  const signalsMesh=new T.InstancedMesh(box,unlit,signals.length);
  const o=new T.Object3D();
  signals.forEach(({x,y,z,axis},i)=>{
    o.position.set(x,y,z);
    o.scale.set(axis==='z'?.16:.055,.19,axis==='z'?.055:.16);
    o.updateMatrix();signalsMesh.setMatrixAt(i,o.matrix);
    signalsMesh.setColorAt(i,chroma.set(0xf36670));
  });
  root.add(signalsMesh);
  let signalBeat=-1;
  fixtures.finish();
  paving.addTo(root);

  const closure = new T.Group();
  root.add(closure);
  const cb = new Batch(closure,terrainY);
  for(const z of [-68,-117]) {
    for(let x=-7.4;x<=7.4;x+=2.95) {
      cb.b(x,.66,z,2.70,.83,.55,0xb05f7c);
      for(const u of [-.77,0,.77])cb.b(x+u,.69,z+(z===-68?.30:-.30),.34,.62,.027,0xeab479,0,-.38);
      cb.lit(x,.98,z,.16,.13,.15,0xffa250);
    }
    cb.sign('DESVÍO',0,1.73,z+(z===-68?.37:-.37),2.15,.6,z===-68?0:PI,'#754053','#ffd39a','PROCESIÓN');
  }
  cb.finish(); closure.visible=false;
  return {
    root,colliders,closure,nearby:indexObstacles(colliders),
    update(time,closed,p,range) {
      closure.visible=closed;
      if(p)for(const {block,x0,x1,z0,z1} of blocks) {
        const dx=Math.max(x0-p.x,p.x-x1,0),dz=Math.max(z0-p.z,p.z-z1,0);
        block.visible=dx*dx+dz*dz<range*range;
      }
      const beat=Math.floor(time*4);
      if(beat===signalBeat)return;
      signalBeat=beat;
      signals.forEach(({axis,n},i)=>signalsMesh.setColorAt(i,chroma.set(trafficLight(n,time,axis)?0x82efb1:0xf36670)));
      signalsMesh.instanceColor.needsUpdate=true;
    },
  };
}

const cactus = (b,x,z,scale) => {
  b.cyl(x,1.11*scale,z,.49*scale,2.23*scale,.49*scale,0x53786e);
  for(const s of [-1,1]) {
    b.b(x+s*.41*scale,1.00*scale,z,.72*scale,.26*scale,.27*scale,0x47756a,0, s*.25);
    b.cyl(x+s*.71*scale,1.33*scale,z,.30*scale,.86*scale,.30*scale,0x537c6f);
  }
};
function disposeStatic(root) {
  root.traverse(object => {
    if (object.isInstancedMesh) object.dispose();
    else if (object.geometry) object.geometry.dispose();
    if (object.userData.owned) {
      object.material.map?.dispose();
      object.material.dispose();
    }
  });
}
export function buildHighway(scene) {
  const root = new T.Group(); scene.add(root);
  const chunks = new Map();
  function create(index) {
    const start=-HIGH_CHUNK, end=0;
    const chunk=new T.Group();
    chunk.position.z=-index*HIGH_CHUNK;
    root.add(chunk);
    const b=new Batch(chunk,()=>0), asphalt=new Surface(roadMat,()=>0), paint=new Surface(flatMat,()=>0);
    const rand=random(9108+index*14313);
    asphalt.rect(-360,start,360,end,-.06,0x6c4a5e,20,7);
    asphalt.rect(-12.5,start,12.5,end,.006,0x38354a,12,4);
    for(const s of [-1,1]) {
      paint.rect(s*11.4-.09,start,s*11.4+.09,end,.017,0xe9bb83);
      for(let z=start+3;z<end;z+=4) {
        b.b(s*12.8,.39,z,.115,.77,.18,0x756078);
        b.lit(s*12.8,.76,z,.16,.13,.25,0xd2ac9d);
      }
      b.b(s*12.8,.5,-60,.09,.13,120,0x928090);
      for(let i=0;i<13;i++) {
        const x=s*(15+rand()*41),z=start+rand()*120;
        if(i%3===0)cactus(b,x,z,.65+rand()*.9);
        else b.orb(x,.12,z,1+rand()*2.0,.75+rand()*.51,.67+rand()*1.62,0x765667);
      }
      for(let i=0;i<4;i++) {
        const x=s*(41+rand()*158),z=start+rand()*120,h=9+rand()*30;
        b.tip(x,h*.33,z,35+rand()*60,h,22+rand()*60,i%2?0x5d4159:0x523a56);
        b.b(x,h*.46,z,14+rand()*14,h*.87,11+rand()*15,0x61445e);
      }
    }
    for(const x of [-3.4,3.4]) for(let z=start+2;z<end-1;z+=8) paint.rect(x-.067,z,x+.067,z+3.4,.015,0xe0d1d1);
    const toll = highwayToll(index);
    const obstacles=[];
    if(toll) {
      b.b(0,5.32,-56,25,.56,5.5,0x9c688b);
      b.b(0,5.67,-56,25.2,.16,5.7,0xd99e9c);
      b.sign('CASETA DE LA LUNA',0,5.32,-53.18,9.9,.75,0,'#653454','#ffdfa3','DESPACIO   ·   45 KM/H');
      for(const x of highwayBooths(index)) {
        b.b(x,.85,-55,1.29,1.63,5.76,0xaa6f7e);
        b.b(x,2.03,-55,1.58,.88,3.05,0x977a9d);
        b.lit(x,2.15,-53.45,.96,.54,.057,0xf5ba7e);
        b.b(x,3.67,-55,.36,3.17,.43,0x82627e);
        b.lit(x,5.01,-55,1.36,.09,1.1,0xf9d199);
        b.pool(x,-54,8.6,0xf08d42);
        obstacles.push(rect(x,chunk.position.z-55,.77,2.88,2.6));
      }
      for(const x of HIGH_LANES) b.lit(x,4.89,-53.0,1.28,.19,.12,0x82e5ac);
    }
    if(highwayCamera(index)) cameraProp(b,13.25,-72,110,0);
    for (const z of [-25,-98]) {
      lamp(b,-13.4,z,1);
      if(index%2===0) lamp(b,13.4,z,-1);
    }
    if(index===0) b.sign('CARRETERA 18',15,2.8,-31,5.2,1.68,0,'#3b5360','#d0edcf','MIRADOR   ↑');
    asphalt.addTo(chunk); paint.addTo(chunk); b.finish();
    return { chunk,obstacles };
  }
  return {
    root,
    get colliders() { return [...chunks.values()].flatMap(c => c.obstacles); },
    update(z,range=145) {
      const active=Math.floor(-z/HIGH_CHUNK);
      for(let i=active-1;i<=active+3;i++) if(!chunks.has(i)) chunks.set(i,create(i));
      for(const [i,entry] of chunks) {
        if(i<active-1||i>active+3) {
          root.remove(entry.chunk);
          disposeStatic(entry.chunk);
          chunks.delete(i);
        } else {
          const boundary=-i*HIGH_CHUNK;
          entry.chunk.visible=boundary>=z-range&&boundary-HIGH_CHUNK<=z+15;
        }
      }
    },
    speedLimit(z) {
      const index=Math.floor(-z/HIGH_CHUNK);
      const tollZ=-index*HIGH_CHUNK-55;
      return highwayToll(index)&&Math.abs(tollZ-z)<34?45:110;
    },
  };
}

function decal(text, color, background) {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 80 });
  const ctx = c.getContext('2d');
  ctx.fillStyle = background; ctx.fillRect(0,0,256,80);
  ctx.fillStyle=color; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font='900 54px sans-serif';
  ctx.fillText(text,128,42,243);
  const texture = new T.CanvasTexture(c); texture.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map: texture });
}
function carve(profile, width) {
  const s = new T.Shape();
  profile.forEach(([z,y],i) => i ? s.lineTo(-z,y) : s.moveTo(-z,y));
  s.closePath();
  const geo = new T.ExtrudeGeometry(s,{depth:width,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.065,bevelThickness:.055});
  geo.translate(0,0,-width/2);
  geo.rotateY(PI/2);
  geo.computeVertexNormals();
  return geo;
}
const chassisShape = carve([[-2.21,.49],[-2.16,.87],[-1.87,.97],[-.91,1.02],[1.11,.985],[2.01,.87],[2.14,.72],[2.11,.42],[1.7,.37],[-1.86,.37]],1.82);
const cabinShape = carve([[-.98,.94],[-.71,1.27],[-.33,1.63],[.75,1.63],[1.26,1.34],[1.52,.96]],1.59);
const wheelShape = new T.CylinderGeometry(.337,.337,.226,16);
wheelShape.rotateZ(PI/2);
const hubShape = new T.CylinderGeometry(.183,.183,.016,12); hubShape.rotateZ(PI/2);
function carPanel(root,mat,coords) {
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(coords.flat(),3));
  geo.setIndex([0,1,2,0,2,3]); geo.computeVertexNormals();
  const mesh = new T.Mesh(geo,mat); root.add(mesh); return mesh;
}
const paneMat = new T.MeshLambertMaterial({color:0x302943,side:T.DoubleSide});
const paneLight = new T.MeshLambertMaterial({color:0x50516b,side:T.DoubleSide});
function shadowPlane() {
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:'varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 p; void main(){float r=length((p-.5)*2.);gl_FragColor=vec4(.033,.02,.061,smoothstep(1.,.09,r)*.8);}',
  });
}
const coloredCarMaterials=new Map();
function combineRigidMeshes(root, animatedMaterial) {
  const batches=new Map();
  for(const mesh of root.children) {
    if(!mesh.isMesh)continue;
    const mat=mesh.material;
    const baked=!mat.map&&mat!==animatedMaterial&&!mat.transparent;
    const type=baked?mat.type+','+mat.side:String(mat.id);
    const id=type+','+mesh.renderOrder;
    if(!batches.has(id))batches.set(id,{type,baked,parts:[]});
    batches.get(id).parts.push(mesh);
  }
  for(const {type,baked,parts} of batches.values()) {
    if(parts.length<2)continue;
    const positions=[],normals=[],uvs=[],colors=[];
    for(const mesh of parts) {
      mesh.updateMatrix();
      const geo=mesh.geometry;
      const p=geo.getAttribute('position'),n=geo.getAttribute('normal'),uv=geo.getAttribute('uv');
      const index=geo.getIndex(),count=index?index.count:p.count;
      const transform=new T.Matrix3().getNormalMatrix(mesh.matrix);
      const v=new T.Vector3(), tint=mesh.material.color;
      for(let i=0;i<count;i++) {
        const j=index?index.getX(i):i;
        v.fromBufferAttribute(p,j).applyMatrix4(mesh.matrix);
        positions.push(v.x,v.y,v.z);
        v.fromBufferAttribute(n,j).applyNormalMatrix(transform);
        normals.push(v.x,v.y,v.z);
        uvs.push(uv?uv.getX(j):0,uv?uv.getY(j):0);
        if(baked)colors.push(tint.r,tint.g,tint.b);
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    let material=parts[0].material;
    if(baked) {
      geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      if(!coloredCarMaterials.has(type)) {
        const Material=material.isMeshBasicMaterial?T.MeshBasicMaterial:T.MeshLambertMaterial;
        coloredCarMaterials.set(type,new Material({vertexColors:true,side:material.side}));
      }
      material=coloredCarMaterials.get(type);
    }
    const combined=new T.Mesh(geometry,material);
    combined.renderOrder=parts[0].renderOrder;
    root.remove(...parts);root.add(combined);
  }
}
export function buildTaxi(scene, vehicle=VEHICLES[0]) {
  const root = new T.Group();
  root.scale.set(...vehicle.scale);
  scene.add(root);
  const cabGold = new T.MeshLambertMaterial({color:vehicle.color});
  const cabDark = new T.MeshLambertMaterial({color:vehicle.trim});
  const trim = new T.MeshLambertMaterial({color:0x47314b});
  const white = new T.MeshBasicMaterial({color:0xffe4b1});
  const sign = new T.MeshBasicMaterial({color:0xffc858});
  const lamps = new T.MeshBasicMaterial({color:0xffd4a1});
  const tail = new T.MeshBasicMaterial({color:0xe34d63});
  const flameMat = new T.MeshBasicMaterial({color:0xff832c});
  const flameBlue = new T.MeshBasicMaterial({color:0xb88df9});
  function add(g,m,x,y,z,w=1,h=1,d=1,parent=root) {
    const mesh = new T.Mesh(g,m); mesh.position.set(x,y,z); mesh.scale.set(w,h,d); parent.add(mesh); return mesh;
  }
  const family=vehicle.shape;
  const profiles={
    sedan:[-.29,1.63,.74,1.65,1.40],
    coupe:[-.30,1.54,.37,1.51,1.52],
    hatch:[-.33,1.71,1.05,1.69,1.45],
    wagon:[-.36,1.79,1.53,1.76,1.74],
    retro:[-.34,1.68,.68,1.66,1.41],
    pickup:[-.40,1.66,.43,1.63,.63],
    van:[-.76,1.94,1.63,1.91,1.82],
    rally:[-.31,1.71,1.10,1.68,1.48],
  };
  const [frontRoof,frontHeight,rearRoof,rearHeight,rearBase]=profiles[family];
  const frontBase=family==='van'?-1.24:-1.02;
  const base=1.025;
  const width=family==='van'?1.63:1.54;
  add(chassisShape,cabGold,0,0,0);
  add(carve([[frontBase,base],[frontRoof,frontHeight],[rearRoof,rearHeight],[rearBase,base]],width),cabGold,0,0,0);
  const glassX=width/2+.063;
  const atHeight=(roof,peak,bumper,height)=>mix(bumper,roof,(height-base)/(peak-base));
  const top=Math.min(frontHeight,rearHeight)-.08;
  const low=base+.095;
  for(const side of [-1,1]) {
    const a=atHeight(frontRoof,frontHeight,frontBase,low)+.05;
    const b=atHeight(frontRoof,frontHeight,frontBase,top)+.07;
    const c=atHeight(rearRoof,rearHeight,rearBase,top)-.06;
    const d=atHeight(rearRoof,rearHeight,rearBase,low)-.055;
    const split=mix(b,c,.46);
    carPanel(root,paneLight,[[side*glassX,low,a],[side*glassX,low,split-.085],[side*glassX,top,split-.085],[side*glassX,top,b]]);
    if(family!=='pickup')carPanel(root,paneMat,[[side*glassX,low,split],[side*glassX,low,d],[side*glassX,top,c],[side*glassX,top,split]]);
    add(box,cabDark,side*.923,.46,0,.038,.10,2.73);
    add(box,trim,side*.94,.99,-.92,.28,.16,.24);
    add(box,steel,side*1.08,.995,-.89,.026,.079,.155);
    add(box,trim,side*.965,.808,-.317,.035,.046,.22);
    if(family==='wagon')add(box,trim,side*.54,1.85,.68,.12,.11,1.7);
    if(family==='pickup')add(box,cabGold,side*.81,1.02,1.35,.24,.24,1.37);
  }
  const frontOffset=.07*Math.hypot(1,(frontBase-frontRoof)/(frontHeight-base));
  const rearOffset=.07*Math.hypot(1,(rearBase-rearRoof)/(rearHeight-base));
  const shield=(roof,peak,bumper,offset,mat)=>{
    const z1=atHeight(roof,peak,bumper,low)+offset;
    const z2=atHeight(roof,peak,bumper,top)+offset;
    carPanel(root,mat,[[-width*.433,low,z1],[width*.433,low,z1],[width*.42,top,z2],[-width*.42,top,z2]]);
  };
  shield(frontRoof,frontHeight,frontBase,-frontOffset,paneLight);
  shield(rearRoof,rearHeight,rearBase,rearOffset,paneMat);
  if(family==='pickup')add(box,trim,0,1.015,1.33,1.34,.04,1.33);
  if(family==='coupe'||family==='rally') {
    add(box,trim,0,1.24,1.86,1.68,.08,.37);
    for(const side of [-1,1])add(box,trim,side*.67,1.06,1.86,.10,.34,.11);
  }
  if(family==='retro') {
    add(box,steel,0,.99,-1.26,1.43,.029,.08);
    add(box,steel,0,.96,1.60,1.69,.03,.08);
  }
  if(family==='van') {
    add(box,cabDark,0,.72,-2.11,1.57,.34,.15);
    add(box,white,0,1.94,1.12,1.08,.10,.64);
  }
  add(box,cabDark,0,.965,-1.48,1.22,.028,.69);
  const front = add(box,trim,0,.49,-2.20,1.96,.20,.20); front.rotation.x=-.025;
  add(box,steel,0,.575,-2.305,1.77,.055,.031);
  add(box,trim,0,.735,-2.205,.96,.196,.035);
  add(box,steel,0,.744,-2.226,.77,.037,.016);
  add(box,trim,0,.46,2.124,1.97,.22,.17);
  add(box,steel,0,.556,2.222,1.77,.054,.038);
  add(box,cabDark,0,.91,1.77,1.75,.11,.53);
  add(box,trim,0,.698,2.171,.68,.207,.036);
  add(new T.PlaneGeometry(.62,.195),decal('MX·'+vehicle.badge,'#2a1c32','#e4c49c'),0,.70,2.198);
  for(const s of [-1,1]) {
    add(box,trim,s*.664,.768,-2.203,.396,.25,.058);
    add(box,lamps,s*.664,.779,-2.238,.336,.180,.074);
    add(box,trim,s*.681,.746,2.166,.39,.254,.093);
    add(box,tail,s*.681,.766,2.220,.337,.137,.041);
    add(box,white,s*.681,.675,2.222,.305,.047,.036);
  }
  const boardHeight=Math.max(frontHeight,rearHeight)+.19;
  add(box,trim,0,boardHeight-.15,.16,.92,.11,.45);
  add(box,sign,0,boardHeight,.16,.89,.267,.405);
  const taxiSign = decal('TAXI','#35223d','#ffd783');
  const rear = add(new T.PlaneGeometry(.825,.236),taxiSign,0,boardHeight,.369);
  rear.renderOrder=1;
  const fore = add(new T.PlaneGeometry(.825,.236),taxiSign,0,boardHeight,-.047);
  fore.rotation.y=PI;
  const paint='#'+vehicle.color.toString(16).padStart(6,'0');
  const fleet=decal(vehicle.badge,'#35223d',paint);
  const check = Object.assign(document.createElement('canvas'),{width:256,height:32});
  const ct=check.getContext('2d');
  ct.fillStyle=paint;ct.fillRect(0,0,256,32);
  ct.fillStyle='#38283a';
  for(let x=0;x<16;x++)ct.fillRect(x*16,(x%2)*16,16,16);
  const pat=new T.CanvasTexture(check);pat.colorSpace=T.SRGBColorSpace;
  const checkMat=new T.MeshBasicMaterial({map:pat});
  for(const s of [-1,1]) {
    const side = add(new T.PlaneGeometry(3.73,.133),checkMat,s*.968,.605,0); side.rotation.y=s*PI/2;
    const badge=add(new T.PlaneGeometry(.62,.194),fleet,s*.971,.82,.05); badge.rotation.y=s*PI/2;
  }
  const wheels=[];
  for(const z of [-1.40,1.38]) for(const s of [-1,1]) {
    const pivot=new T.Group(); pivot.position.set(s*.932,.341,z); root.add(pivot);
    const rotor=new T.Group(); pivot.add(rotor);
    add(wheelShape,rubber,0,0,0,1,1,1,rotor);
    add(hubShape,steel,s*.117,0,0,1,1,1,rotor);
    add(box,trim,s*.129,0,0,.015,.288,.054,rotor);
    add(box,trim,s*.129,0,0,.015,.054,.288,rotor);
    combineRigidMeshes(rotor);
    wheels.push({pivot,rotor,front:z<0});
  }
  const flames = new T.Group();
  flames.position.set(-.61,.39,2.2); root.add(flames);
  add(cone,flameMat,0,0,.29,.21,.87,.22,flames).rotation.x=PI/2;
  add(cone,flameBlue,0,0,.13,.136,.46,.155,flames).rotation.x=PI/2;
  const beam=new T.Mesh(groundPlane,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:'varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec2 p;
      void main(){
        float y=p.y;
        float a=abs(p.x-.5)-.105;
        float w=.035+y*.26;
        float b=exp(-pow(a/w,2.)*2.4)*sin(y*3.141593)*(.75-y*.44);
        gl_FragColor=vec4(.99,.65,.37,b*.37);
      }`,
  }));
  beam.renderOrder=2; scene.add(beam);
  const shadow=new T.Mesh(groundPlane,shadowPlane());shadow.renderOrder=1;scene.add(shadow);
  combineRigidMeshes(root,tail);
  return {
    root,
    setVisible(visible) { root.visible=beam.visible=shadow.visible=visible; },
    update(player, mode, time, hide) {
      beam.visible=shadow.visible=mode!=='academic';
      const x=player.x,z=player.z,y=mode==='city'?terrainY(z):0;
      root.position.set(x,y+.057,z);
      const dz=Math.cos(player.yaw)*1.46;
      const pitch=mode==='city'?Math.atan2(terrainY(z-dz)-terrainY(z+dz),2.92):0;
      const roll=clamp(player.steer*player.speed*.003,-.11,.11);
      root.rotation.set(pitch,-player.yaw,roll,'YXZ');
      root.visible=!hide;
      tail.color.setHex(player.braking ? 0xff8885 : 0xd7475e);
      for(const {pivot,rotor,front} of wheels) {
        pivot.rotation.y=front?-player.steer*.40:0;
        rotor.rotation.x=-player.wheel;
      }
      flames.visible=player.boosting;
      flames.scale.setScalar(1+Math.sin(time*82)*.22+Math.cos(time*48)*.11);
      shadow.position.set(x,y+.029,z);
      shadow.scale.set(3.06*vehicle.scale[0],1,5.68*vehicle.scale[2]);shadow.rotation.y=-player.yaw;
      const f=9.4;
      const bx=x+Math.sin(player.yaw)*f,bz=z-Math.cos(player.yaw)*f;
      const farY=mode==='city'?terrainY(bz):0;
      beam.position.set(bx,(y+farY)*.5+.049,bz);
      beam.scale.set(10.8,1,17.5);
      beam.rotation.set(0,-player.yaw,0,'YXZ');
      if(mode==='city')beam.rotation.x=Math.atan2(terrainY(bz+7)-terrainY(bz-7),14)*-Math.cos(player.yaw);
    },
  };
}

export function buildDriver(scene, driver) {
  const root=new T.Group();
  const b=new Batch(root,()=>0);
  const {skin,hair,shirt,pants,style}=driver;
  b.b(0,1.16,0,.5,.56,.30,shirt);
  b.cyl(0,1.48,0,.17,.20,.17,skin);
  b.orb(0,1.70,0,.41,.47,.38,skin);
  b.orb(0,1.86,.03,.45,.31,.41,hair);
  for(const side of [-1,1]) {
    b.b(side*.125,.49,0,.166,.79,.188,pants);
    b.b(side*.125,.095,-.056,.185,.17,.30,0x342639);
    b.b(side*.31,1.10,0,.147,.49,.17,shirt,0,side*.14);
    b.orb(side*.349,.86,-.018,.145,.20,.15,skin);
    b.b(side*.088,1.72,-.177,.055,.03,.025,hair);
  }
  b.b(0,1.598,-.176,.082,.032,.025,0x694357);
  if(style==='cap'||style==='hat') {
    b.cyl(0,1.92,0,.45,.16,.41,shirt);
    b.b(0,1.87,-.14,style==='hat'?.65:.40,.065,style==='hat'?.56:.36,style==='hat'?0xba8d62:shirt);
  }
  if(style==='bun')b.orb(.08,2.03,.125,.31,.26,.27,hair);
  if(style==='braid')b.orb(.12,1.53,.19,.15,.53,.17,hair);
  if(style==='band')b.b(0,1.855,-.165,.39,.07,.09,0xe99b76);
  if(style==='swept')b.orb(-.125,1.90,-.075,.30,.28,.31,hair);
  if(style==='curls')for(let i=0;i<5;i++)b.orb((i-2)*.08,1.92,-.045,.17,.17,.18,hair);
  b.finish();scene.add(root);root.visible=false;
  return root;
}

const trafficSolid = new T.MeshLambertMaterial();
const actorLit = new T.MeshBasicMaterial();
class Instances {
  constructor(scene, geo, mat, capacity) {
    this.mesh = new T.InstancedMesh(geo,mat,capacity);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.mesh.frustumCulled=false;
    this.mesh.count=0;
    scene.add(this.mesh);
    this.o=new T.Object3D();
    this.count=0;
  }
  put(x,y,z,w,h,d,color,yaw=0,roll=0,pitch=0) {
    const i=this.count++;
    this.o.position.set(x,y,z); this.o.rotation.set(pitch,yaw,roll,'YXZ'); this.o.scale.set(w,h,d); this.o.updateMatrix();
    this.mesh.setMatrixAt(i,this.o.matrix);
    this.mesh.setColorAt(i,chroma.set(color));
  }
  flush() {
    this.mesh.count=this.count;
    this.mesh.instanceMatrix.needsUpdate=true;
    if(this.mesh.instanceColor)this.mesh.instanceColor.needsUpdate=true;
    this.count=0;
  }
}
export function buildActors(scene) {
  const lower=new Instances(scene,chassisShape,trafficSolid,60);
  const upper=new Instances(scene,cabinShape,trafficSolid,60);
  const dark=new Instances(scene,box,trafficSolid,490);
  const lights=new Instances(scene,box,actorLit,250);
  const tires=new Instances(scene,wheelShape,rubber,240);
  const heads=new Instances(scene,round,trafficSolid,85);
  const people=new Instances(scene,box,trafficSolid,450);
  function person({x,z,yaw,step=0,appearance,walking=false,passenger=false},mode) {
    const y=(mode==='city'?terrainY(z):0)+.18;
    const [shirt,skin,pants]=appearance;
    const c=Math.cos(yaw), s=Math.sin(yaw);
    const add = (batch,u,j,v,w,h,d,tint,pitch=0,roll=0) => batch.put(x+u*c-v*s,y+j,z+u*s+v*c,w,h,d,tint,-yaw,roll,pitch);
    const bob=walking?Math.sin(step*2)*.045:0;
    add(people,0,1.05+bob,0,.43,.53,.26,shirt);
    add(heads,0,1.50+bob,0,.30,.33,.29,skin);
    add(heads,0,1.60+bob,.038,.32,.21,.29,0x362635);
    const swing=walking?Math.sin(step)*.48:0;
    for(const side of [-1,1]) {
      add(people,side*.111,.48,side*-swing*.24,.151,.69,.16,pants,side*swing);
      add(people,side*.12,.135,side*-swing*.44-.054,.171,.128,.235,0x342636);
      add(people,side*.27,1.01+bob,side*swing*.17,.128,.47,.125,shirt,side*-swing,side*.11);
    }
    if(passenger) {
      add(people,.37,.90,.04,.28,.27,.28,0xb98760);
      for(let i=0;i<3;i++)add(heads,.31+i*.074,1.08,-.01,.16,.17,.16,i===1?0xffc443:0xd77470);
    }
  }
  return {
    update(cars,pedestrians,passenger,p,mode,range) {
      for(const car of cars) {
        if(Math.abs(p.z-car.z)>range||Math.abs(p.x-car.x)>range)continue;
        const { x,z,yaw,color,truck,speed } = car;
        const y=mode==='city'?terrainY(z):0;
        const c=Math.cos(yaw),s=Math.sin(yaw);
        const pt=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
        const add=(batch,u,j,v,w,h,d,tint) => { const [xx,zz]=pt(u,v); batch.put(xx,y+j,zz,w,h,d,tint,-yaw); };
        const length=truck?1.38:1;
        add(lower,0,.065,0,truck?1.35:1,truck?1.33:1,length,color);
        if(truck) {
          add(upper,0,.16,-2.0,1.34,1.35,.67,color);
          add(dark,0,1.71,.65,2.64,2.62,5.2,0x776c87);
          for(const side of [-1,1]) add(dark,side*1.325,1.51,.65,.032,.12,4.91,0xaca1a5);
          add(dark,0,1.91,-2.47,1.84,.40,.62,0x383045);
        } else {
          add(upper,0,.055,0,1,1,1,color);
          add(dark,0,1.36,.235,1.73,.30,1.67,0x36334b);
          add(dark,0,.53,2.13,1.81,.19,.15,0x62536b);
        }
        for(const side of [-1,1]) {
          const w=truck?1.19:.90;
          for(const v of [-1.32,1.38])add(tires,side*w,truck?.44:.36,v*length,truck?1.5:1,truck?1.3:1,truck?1.3:1,0xffffff);
          add(lights,side*w*.73,truck?1.02:.80,-2.24*length,.28,.14,.07,0xffdca4);
          add(lights,side*w*.75,truck?.85:.78,2.22*length,.24,.12,.06,speed<2?0xff8275:0xd64b64);
        }
      }
      for(const ped of pedestrians) if(Math.abs(p.z-ped.z)<range*.56&&Math.abs(p.x-ped.x)<range*.56)person(ped,mode);
      if(passenger) person(passenger,mode);
      [lower,upper,dark,lights,tires,heads,people].forEach(b=>b.flush());
    },
  };
}

export function buildBeacon(scene) {
  const root=new T.Group();scene.add(root);
  const mat=new T.MeshBasicMaterial({color:0xffc354,transparent:true,opacity:.80,depthWrite:false});
  const circle=new T.Mesh(ring,mat);circle.rotation.x=-PI/2;circle.scale.setScalar(4.7);root.add(circle);
  const circle2=new T.Mesh(ring,mat.clone());circle2.rotation.x=-PI/2;root.add(circle2);
  const gem=new T.Mesh(new T.OctahedronGeometry(.47),mat.clone());root.add(gem);
  const pin=new T.Mesh(new T.ConeGeometry(.28,.47,4),mat.clone());pin.rotation.z=PI;pin.position.y=2.05;root.add(pin);
  return {
    update(pos,time,kind,mode) {
      root.visible=Boolean(pos); if(!pos)return;
      const col=kind==='drop'?0x88e7cc:kind==='checkpoint'?0xcca5ff:0xffc354;
      for(const o of [circle,circle2,gem,pin])o.material.color.setHex(col);
      root.position.set(pos.x,(mode==='city'?terrainY(pos.z):0)+.065,pos.z);
      circle2.scale.setScalar(3.1+(time%1.7)*1.19);circle2.material.opacity=.33*(1-(time%1.7)/1.7);
      gem.position.y=2.81+Math.sin(time*3)*.22;pin.position.y=gem.position.y-.65;
      gem.rotation.y=time*.98;
    },
  };
}
