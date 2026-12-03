import * as T from 'three';

/**
 * Headless screen-space audit for the remaster.
 *
 * A view is judged from the camera the game actually ships for it, at a desktop
 * aspect ratio. Nothing here needs a GPU, so a pass means the geometry is right
 * rather than that one build happened to look right.
 *
 * Two things are measured per mesh:
 *
 *   coverage  how much of the viewport the mesh actually occupies. Triangles are
 *             clipped at the near plane, projected and rasterised into a depth
 *             buffer, so a wall behind a bed is not counted as covering the view.
 *             Instanced draws are rasterised instance by instance.
 *   near      the distance from the eye to the mesh's nearest surface.
 *
 * Everything else - faces, materials, contact shadows, prop density - is a property
 * of the room, so it is measured over the meshes the view can see.
 */

/** Viewport presets the owner ships to. */
export const VIEWPORTS=[
  {name:'1366x768',width:1366,height:768},
  {name:'1920x1080',width:1920,height:1080},
];

/** The bar, in one place, so the runner and the report cannot drift apart. */
export const BAR={
  nearLimit:1.0,      // no opaque mesh within a metre of the eye
  coverLimit:0.15,    // and none over 15% of the viewport
  propsPerM2:1.2,     // modelled props per square metre of floor
  sampleStep:3,       // pixels per coverage cell
};

/** A camera pose plus the room it frames. */
export function cameraFor(view){
  const width=view.width??view.viewport?.width??1366;
  const height=view.height??view.viewport?.height??768;
  const camera=new T.PerspectiveCamera(view.fov,width/height,view.near??0.05,view.far??400);
  camera.position.set(...view.position);
  camera.up.set(0,1,0);
  camera.lookAt(new T.Vector3(...view.target));
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix();
  return camera;
}

/** World-space AABB of a mesh, following both its matrix and any instancing. */
function meshBox(mesh){
  const box=new T.Box3();
  if(mesh.isInstancedMesh){
    mesh.geometry.computeBoundingBox();
    const local=mesh.geometry.boundingBox;
    if(!local)return box;
    box.makeEmpty();
    const matrix=new T.Matrix4();
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,matrix);
      const world=new T.Matrix4().multiplyMatrices(mesh.matrixWorld,matrix);
      box.union(local.clone().applyMatrix4(world));
    }
    return box;
  }
  return box.setFromObject(mesh);
}

/** Every opaque, visible mesh under `root`, with its world matrix and AABB. */
export function collectMeshes(root){
  const meshes=[];
  root.updateMatrixWorld(true);
  root.traverse(object=>{
    if(!(object.isMesh||object.isInstancedMesh))return;
    if(object.isPoints||object.isSprite||object.isLine)return;
    if(!object.visible)return;
    if(object.isInstancedMesh&&object.count===0)return;
    const materials=(Array.isArray(object.material)?object.material:[object.material]).filter(Boolean);
    if(!materials.length)return;
    if(materials.every(material=>material.visible===false))return;
    if(materials.every(material=>material.opacity===0))return;
    const box=meshBox(object);
    if(box.isEmpty())return;
    meshes.push({mesh:object,materials,box,material:materials[0]});
  });
  return meshes;
}

/** The meshes a view can see: those whose bounds reach into the frustum. */
export function visibleMeshes(meshes,camera,{far=90}={}){
  const frustum=new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const eye=camera.getWorldPosition(new T.Vector3());
  return meshes.filter(entry=>{
    if(nearestDistance(entry.box,eye)>far)return false;
    return frustum.intersectsBox(entry.box);
  });
}

/**
 * Distance from the eye to the nearest *surface* of a mesh.
 *
 * The union AABB of an instanced batch spans the whole district, so it always contains
 * the eye and would report every petal scattering as "in the camera's face". Instead the
 * eye is pushed into each instance's local space and measured against the geometry's own
 * bounding box, which is tight per prop.
 */
