import * as T from 'three';
import {memoryWindowPosition} from './memory-window-layout.mjs';
/** Memory threads connect the overlook vignette to the independently rendered city. */
export function createMemoryConnections(root:T.Group){
 const group=new T.Group();group.name='Threads of remembrance · Living World to Afterlife';root.add(group);
 const [x,y,z]=memoryWindowPosition;
 const anchors=[{from:[x-2,y+1.8,z],to:[58,82.8,-104]},{from:[x,y+1.8,z],to:[76,83,-99]},{from:[x+2,y+1.8,z],to:[76,83,-119]}];
 const paths=anchors.map((a,i)=>new T.CatmullRomCurve3([new T.Vector3(...a.from),new T.Vector3(a.from[0]+(a.to[0]-a.from[0])*.5,89+i*2,a.from[2]-22),new T.Vector3(...a.to)]));
 const material=new T.LineBasicMaterial({color:'#ffd593',transparent:true,opacity:.18,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending});
 const groundMaterial=new T.MeshBasicMaterial({color:'#ffd38a',transparent:true,opacity:.18,depthWrite:false,toneMapped:false});const ringGeo=new T.TorusGeometry(1.4,.025,4,48),rings=anchors.map(a=>{const ring=new T.Mesh(ringGeo,groundMaterial);ring.rotation.x=-Math.PI/2;ring.position.set(a.to[0],82.06,a.to[2]);group.add(ring);return ring;});
 const geos:T.BufferGeometry[]=[];paths.forEach(path=>{const geometry=new T.BufferGeometry().setFromPoints(path.getPoints(64));geos.push(geometry);group.add(new T.Line(geometry,material));});
 const geo=new T.SphereGeometry(.095,6,4),glow=new T.MeshBasicMaterial({color:'#ffd978',toneMapped:false});
 const motes=new T.InstancedMesh(geo,glow,45);motes.frustumCulled=false;group.add(motes);const point=new T.Vector3(),matrix=new T.Matrix4(),scale=new T.Vector3(),rotation=new T.Quaternion();let energy=0,musicEnergy=0;
 return {setMusicEnergy(value:number){musicEnergy=Math.max(0,Math.min(1,value));},setEnergy(value:number){energy=Math.max(0,Math.min(1,value));},update(time:number,camera:T.Vector3|undefined,reveal:number){group.visible=reveal>.02&&(!camera||camera.y>18);if(!group.visible)return;material.opacity=(.075+energy*.10+musicEnergy*.055)*reveal;groundMaterial.opacity=(.08+energy*.45+musicEnergy*.09)*reveal;rings.forEach((r,i)=>r.scale.setScalar(1+energy*.65+Math.sin(time*2+i)*.05));for(let i=0;i<45;i++){const p=paths[i%3].getPoint((i/15+time*(.028+energy*.015))%1,point);scale.setScalar(.6+energy*.7);matrix.compose(p,rotation,scale);motes.setMatrixAt(i,matrix);}motes.instanceMatrix.needsUpdate=true;},dispose(){group.removeFromParent();geos.forEach(g=>g.dispose());geo.dispose();material.dispose();groundMaterial.dispose();ringGeo.dispose();glow.dispose();motes.dispose();}};
}
