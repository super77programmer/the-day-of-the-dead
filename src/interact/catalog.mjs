/** R35 authored interaction content. All characters are fictional district residents. */
export const DISTRICTS={
  barrio:{npc:{id:'barrio-baker',name:'Elena',role:'Panadera',line:'The oven is warm, and there is enough pan dulce to share.',choices:[['Tell me about pan de muerto','Every loaf is shaped by hand. Families make it differently from place to place.'],['Can I help?','Carry one warm loaf to the flower stall; Marisol is preparing an altar.']]},goal:{id:'barrio-delivery',label:'Deliver Elena’s bread to Marisol',needs:['bread-pickup','bread-shared']}},
  artisans:{npc:{id:'artisan-maker',name:'Carmela',role:'Mask maker',line:'This mask is still drying. What would you like to know?',choices:[['How is it made?','Paper, patience, and a little imagination. Each face becomes its own character.'],['Can I try the bell?','The handbell beside my workbench is ready. Give it one gentle ring.']]},goal:{id:'artisan-craft',label:'Ring the workshop bell and admire a mask',needs:['bell-rung','mask-viewed']}},
  lantern:{npc:{id:'lantern-keeper',name:'Rosario',role:'Lantern seller',line:'A lantern is a little light you can carry with you.',choices:[['How do I buy one?','Take a token from the market basket, then choose the blue lantern.'],['Where does the path lead?','Follow the lights toward the bridge, and take your time.']]},goal:{id:'lantern-light',label:'Collect a token and buy a lantern',needs:['market-token','lantern-bought']}},
  cemetery:{npc:{id:'cemetery-gardener',name:'Amparo',role:'Garden keeper',line:'We tend these flowers together, especially as evening comes.',choices:[['May I light a candle?','Yes. There is a candle at the gate. Light it with care.'],['What are the flowers for?','They help make a welcoming place for remembering.']]},goal:{id:'cemetery-candle',label:'Light the candle at the cemetery gate',needs:['gate-candle-lit']}},
  plaza:{npc:{id:'plaza-musician',name:'Sofía',role:'Musician',line:'The plaza is full of rhythm tonight.',choices:[['May I play?','Try the spare guitar on the stand. Just a short tune.'],['What is this instrument?','This guitar is part of our fictional neighborhood band.']]},goal:{id:'plaza-song',label:'Play the spare guitar and ring the plaza bell',needs:['guitar-played','plaza-bell-rung']}},
  workshops:{npc:{id:'workshop-host',name:'Inés',role:'Alebrije artist',line:'Every bright color has a story. Which would you like to hear?',choices:[['Tell me about the wings','They are imagined, painted, and made to look as if they could carry a dream.'],['Can I collect a feather?','There is a fallen paper feather by the display. It is yours to keep.']]},goal:{id:'workshop-memory',label:'Pick up a paper feather and hear its story',needs:['paper-feather','wings-story']}},
};

export const OBJECTS={
  'gate-candle':{action:'light-candle',label:'Light candle',event:'gate-candle-lit',once:true},
  'workshop-bell':{action:'ring-bell',label:'Ring bell',event:'bell-rung',once:true},
  'plaza-bell':{action:'ring-bell',label:'Ring bell',event:'plaza-bell-rung',once:true},
  'market-lantern':{action:'buy-lantern',label:'Buy lantern · 1 token',event:'lantern-bought',cost:{'market-token':1},once:true},
  'spare-guitar':{action:'play-instrument',label:'Play guitar',event:'guitar-played',once:true},
  'bread-basket':{action:'pickup',label:'Take pan dulce',event:'bread-pickup',once:true},
  'market-token':{action:'pickup',label:'Take market token',event:'market-token',once:true},
  'paper-feather':{action:'pickup',label:'Pick up paper feather',event:'paper-feather',once:true},
};