export function nearestSurface(entry,eye){
  const mesh=entry.mesh;
  const geometry=mesh.geometry;
  // A merged static mesh (one flight of festoons merged across the street) has a
  // geometry box that spans everything it contains, so the eye sits "inside" it while
  // being metres from any actual strand. Measure the real vertices instead.
  if(!mesh.isInstancedMesh){
    const position=geometry.getAttribute?.('position');
    if(position&&position.count>0){
      const stride=Math.max(1,Math.floor(position.count/4000));
      const point=new T.Vector3();
      let best=Infinity;
      for(let i=0;i<position.count;i+=stride){
        point.set(position.getX(i),position.getY(i),position.getZ(i)).applyMatrix4(mesh.matrixWorld);
        const d=point.distanceToSquared(eye);
        if(d<best)best=d;
      }
      return Math.sqrt(best);
    }
  }
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const local=geometry.boundingBox;
  if(!local)return entry.box.isEmpty()?Infinity:nearestDistance(entry.box,eye);
  const own=new T.Matrix4();
  const instances=mesh.isInstancedMesh?mesh.count:1;
  let best=Infinity;
  const p=new T.Vector3();
  for(let i=0;i<instances;i++){
    if(mesh.isInstancedMesh){mesh.getMatrixAt(i,own);own.premultiply(mesh.matrixWorld);}
    else own.copy(mesh.matrixWorld);
    p.copy(eye).applyMatrix4(new T.Matrix4().copy(own).invert());
    const dx=Math.max(local.min.x-p.x,0,p.x-local.max.x);
    const dy=Math.max(local.min.y-p.y,0,p.y-local.max.y);
    const dz=Math.max(local.min.z-p.z,0,p.z-local.max.z);
    const d=Math.hypot(dx,dy,dz);
    if(d<best)best=d;
    if(best===0)break;
  }
  return best;
}

/** Distance from the eye to the nearest point of a world AABB. */
export function nearestDistance(box,eye){
  const dx=Math.max(box.min.x-eye.x,0,eye.x-box.max.x);
  const dy=Math.max(box.min.y-eye.y,0,eye.y-box.max.y);
  const dz=Math.max(box.min.z-eye.z,0,eye.z-box.max.z);
  return Math.hypot(dx,dy,dz);
}

/**
 * Clip a triangle against the camera's six planes, then project it to sample cells.
 * Returns the cell-space triangle or null when nothing survives. Clipping the polygon
 * (rather than dropping the triangle) is what makes geometry that straddles the eye
 * contribute its real visible part instead of a wrapped-around silhouette.
 */
function viewTriangle(a,b,c,camera,width,height,viewProjection,viewMatrix){
  const tanY=Math.tan(camera.fov*Math.PI/360),tanX=tanY*camera.aspect;
  // View space: the eye sits at the origin looking down -z, so a point at depth d = -z
  // sees the frustum half-width tanX*d. Inside therefore means |x| <= -tanX*z, i.e.
  // x - tanX*z >= 0 on the left and -x - tanX*z >= 0 on the right (and the same in y).
  // Each plane is kept when `dot(normal,p) + constant >= 0`.
  const planes=[
    [new T.Vector3(0,0,-1),-camera.near],
    [new T.Vector3(1,0,-tanX),0],
    [new T.Vector3(-1,0,-tanX),0],
    [new T.Vector3(0,1,-tanY),0],
    [new T.Vector3(0,-1,-tanY),0],
  ];
  // The clip planes are expressed in view space, so the triangle must be too.
  let polygon=[a,b,c].map(p=>p.clone().applyMatrix4(viewMatrix));
  for(const [normal,constant] of planes){
    if(!polygon.length)return null;
    const out=[];
    for(let i=0;i<polygon.length;i++){
      const p=polygon[i],q=polygon[(i+1)%polygon.length];
      const dp=normal.dot(p)+constant,dq=normal.dot(q)+constant;
      if(dp>=0)out.push(p);
      if((dp>=0)!==(dq>=0))out.push(new T.Vector3().lerpVectors(p,q,dp/(dp-dq)));
    }
    polygon=out;
  }
  if(polygon.length<3)return null;
  // Pixel coordinates: the raster loop samples at pixel centres and converts to cells,
  // which keeps the sampling inside the frame at any step size.
  const cells=polygon.map(p=>{
    const v=p.clone().applyMatrix4(viewProjection);
    return {x:(v.x*.5+.5)*width,y:(.5-v.y*.5)*height,z:v.z};
  });
  return cells;
}

