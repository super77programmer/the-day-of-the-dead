/** Own a realm independently; metadata and remembered state never construct its geometry. */
export function createDeferredRealm(factory,metadata){
 let instance;const pending=new Map();
 const ensure=()=>{if(!instance){instance=factory();for(const [key,args] of pending)instance[key](...args);pending.clear();}return instance;};
 const setters=new Set(['setMusicEnergy','setConnection','setLanternName','setEscortProgress','setDetail','setActivities']);
 return new Proxy({}, {get(_,key){
  if(key==='loaded')return !!instance;
  if(key==='prepare')return ensure;
  if(key==='dispose')return ()=>{instance?.dispose();instance=undefined;pending.clear();};
  if(Object.hasOwn(metadata,key))return metadata[key];
  if(key==='setVisible')return value=>{if(value)ensure().setVisible(true);else instance?.setVisible(false);};
  if(setters.has(key))return (...args)=>{if(instance)instance[key](...args);else pending.set(key,args);};
  if(key==='update')return (...args)=>instance?.update(...args);
  const value=ensure()[key];return typeof value==='function'?value.bind(instance):value;
 }});
}
