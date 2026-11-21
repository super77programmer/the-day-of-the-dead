/**
 * Plan WebGL renderer and EffectComposer surface updates so unchanged ResizeObserver
 * callbacks and ratio-only changes avoid redundant drawing-buffer reallocations.
 */
export function planSurfaceResize(previous, next){
 const width=Math.max(1,Math.round(Number(next?.width)||1));
 const height=Math.max(1,Math.round(Number(next?.height)||1));
 const ratio=Math.max(0.25,Number(next?.ratio)||1);
 const sizeChanged=!previous||previous.width!==width||previous.height!==height;
 const ratioChanged=!previous||Math.abs(previous.ratio-ratio)>1e-6;
 const changed=sizeChanged||ratioChanged;
 return {
  state:{width,height,ratio},
  changed,
  sizeChanged,
  ratioChanged,
  /** Apply `setPixelRatio` only when DPR/profile ratio changes. */
  setPixelRatio:ratioChanged,
  /** Apply `setSize` only when CSS pixel dimensions change (`setPixelRatio` already resizes buffers). */
  setSize:sizeChanged,
 };
}

export function applySurfaceResize(surface, next, targets){
 const plan=planSurfaceResize(surface, next);
 if(!plan.changed)return plan;
 const {renderer,composer}=targets;
 const {width,height,ratio}=plan.state;
 if(plan.setSize&&plan.setPixelRatio&&renderer?.setDrawingBufferSize&&renderer?.domElement?.style){
  // Three.js setPixelRatio would otherwise allocate at the old dimensions first.
  renderer.setDrawingBufferSize(width,height,ratio);
  renderer.domElement.style.width=width+'px';
  renderer.domElement.style.height=height+'px';
 }else{
  if(plan.setPixelRatio&&renderer?.getPixelRatio?.()!==ratio)renderer?.setPixelRatio?.(ratio);
  if(plan.setSize)renderer?.setSize?.(width,height);
 }
 if(plan.setPixelRatio)composer?.setPixelRatio?.(ratio);
 if(plan.setSize)composer?.setSize?.(width,height);
 return plan;
}
