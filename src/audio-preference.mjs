/** Session-only music consent. Navigation never grants permission or reverses Music off. */
export function createAudioPreference(){
 let enabled=false;
 return {get enabled(){return enabled;},allow(){enabled=true;},disable(){enabled=false;}};
}
