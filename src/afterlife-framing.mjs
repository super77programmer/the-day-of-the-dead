/** The fantasy chapter borrows familiar objects, without claiming a literal geography or regional costume. */
export const afterlifeFraming={
 label:'Imagined story setting',
 short:'This city, its opera house and its reunion are original fiction, not a shared Mexican afterlife belief.',
 clothing:'The original stylized figures and costumes do not portray a named community or regional dress.',
 theatre:'The opera house is our metaphor for songs shared across generations; it is not a documented ritual site.',
};
export const afterlifeStoryArc=[
 'A lantern brings a personal memory from the living town into an imagined city.',
 'Your remembered companion welcomes the light and walks beside you.',
 'Bread, flowers, keepsakes and conversation recall the ordinary care behind an ofrenda.',
 'At the theatre, a shared song gathers those memories into one performance.',
 'The journey returns to the living, where stories and acts of care continue.',
];
const functions={
 terrace:'Arrival · meet the person named on your lantern.',
 'sky-overlook':'Memory · reconnect the ofrenda and vigil with the town you left.',
 customs:'Keepsake · recall a person through an everyday object.',
 'spirit-street':'Shared work · find the neighbors behind the storefronts.',
 bakery:'Food · connect a family recipe to the ofrenda.',
 'flower-shop':'Welcome · connect the marigold trail with an offering.',
 'alebrije-gallery':'Imagination · distinguish folk art from this story’s spirit guides.',
 cafe:'Conversation · remember an ordinary moment shared with someone.',
 'lantern-court':'Hospitality · notice bread, cups and neighbors at a shared table.',
 foyer:'Invitation · carry the lantern toward a shared musical memory.',
 court:'Celebration · see the parade as one imagined public gathering.',
 waterfalls:'Reflection · distinguish the fantasy skyline from living practices.',
 concert:'Music · watch with your companion; a song can hold a memory.',
 'upper-galleries':'Community · look back at the people gathered for one performance.',
 'sky-crown':'Farewell · choose a memory to carry back to the living.',
};
export function afterlifeStoryFunction(id){return functions[id]??'';}
