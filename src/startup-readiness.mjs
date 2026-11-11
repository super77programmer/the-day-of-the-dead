/** Entry depends on its first view, not on every district's textures/shaders. */
export function prepareFirstView({textures,prepare,compile,reveal,refresh}){
 void textures.then(refresh,refresh);
 return Promise.resolve().then(prepare).then(compile).then(reveal);
}
