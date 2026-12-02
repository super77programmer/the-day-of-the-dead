/** Decide whether the current browser backend is a CPU software rasteriser. */
const SOFTWARE_BACKENDS=/swiftshader|llvmpipe|softpipe|software(?:\s|rasterizer|$)|basic render driver|mesa offscreen/i;

export function classifyRenderer(renderer){
 const name=typeof renderer==='string'?renderer.trim():'';
 if(!name)return 'unknown';
 return SOFTWARE_BACKENDS.test(name)?'software':'hardware';
}

/** Hardware and unidentified devices keep antialiasing; only known software paths skip MSAA. */
export function contextAntialias(backend){return backend!=='software';}

/** One throwaway context read: the unmasked renderer name and its classification. */
function readBackend(createContext){
 let gl,lose;
 try{
  gl=createContext();
  if(!gl)return {name:'',backend:'unknown'};
  // Acquire the release extension before any operation that could throw.
  try{lose=gl.getExtension?.('WEBGL_lose_context');}catch{}
  try{
   const info=gl.getExtension?.('WEBGL_debug_renderer_info');
   const name=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):undefined;
   return {name:typeof name==='string'?name.trim():'',backend:classifyRenderer(name)};
  }catch{return {name:'',backend:'unknown'};}
 }catch{return {name:'',backend:'unknown'};}
 finally{try{lose?.loseContext();}catch{/* best-effort release of the temporary context */}}
}

export function detectGraphicsBackend(createContext){return readBackend(createContext).backend;}
/** The GPU string is only used by the explicit `?quality=detect` local option. */
export function detectRendererName(createContext){return readBackend(createContext).name;}

export function probeGraphicsInfo(doc=typeof document==='undefined'?undefined:document){
 if(!doc?.createElement)return {name:'',backend:'unknown'};
 return readBackend(()=>{
  const canvas=doc.createElement('canvas');canvas.width=canvas.height=1;
  const attributes={antialias:false,depth:false,stencil:false,alpha:false,powerPreference:'high-performance'};
  return canvas.getContext('webgl2',attributes)??canvas.getContext('webgl',attributes);
 });
}

export function probeGraphicsBackend(doc=typeof document==='undefined'?undefined:document){
 return probeGraphicsInfo(doc).backend;
}

/**
 * Whether Three.js should fetch shader/program info logs on a program's first use.
 *
 * Those queries block until the driver finishes linking. Measured on ANGLE/SwShader at
 * 1280x720: one portal crossing spent 17.3 s in 534 such calls, and KHR_parallel_shader_compile
 * is unavailable there, so compileAsync cannot hide the cost. Skipping the logs on a
 * positively identified CPU rasteriser cut that to 4.4 s in 142 calls. Real and unidentified
 * GPUs keep full shader diagnostics; context-creation diagnostics are unaffected either way.
 */
export function shaderDiagnostics(backend){return backend!=='software';}
