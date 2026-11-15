/**
 * Decide context multisampling from the actual graphics backend.
 *
 * Measured on the integrated build (Chromium 153, ANGLE/SwiftShader, 1280x720, low quality):
 * a 4x multisampled default framebuffer roughly doubled frame time at every outdoor
 * viewpoint while leaving draw calls, triangles and resolution untouched. Software
 * rasterisers pay for MSAA on the CPU, so the samples are paid for twice: once to shade
 * and once to resolve, on every frame. Hardware GPUs keep multisampling unchanged.
 *
 * The renderer string is only readable through WEBGL_debug_renderer_info, which privacy
 * modes may block. An unknown backend therefore keeps multisampling: we never degrade a
 * device we cannot identify.
 */

/** Backends that rasterise on the CPU. Keep the list narrow and explicit. */
const SOFTWARE_BACKENDS=/swiftshader|llvmpipe|softpipe|software(?:\s|rasterizer|$)|basic render driver|mesa offscreen/i;

/** Classify an unmasked renderer string. Returns 'software', 'hardware' or 'unknown'. */
export function classifyRenderer(renderer){
 const name=typeof renderer==='string'?renderer.trim():'';
 if(!name)return 'unknown';
 return SOFTWARE_BACKENDS.test(name)?'software':'hardware';
}

/**
 * Multisampling is only skipped for a positively identified CPU rasteriser.
 * `unknown` deliberately keeps the previous behaviour.
 */
export function contextAntialias(backend){return backend!=='software';}

/**
 * Read the backend from a throwaway 1x1 context, then release it immediately so the
 * browser's WebGL context budget is untouched. Any failure yields 'unknown'.
 * `createContext` is injected so this stays testable without a browser.
 */
export function detectGraphicsBackend(createContext){
 let gl,lose;
 try{
  gl=createContext();
  if(!gl)return 'unknown';
  const info=gl.getExtension?.('WEBGL_debug_renderer_info');
  const name=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):undefined;
  lose=gl.getExtension?.('WEBGL_lose_context');
  return classifyRenderer(name);
 }catch{return 'unknown';}
 finally{try{lose?.loseContext();}catch{/* releasing a probe context is best effort */}}
}

/** Probe with a minimal offscreen canvas; never touches the visible world canvas. */
export function probeGraphicsBackend(doc=typeof document==='undefined'?undefined:document){
 if(!doc?.createElement)return 'unknown';
 return detectGraphicsBackend(()=>{
  const canvas=doc.createElement('canvas');canvas.width=canvas.height=1;
  return canvas.getContext('webgl2',{antialias:false,depth:false,stencil:false,alpha:false,powerPreference:'high-performance'})
   ??canvas.getContext('webgl',{antialias:false,depth:false,stencil:false,alpha:false,powerPreference:'high-performance'});
 });
}