/**
 * Depth-buffered coverage by point raster.
 *
 * Each triangle is rasterised into a grid of sample cells and the nearest depth wins,
 * exactly like a z-buffer, so the result is true *coverage*: a wall behind a crowd of
 * graves does not count. Returns total coverage plus a per-mesh share.
 */
export function sampledCoverage(meshes,camera,width,height,step=BAR.sampleStep){
  const columns=Math.ceil(width/step),rows=Math.ceil(height/step);
  const cells=columns*rows;
  // Depth is stored as NDC z (a perspective depth in [-1,1]), so an untouched cell must
  // start at +1, not at Infinity - otherwise the first triangle to touch a cell wins it.
  const depth=new Float32Array(cells).fill(1.0);
  const owner=new Int32Array(cells).fill(-1);
  const viewMatrix=camera.matrixWorldInverse;
  const viewProjection=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,viewMatrix);

  meshes.forEach((entry,index)=>{
    const mesh=entry.mesh,geometry=mesh.geometry;
    const position=geometry.getAttribute('position');
    if(!position)return;
    const indexAttribute=geometry.index;
    const triangleCount=indexAttribute?indexAttribute.count/3:position.count/3;
    const instances=mesh.isInstancedMesh?mesh.count:1;
    const instanceMatrix=new T.Matrix4();
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
    for(let instance=0;instance<instances;instance++){
      const model=new T.Matrix4();
      if(mesh.isInstancedMesh){mesh.getMatrixAt(instance,instanceMatrix);model.multiplyMatrices(mesh.matrixWorld,instanceMatrix);}
      else model.copy(mesh.matrixWorld);
      for(let t=0;t<triangleCount;t++){
        const ia=indexAttribute?indexAttribute.getX(t*3):t*3;
        const ib=indexAttribute?indexAttribute.getX(t*3+1):t*3+1;
        const ic=indexAttribute?indexAttribute.getX(t*3+2):t*3+2;
        a.set(position.getX(ia),position.getY(ia),position.getZ(ia)).applyMatrix4(model);
        b.set(position.getX(ib),position.getY(ib),position.getZ(ib)).applyMatrix4(model);
        c.set(position.getX(ic),position.getY(ic),position.getZ(ic)).applyMatrix4(model);
        const poly=viewTriangle(a,b,c,camera,width,height,viewProjection,viewMatrix);
        if(!poly)continue;
        // Clipping against the six frustum planes can leave a polygon with more than
        // three corners; fan-triangulate it or the parts near the frame edges vanish.
        // Fan from the centroid rather than from a corner: after clipping, a corner often
        // sits exactly on a frame edge, and a fan from there leaves slivers uncovered
        // (a quad wider than the frame measured 0.35 instead of 1.0).
        const centre=poly.reduce((acc,p)=>acc.add(p),new T.Vector3()).divideScalar(poly.length);
        for(let corner=0;corner<poly.length;corner++){
        const [pa,pb,pc]=[centre,poly[corner],poly[(corner+1)%poly.length]];
        const sx=columns/width,sy=rows/height;
        const minX=Math.max(0,Math.floor(Math.min(pa.x,pb.x,pc.x)*sx));
        const maxX=Math.min(columns-1,Math.ceil(Math.max(pa.x,pb.x,pc.x)*sx));
        const minY=Math.max(0,Math.floor(Math.min(pa.y,pb.y,pc.y)*sy));
        const maxY=Math.min(rows-1,Math.ceil(Math.max(pa.y,pb.y,pc.y)*sy));
        if(maxX<minX||maxY<minY)continue;
        const area=(pb.x-pa.x)*(pc.y-pa.y)-(pb.y-pa.y)*(pc.x-pa.x);
        if(Math.abs(area)<1e-9)continue;
        for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
          // The fan's centre vertex is not on the cell grid, so the sample point must be
          // the cell's centre in pixel space, not in cell-index space.
          const px=(x+.5)*(width/columns),py=(y+.5)*(height/rows);
          // Barycentrics with the same winding convention as `area`, so a triangle is
          // hit whichever way it is wound (its two faces are both surfaces here).
          const w0=((pb.x-px)*(pc.y-py)-(pb.y-py)*(pc.x-px))/area;
          const w1=((pc.x-px)*(pa.y-py)-(pc.y-py)*(pa.x-px))/area;
          const w2=((pa.x-px)*(pb.y-py)-(pa.y-py)*(pb.x-px))/area;
          const inside=(w0>=-1e-9&&w1>=-1e-9&&w2>=-1e-9)||(w0<=1e-9&&w1<=1e-9&&w2<=1e-9);
          if(!inside)continue;
          // Interpolate depth with the normalised weights (they sum to `area`).
          const z=(w0*pa.z+w1*pb.z+w2*pc.z)/area;
          const slot=y*columns+x;
          if(z<depth[slot]){depth[slot]=z;owner[slot]=index;}
        }
        }
      }
    }
  });

  const counts=new Map();
  let covered=0;
  for(let slot=0;slot<cells;slot++){
    if(owner[slot]<0)continue;
    covered++;
    counts.set(owner[slot],(counts.get(owner[slot])??0)+1);
  }
  return {coverage:covered/cells,perMesh:counts,total:cells};
}

