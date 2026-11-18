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
 if(plan.setPixelRatio){
  if(targets.renderer?.getPixelRatio?.()!==plan.state.ratio)targets.renderer?.setPixelRatio?.(plan.state.ratio);
  targets.composer?.setPixelRatio?.(plan.state.ratio);
 }
 if(plan.setSize){
  targets.renderer?.setSize?.(plan.state.width,plan.state.height);
  // EffectComposer.setPixelRatio already calls composer.setSize internally; only call setSize when ratio did not trigger it.
  if(!plan.setPixelRatio)targets.composer?.setSize?.(plan.state.width,plan.state.height);
  else targets.composer?.setSize?.(plan.state.width,plan.state.height);
 }
 return plan;
}
