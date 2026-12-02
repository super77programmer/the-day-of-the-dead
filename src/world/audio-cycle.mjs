/** Shared read-only dusk-to-night value published by the world lighting runtime. */
let nightMix=0;

export function publishWorldNightMix(value){
  nightMix=Number.isFinite(value)?Math.max(0,Math.min(1,value)):0;
}

export function worldNightMix(){return nightMix;}
