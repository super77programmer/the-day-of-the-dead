/** Temporarily hold the standalone crossing's soundtrack with the presentation panel.
 * Never start a track that the visitor had already paused, replaced, or stopped. */
export function createCrossingAudioPause(player){
 let held=null;
 return {
  hold(active){
   held=null;if(!active)return;
   const clock=player.clock;
   if(clock.state!==1&&clock.state!==3)return;
   held=clock.index;player.pause();
  },
  release(active){
   const index=held;held=null;
   if(index!==null&&active&&player.clock.index===index&&(player.clock.state===2||player.clock.state===3))player.resume();
  },
 };
}
