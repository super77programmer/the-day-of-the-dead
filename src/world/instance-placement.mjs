/** Reparent a static batch without losing its resolved authored transform. */
export function mountStaticBatch(root,batch,placement){
 root.add(batch);
 if(!placement)return;
 batch.matrix.copy(placement);
 batch.matrixAutoUpdate=false;
 batch.matrixWorldNeedsUpdate=true;
}
