import * as T from 'three';
/** A lightweight matching aperture in the Living sky; no city or staircase is attached. */
export function createRealmThreshold(parent:T.Object3D){
 const root=new T.Group();root.name='Marigold portal threshold · Living side';root.position.set(57.2,38.2,-28);parent.add(root);
 const gold=new T.MeshStandardMaterial({color:'#e9a744',emissive:'#7b360e',emissiveIntensity:.3,roughness:.8}),dark=new T.MeshBasicMaterial({color:'#181127',side:T.DoubleSide});
 const ringGeo=new T.TorusGeometry(2.45,.16,6,40),petalGeo=new T.SphereGeometry(1,6,4),discGeo=new T.CircleGeometry(2.3,40);
 root.add(new T.Mesh(ringGeo,gold),new T.Mesh(discGeo,dark));
 const petals=new T.InstancedMesh(petalGeo,gold,40),matrix=new T.Matrix4(),position=new T.Vector3(),scale=new T.Vector3(.21,.15,.12),quaternion=new T.Quaternion();for(let i=0;i<40;i++){const a=i/40*Math.PI*2;position.set(Math.cos(a)*2.47,Math.sin(a)*2.47,.17);quaternion.setFromAxisAngle(new T.Vector3(0,0,1),a);matrix.compose(position,quaternion,scale);petals.setMatrixAt(i,matrix);}root.add(petals);
 return {root};
}
