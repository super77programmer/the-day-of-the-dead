/**
 * Apply renderer/composer surface changes only when the surface actually changes.
 *
 * Measured on the integrated v49 build (Chromium 153, ANGLE/SwiftShader, 1280x720, auto
 * quality): every adaptive-tier change blocked the main thread for 4.9-10.7 s inside
 * `WebGLRenderer.setSize`. Assigning `canvas.width`/`canvas.height` reallocates the WebGL
 * drawing buffer even when the values are unchanged, and Three.js does not guard it.
 *
 * The previous resize path reallocated twice per tier change:
 *   renderer.setPixelRatio(ratio)   -> internally setSize(oldW, oldH) -> reallocation 1
 *   renderer.setSize(w, h)          -> reallocation 2 (usually identical dimensions)
 * and it also reallocated on every ResizeObserver callback even when the host had not
 * changed size, which happens when panels open and when a mobile URL bar shows/hides.
 *
 * This keeps the resulting surface identical - same CSS size, same pixel ratio, same
 * drawing-buffer dimensions - and only removes redundant reallocations. Nothing about
 * resolution, scenery or quality policy changes.
 */

/** Reused target for WebGLRenderer.getSize, which only needs a `set(x, y)` shape. */
const sizeTarget={x:0,y:0,set(x,y){this.x=x;this.y=y;return this;}};

export function createSurfaceSizer(){
 let lastComposer,lastRatio,lastWidth,lastHeight,sized=false;
 return {
  /**
   * Returns what was actually applied, so callers and tests can assert the reallocation
   * count. `renderer` needs getSize/getPixelRatio/setPixelRatio/setSize; `composer` may
   * be undefined and needs setPixelRatio/setSize.
   */
  sync(renderer,composer,width,height,ratio){
   const current=renderer.getSize(sizeTarget);
   const ratioChanged=renderer.getPixelRatio()!==ratio;
   const sizeChanged=current.x!==width||current.y!==height;
   // setPixelRatio already resizes the buffer at the current logical size, so calling
   // setSize afterwards with the same logical size would reallocate a second time.
   if(ratioChanged)renderer.setPixelRatio(ratio);
   // Always size once: setSize is also what writes the canvas CSS width/height, and a host
   // that happens to match the default 300x150 canvas would otherwise never get styled.
   if(sizeChanged||!sized){renderer.setSize(width,height);sized=true;}
   let composerSynced=false;
   if(!composer){lastComposer=undefined;lastRatio=lastWidth=lastHeight=undefined;}
   else if(composer!==lastComposer||lastRatio!==ratio||lastWidth!==width||lastHeight!==height){
    // EffectComposer.setPixelRatio forwards to setSize, and render targets ignore
    // unchanged dimensions, so the pair is cheap; still avoid it when nothing changed.
    if(composer!==lastComposer||lastRatio!==ratio)composer.setPixelRatio(ratio);
    composer.setSize(width,height);
    lastComposer=composer;lastRatio=ratio;lastWidth=width;lastHeight=height;composerSynced=true;
   }
   return {ratioChanged,sizeChanged,composerSynced};
  },
 };
}
