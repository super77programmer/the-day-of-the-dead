/** Entry depends on its first view, not on every district's textures/shaders. */
export function prepareFirstView({textures,prepare,compile,reveal,refresh,awaitTextures=0}){
 void textures.then(refresh,refresh);
 // Opt-in: hold the reveal for the first view's own textures, for at most `awaitTextures` ms.
 // Until a map arrives, three.js samples an empty texture (black), which showed as black walls.
 const gate=()=>awaitTextures>0?boundedWait(textures,awaitTextures):undefined;
 return Promise.resolve().then(prepare).then(compile).then(gate).then(reveal);
}
function boundedWait(promise,ms){
 let timer;
 const cap=new Promise(resolve=>{timer=setTimeout(resolve,ms);});
 return Promise.race([promise.catch(()=>{}),cap]).finally(()=>clearTimeout(timer));
}
