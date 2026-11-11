/** The portal changes the active scene beneath a brief dark veil, never rendering both cities. */
export function realmFrame(exploring,crossing,seconds=0){
 const afterlife=exploring||crossing&&seconds>=9.5,t=crossing&&!exploring?Math.max(0,1-Math.abs(seconds-9.5)/.55):0;
 return {afterlife,veil:t*t*(3-2*t)};
}
