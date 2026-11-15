/** Decide whether the current browser backend is a CPU software rasteriser. */
const SOFTWARE_BACKENDS=/swiftshader|llvmpipe|softpipe|software(?:\s|rasterizer|$)|basic render driver|mesa offscreen/i;

export function classifyRenderer(renderer){
 const name=typeof renderer==='string'?renderer.trim():'';
 if(!name)return 'unknown';
 return SOFTWARE_BACKENDS.test(name)?'software':'hardware';
}

/** Hardware and unidentified devices keep antialiasing; only known software paths skip MSAA. */
export function contextAntialias(backend){return backend!=='software';}

export function detectGraphicsBackend(createContext){
 let gl,lose;
 try{
  gl=createContext();
  if(!gl)return 'unknown';
  // Acquire the release extension before any operation that could throw.
  try{lose=gl.getExtension?.('WEBGL_lose_context');}catch{}
  const info=gl.getExtension?.('WEBGL_debug_renderer_info');
  const name=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):undefined;
  return classifyRenderer(name);
 }catch{return 'unknown';}
 finally{try{lose?.loseContext();}catch{/* best-effort release of the temporary context */}}
}

export function probeGraphicsBackend(doc=typeof document==='undefined'?undefined:document){
 if(!doc?.createElement)return 'unknown';
 return detectGraphicsBackend(()=>{
  const canvas=doc.createElement('canvas');canvas.width=canvas.height=1;
  const attributes={antialias:false,depth:false,stencil:false,alpha:false,powerPreference:'high-performance'};
  return canvas.getContext('webgl2',attributes)??canvas.getContext('webgl',attributes);
 });
}