/**
 * Is this mesh something the camera can legitimately be inside or in front of?
 *
 * The bar is written about *opaque* meshes that block the view, so three classes are
 * measured but not counted as obstructions:
 *
 *   glow     transparent and not writing depth - light shafts, halos, flames
 *   ground   lying on the floor (a petal carpet, a lawn, a levelled terrace). A floor
 *            you stand on is always within a metre of the eye and fills the lower frame;
 *            it is the surface the room is built on, not something in the way.
 *   backdrop sky, far skyline and rain - scenery beyond the room, at any distance
 *
 * They are still reported, so nothing is hidden by the classification.
 */
export function classify(entry,distance=Infinity){
  const material=entry.material??{};
  if(material.transparent&&(material.depthWrite===false||material.opacity<0.9))return 'glow';
  const name=entry.mesh.name??'';
  if(/land|hills|terrain|ground|floor|lawn|paving|sky|skyline|backdrop|boundary|rain|god-?ray|shaft/i.test(name))return 'world';
  // Town fabric beyond the room - a district or quarter's houses seen from inside the
  // cemetery - is architectural background, exempt from the coverage limit exactly as the
  // far skyline is. It is only backdrop when it is actually far away: the same name on a
  // mesh beside the eye is a subject, and the near check will judge it. The seance apron
  // is kept clear of these meshes by `clearSeanceApron`, so in practice none sits near.
  if(/quarter|district/i.test(name)&&distance>5)return 'world';
  const height=entry.box.max.y-entry.box.min.y;
  if(height<0.2&&entry.box.min.y<0.5)return 'ground';
  return 'subject';
}

/** Everything one camera sees, with the defects the bar cares about. */
export function inspectView(meshes,camera,width,height){
  const all=visibleMeshes(meshes,camera);
  const eye=camera.getWorldPosition(new T.Vector3());
  const {coverage,perMesh}=sampledCoverage(all,camera,width,height);
  const cellsPerView=Math.ceil(width/BAR.sampleStep)*Math.ceil(height/BAR.sampleStep);
  const rows=all.map((entry,index)=>{
    const cells=perMesh.get(index)??0;
    const distance=nearestSurface(entry,eye);
    const kind=classify(entry,distance);
    return {
      name:entry.mesh.name||entry.mesh.type,
      mesh:entry.mesh,
      material:entry.material,
      kind,
      distance,
      coverage:cells/cellsPerView,
    };
  });
  const subjects=rows.filter(row=>row.kind==='subject');
  return {
    meshes:all,
    rows,
    coverage,
    world:rows.filter(row=>row.kind!=='subject'),
    near:subjects.filter(row=>row.distance<=BAR.nearLimit).sort((x,y)=>x.distance-y.distance),
    blocked:subjects.filter(row=>row.coverage>BAR.coverLimit).sort((x,y)=>y.coverage-x.coverage),
  };
}

/**
 * Faces are counted from the rig, not from mesh names: `batchRigid` merges a face's eyes,
 * brows, nose, lips and lashes into one vertex-coloured detail mesh, so the name is gone
 * while the sculpt is not. Every head built by `addHead` keeps a group named `face`, and
 * that group holds the sculpted detail plus the hair cap.
 */
