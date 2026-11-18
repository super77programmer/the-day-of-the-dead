/** Keep shader diagnostics enabled for hardware/unknown GPUs; skip synchronous info-log checks only on known software renderers. */
export function shouldCheckShaderErrors(backend){
 return backend!=='software';
}
export function configureShaderDiagnostics(renderer, backend){
 const check=shouldCheckShaderErrors(backend);
 if(renderer?.debug)renderer.debug.checkShaderErrors=check;
 return check;
}

/** Preserve the browser's context-creation reason for the reading-view diagnostics. */
export function createRendererWithDiagnostics(canvas, createRenderer){
 const messages=[];
 const onError=event=>{const message=String(event.statusMessage||'').trim();if(message&&!messages.includes(message))messages.push(message.slice(0,500));};
 canvas.addEventListener('webglcontextcreationerror',onError);
 try{return createRenderer(canvas);}
 catch(error){
  if(!messages.length)throw error;
  const message=error instanceof Error?error.message:String(error);
  throw new Error(message+'\nBrowser graphics: '+messages.join(' | '),{cause:error});
 }finally{canvas.removeEventListener('webglcontextcreationerror',onError);}
}
