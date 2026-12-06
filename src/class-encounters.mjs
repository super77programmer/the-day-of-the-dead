import {classCastAt,classCastById,classPlayer} from './class-cast.mjs';

// Only use approved recordings of the students. An empty entry needs no
// request or fake audio: the fully captioned encounter works on its own.
// Keys below are stable, so supplying a recording does not change tour order.
export const classVoiceClips=Object.freeze({});

export const classEncounters=Object.freeze({
 street:{title:'Welcome to the Day of the Dead',beats:[
  {id:'ahmed-arrival',post:'class-guide:gate',player:true,caption:'The lanterns lead into town. What are people getting ready for?',focus:1.48,zoom:1},
  {id:'mokhles-event',post:'class-guide:gate',caption:'Welcome! Día de Muertos is a celebration of remembrance. Here, families share stories and make offerings for the people they miss.',focus:1.56,zoom:.92},
  {id:'mokhles-brochure',post:'class-guide:gate',caption:'Here’s our 3D brochure. One side shows the timeline; turn to the other for the cause-and-effect diagram. It’s a guide to what you’ll see on the walk.',focus:1.07,zoom:.70},
 ]},
 home:{title:'Making a place for the photos',beats:[
  {id:'maya-ofrenda',post:'class-decorator:home',caption:'I’m putting up the frames and posters. The photos, candles, flowers and favourite foods make this ofrenda personal. This one is for someone the family remembers.',focus:1.23,zoom:.87},
 ]},
 playroom:{title:'From the case to the console',beats:[
  {id:'mokhles-ict',post:'class-guide:ict',caption:'Here’s the game we designed the cover for. The front introduces it; turn the case around for the summary, credits, logo and barcode.',focus:1.37,zoom:.95},
  {id:'hazem-maths',post:'class-developer:console',caption:'The track is our maths graph. Three straight sections and three parabolas join at the same heights. Try the disc and watch the equation change as you drive.',focus:1.43,zoom:.92},
 ]},
 celebration:{title:'A reporter in the courtyard',beats:[
  {id:'sara-cinema',post:'class-journalist:cinema',caption:'Bonjour ! Vous venez au Mexique pour le Jour des morts. Qu’espérez-vous découvrir ?',lang:'fr',translation:'You’re visiting Mexico for the Day of the Dead. What do you hope to discover? The cinema is ready just beyond me.',focus:1.43,zoom:.94},
 ]},
 cemetery:{title:'A closer look at the skeleton',beats:[
  {id:'omar-science',post:'class-science:cemetery',caption:'The mineral makes bone hard; collagen helps it flex. Babies have more separate bones because some fuse as they grow. You can look for these details at the skeleton exhibit.',focus:1.31,zoom:.86},
 ]},
 'arrival-terrace':{title:'Across the bridge',beats:[
  {id:'malek-afterlife',post:'class-afterlife:terrace',caption:'You made it across. I’ll show you where to go next. Follow the lanterns from this terrace toward El Mirador, then down the promenade to the Grand Opera.',focus:1.53,zoom:.91},
 ]},
});

export function encounterBeat(beat){
 const post=classCastAt(beat.post);
 if(!post)return null;
 return { ...beat,position:[post.position[0],post.position[1]+beat.focus,post.position[2]],
  speaker:beat.player?classPlayer:classCastById(post.actor),
  audio:classVoiceClips[beat.id]??null };
}