export function facesOf(root){
  const faces=[];
  root.traverse(object=>{
    if(object.name!=='face')return;
    const detail=object.children.filter(child=>child.isMesh&&child.material?.vertexColors);
    const hair=object.children.filter(child=>child.isMesh&&!/face/.test(child.name??'')&&child.material&&!child.material.vertexColors);
    faces.push({
      group:object,
      hasDetail:detail.length>0,
      detailVertices:detail.reduce((n,child)=>n+(child.geometry?.getAttribute('position')?.count??0),0),
      hasHair:hair.length>0,
    });
  });
  return {count:faces.length,withDetail:faces.filter(f=>f.hasDetail).length,withHair:faces.filter(f=>f.hasHair).length,minDetailVertices:faces.reduce((n,f)=>Math.min(n,f.detailVertices),Infinity)};
}

/** Eyes, brows, nose and mouth, when the rig has not been batched yet. */
export function faceParts(root){
  const found={eyes:0,brows:0,nose:0,mouth:0,head:0,hair:0,rigs:0};
  root.traverse(object=>{
    if(!object.isMesh&&!object.isGroup&&!object.isObject3D)return;
    const name=object.name??'';
    if(!name)return;
    const lower=name.toLowerCase();
    const isMesh=object.isMesh;
    if(isMesh&&/eye/.test(lower))found.eyes++;
    if(isMesh&&/brow/.test(lower))found.brows++;
    if(isMesh&&/nose/.test(lower))found.nose++;
    if(isMesh&&/mouth|lips/.test(lower))found.mouth++;
    if(isMesh&&/head|face|skull/.test(lower))found.head++;
    if(isMesh&&/hair|braid|beard|moustache|mustache|sombrero|hat|rebozo/.test(lower))found.hair++;
    if(/^...(figure|resident|mourner|widow|visitor|character)/.test(lower))found.rigs++;
  });
  return found;
}

/** Is this material genuinely textured (map or procedural canvas), not one flat colour? */
export function materialProfile(material){
  const hasMap=!!material?.map;
  const hasVertexColors=!!material?.vertexColors;
  const flat=!hasMap&&!hasVertexColors;
  return {hasMap,hasVertexColors,flat};
}

/** A wall or floor surface should never be one flat colour. */
export function surfaceProfile(root){
  let walls=0,flatWalls=0,floors=0,flatFloors=0;
  root.traverse(object=>{
    if(!object.isMesh)return;
    const name=(object.name??'').toLowerCase();
    if(!/wall|floor|paving|kerb|plinth|step|plaster|stone|tomb|vault|marker|slab|ground/.test(name))return;
    const materials=Array.isArray(object.material)?object.material:[object.material];
    const profile=materialProfile(materials[0]);
    if(/floor|paving|ground/.test(name)){floors++;if(profile.flat)flatFloors++;}
    else {walls++;if(profile.flat)flatWalls++;}
  });
  return {walls,flatWalls,floors,flatFloors};
}

/** Contact shadows: a dark translucent ground patch under a modelled prop. */
export function contactShadows(root){
  const patches=[];
  root.traverse(object=>{
    if(!object.isMesh)return;
    if(!/shadow|contact|ao/i.test(object.name??''))return;
    const material=Array.isArray(object.material)?object.material[0]:object.material;
    if(!material?.transparent&&!/shadow/i.test(object.name??''))return;
    patches.push(object.name);
  });
  return patches;
}

/** Modelled props per square metre of the room's footprint, ignoring architecture. */
export function propDensity(root,{minX,maxX,minZ,maxZ}){
  const architecture=/wall|floor|ceiling|roof|slab|plaster|ground|paving|kerb|shadow|contact|sky|bounds/i;
  const centre=new T.Vector3((minX+maxX)/2,1.2,(minZ+maxZ)/2);
  let props=0;
  root.updateMatrixWorld(true);
  root.traverse(object=>{
    if(!object.isMesh&&!object.isInstancedMesh)return;
    if(architecture.test(object.name??''))return;
    const box=meshBox(object);
    if(box.isEmpty()||box.getCenter(new T.Vector3()).distanceTo(centre)>14)return;
    props+=object.isInstancedMesh?Math.max(1,Math.min(object.count,8)):1;
  });
  return {props,area:(maxX-minX)*(maxZ-minZ),perM2:props/((maxX-minX)*(maxZ-minZ))};
}

export {meshBox};
