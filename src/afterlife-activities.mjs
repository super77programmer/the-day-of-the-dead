/**
 * One hands-on activity per Afterlife stop. Each is a small pure reducer so it can be tested without a browser;
 * the story card renders `view()` and the 3D realm reads the same saved state to change what stands at the stop.
 * Traditions vary by family and region: every note describes a common practice, not a rule.
 */
const pick=(options,value)=>options.find(o=>o.id===value);
const ids=options=>options.map(o=>o.id);
const group=(label,key,options,state,done=[])=>({label,options:options.map(o=>({value:key+':'+o.id,label:o.label,pressed:state===o.id||(Array.isArray(state)&&state.includes(o.id)),done:done.includes(o.id)}))});

const found=[
 {id:'photo',label:'The photograph',note:'A photograph places one particular person at the heart of the ofrenda.'},
 {id:'candles',label:'The candles',note:'Candles are lit so the way home can be seen; many families light one for each person remembered.'},
 {id:'grave',label:'The decorated grave',note:'Families clean and dress graves with flowers, then keep company there through the night.'},
];
const sorting=[
 {id:'falls',label:'Waterfalls that pour from the sky',truth:'story',note:'The falls belong to this game’s imagined city.'},
 {id:'vigil',label:'Keeping a night vigil at the cemetery',truth:'practice',note:'Many families really do spend the night beside their loved ones’ graves.'},
 {id:'guardian',label:'A giant creature guarding the bridge',truth:'story',note:'Spirit-guide creatures here are fantasy, inspired by alebrije folk art.'},
 {id:'ofrenda',label:'Building an ofrenda at home',truth:'practice',note:'Home altars with photographs, food and flowers are a living practice.'},
];
const keepsakes=[
 {id:'rebozo',label:'Her woven rebozo',note:'A shawl worn every day can recall a voice, a walk to market, a hug.'},
 {id:'recipe',label:'A handwritten recipe book',note:'Recipes written by hand carry both a meal and the person who taught it.'},
 {id:'guitar',label:'A small guitar',note:'An instrument remembers the songs someone loved to play or hear.'},
 {id:'toy',label:'A painted wooden horse',note:'Toys are often set out for children who are remembered on 1 November.'},
];
const designs=[
 {id:'calavera',label:'Calavera',note:'smiling skulls greet death with humour'},
 {id:'flower',label:'Cempasúchil',note:'marigolds mark the welcoming path'},
 {id:'dove',label:'Dove',note:'birds suggest a journey and a return'},
 {id:'sun',label:'Sun',note:'the sun recalls the day that follows the vigil'},
];
const papers=[{id:'rosa',label:'Rosa mexicano'},{id:'naranja',label:'Orange'},{id:'turquesa',label:'Turquoise'},{id:'morado',label:'Purple'}];
const baking=[
 {id:'knead',label:'Knead the dough',note:'Flour, eggs and butter, often scented with orange blossom or anise.'},
 {id:'shape',label:'Shape a round loaf',note:'In many bakeries the round loaf is read as the circle of life and death.'},
 {id:'bones',label:'Cross the “huesos” on top',note:'Strips of dough are laid like bones, with a small ball at the centre.'},
 {id:'bake',label:'Bake until golden',note:'The smell of baking is part of how a household prepares its welcome.'},
 {id:'sugar',label:'Dust with sugar',note:'Sugar, sesame or a glaze: the finish changes from region to region.'},
];
const bakingShelf=['bake','bones','sugar','knead','shape'];
const stems=[
 {id:'cempasuchil',label:'Cempasúchil',note:'orange marigold, whose colour and scent mark the path'},
 {id:'terciopelo',label:'Terciopelo',note:'deep red cockscomb, often paired with marigold'},
 {id:'nube',label:'Nube',note:'white baby’s breath, common on altars for children'},
 {id:'alheli',label:'Alhelí',note:'fragrant stock in white or purple'},
 {id:'gladiola',label:'Gladiola',note:'tall spikes carried to the cemetery'},
];
const features=[{id:'wings',label:'Wings'},{id:'antlers',label:'Antlers'},{id:'tail',label:'Fan tail'}];
const paints=[{id:'turquesa',label:'Turquoise'},{id:'rosa',label:'Pink'},{id:'naranja',label:'Orange'},{id:'morado',label:'Purple'}];
const drinks=[
 {id:'chocolate',label:'Hot chocolate',note:'Chocolate whisked to a froth is a favourite on many ofrendas.'},
 {id:'atole',label:'Atole',note:'A warm maize drink, shared on cold nights at the cemetery.'},
 {id:'cafe',label:'Café de olla',note:'Coffee simmered in a clay pot with cinnamon and piloncillo.'},
];
const promises=[
 {id:'story',label:'Tell a story about someone'},
 {id:'recipe',label:'Learn a family recipe'},
 {id:'photo',label:'Keep a photograph where I can see it'},
 {id:'time',label:'Make time for someone living'},
];
export const BEATS=8,STEMS=3,DEDICATION_LENGTH=24;
const cleanName=value=>String(value??'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,DEDICATION_LENGTH);

/** `reduce` returns the next state and a spoken message; it never throws on unknown input. */
export const afterlifeActivities={
 terrace:{
  title:'Give the lantern to your remembered companion',
  initial:()=>({given:false,name:''}),
  normalise:raw=>({given:raw?.given===true,name:cleanName(raw?.name)}),
  done:s=>s.given,
  view:s=>({prompt:(s.name?s.name+' is the person your lantern was written for. ':'Your remembered companion has found the light. ')+'Confirm the dedication, then give them the lantern. You will go to the opera house together.',text:{label:'This lantern is for (optional)',value:s.name,submit:s.given?'Update dedication':'Give the lantern',key:'give'},groups:[],status:s.given?(s.name||'Your companion')+' holds the lantern. Your seats at the opera house are waiting.':''}),
  reduce(s,input){if(!input.startsWith('give:'))return {state:s,message:''};const name=cleanName(input.slice(5));return {state:{given:true,name},message:(name||'Your remembered companion')+' receives the lantern. Follow them through the city; you will watch the performance together.'};},
 },
 overlook:{
  title:'Find three signs of care',
  initial:()=>({found:[]}),
  normalise:raw=>({found:ids(found).filter(id=>Array.isArray(raw?.found)&&raw.found.includes(id))}),
  done:s=>s.found.length===found.length,
  view:s=>({prompt:'Look into the memory window and find each sign of a family’s care. Each one lights when you find it.',groups:[group('In the window','find',found,s.found)],status:s.found.length+' of '+found.length+' found'}),
  reduce(s,input){const item=pick(found,input.slice(5));if(!input.startsWith('find:')||!item)return {state:s,message:''};return {state:{found:ids(found).filter(id=>id===item.id||s.found.includes(id))},message:item.note};},
 },
 concert:{
  title:'Keep the beat with the band',
  initial:()=>({beats:0}),
  normalise:raw=>({beats:Number.isInteger(raw?.beats)?Math.max(0,Math.min(BEATS,raw.beats)):0}),
  done:s=>s.beats>=BEATS,
  view:s=>({prompt:'Settle into the opera house beside your companion. Watch the pianist, guitarists, singer and dancers; join the applause whenever you wish.',groups:[{label:'',options:[{value:'beat',label:s.beats>=BEATS?'All eight lanterns are lit':'Clap',pressed:false,done:s.beats>=BEATS}]}],status:Math.min(s.beats,BEATS)+' of '+BEATS+' lanterns lit'}),
  reduce(s,input){if(input!=='beat'||s.beats>=BEATS)return {state:s,message:''};const beats=s.beats+1;return {state:{beats},message:beats===BEATS?'Eight lanterns glow above the dancers.':'Lantern '+beats+' lit.'};},
 },
 waterfalls:{
  title:'Sort the story from the practice',
  initial:()=>({sorted:[]}),
  normalise:raw=>({sorted:ids(sorting).filter(id=>Array.isArray(raw?.sorted)&&raw.sorted.includes(id))}),
  done:s=>s.sorted.length===sorting.length,
  view:s=>({prompt:'Which of these did this game invent, and which do families really do? Each right answer sends a lantern up beside the falls.',groups:sorting.map(item=>s.sorted.includes(item.id)?{label:item.label+' · '+(item.truth==='story'?'part of the game’s story':'a real practice'),options:[]}:{label:item.label,options:[{value:'sort:'+item.id+':story',label:'Game’s story'},{value:'sort:'+item.id+':practice',label:'Real practice'}]}),status:s.sorted.length+' of '+sorting.length+' sorted'}),
  reduce(s,input){const [verb,id,choice]=input.split(':'),item=pick(sorting,id);if(verb!=='sort'||!item||s.sorted.includes(id))return {state:s,message:''};if(choice!==item.truth)return {state:s,message:'Not quite. '+item.note+' Try again.'};return {state:{sorted:ids(sorting).filter(x=>x===id||s.sorted.includes(x))},message:'Yes. '+item.note};},
 },
 customs:{
  title:'Place a keepsake beside the portrait',
  initial:()=>({keepsake:''}),
  normalise:raw=>({keepsake:pick(keepsakes,raw?.keepsake)?.id??''}),
  done:s=>!!s.keepsake,
  view:s=>({prompt:'Personal objects on an ofrenda recall a particular life. Choose one to set beside the grandmother’s photograph; you can change it.',groups:[group('Keepsake','keep',keepsakes,s.keepsake)],status:s.keepsake?pick(keepsakes,s.keepsake).label+' rests beside the portrait.':''}),
  reduce(s,input){const item=pick(keepsakes,input.slice(5));if(!input.startsWith('keep:')||!item)return {state:s,message:''};return {state:{keepsake:item.id},message:item.note};},
 },
 'spirit-street':{
  title:'Cut and hang papel picado',
  initial:()=>({design:'',paper:''}),
  normalise:raw=>({design:pick(designs,raw?.design)?.id??'',paper:pick(papers,raw?.paper)?.id??''}),
  done:s=>!!s.design&&!!s.paper,
  view:s=>({prompt:'Papel picado is tissue paper cut into pictures and strung across streets and altars; its movement shows the air stirring. Choose a paper and a design for this street.',groups:[group('Paper','paper',papers,s.paper),group('Design','design',designs,s.design)],status:s.design&&s.paper?'Your banners hang across Calle de los Espíritus.':'Choose both a paper and a design.'}),
  reduce(s,input){const [key,id]=input.split(':');if(key==='paper'&&pick(papers,id)){const state={...s,paper:id};return {state,message:state.design?'The banners change colour overhead.':pick(papers,id).label+' paper chosen. Now choose a design.'};}if(key==='design'&&pick(designs,id)){const state={...s,design:id};return {state,message:pick(designs,id).label+': '+pick(designs,id).note+'.'+(state.paper?'':' Now choose a paper.')};}return {state:s,message:''};},
 },
 bakery:{
  title:'Bake pan de muerto with Elena',
  initial:()=>({step:0}),
  normalise:raw=>({step:Number.isInteger(raw?.step)?Math.max(0,Math.min(baking.length,raw.step)):0}),
  done:s=>s.step>=baking.length,
  view:s=>({prompt:'Elena lets you make one loaf. Choose each step in the order a baker would follow.',groups:[{label:'Steps',options:bakingShelf.map(id=>({value:'bake:'+id,label:pick(baking,id).label,pressed:false,done:baking.findIndex(b=>b.id===id)<s.step}))}],status:s.step>=baking.length?'Your loaf cools on the counter.':'Step '+(s.step+1)+' of '+baking.length}),
  reduce(s,input){const item=pick(baking,input.slice(5));if(!input.startsWith('bake:')||!item||s.step>=baking.length)return {state:s,message:''};const index=baking.indexOf(item);if(index<s.step)return {state:s,message:'That step is already done.'};if(index>s.step)return {state:s,message:'Not yet. First: '+baking[s.step].label.toLowerCase()+'.'};return {state:{step:s.step+1},message:item.note};},
 },
 'flower-shop':{
  title:'Gather a bouquet and lay a path',
  initial:()=>({stems:[],laid:false}),
  normalise:raw=>{const chosen=ids(stems).filter(id=>Array.isArray(raw?.stems)&&raw.stems.includes(id)).slice(0,STEMS);return {stems:chosen,laid:raw?.laid===true&&chosen.length===STEMS};},
  done:s=>s.laid,
  view:s=>({prompt:'Marisol offers five flowers used for altars and graves. Choose three for a bouquet, then scatter their petals from her doorway.',groups:[group('Flowers','stem',stems,s.stems),{label:'',options:[{value:'lay',label:s.laid?'Path laid':'Lay the petal path',pressed:false,done:s.laid,disabled:s.stems.length!==STEMS||s.laid}]}],status:s.laid?'A petal path leads out of the shop.':s.stems.length+' of '+STEMS+' flowers chosen'}),
  reduce(s,input){if(input==='lay'){if(s.stems.length!==STEMS)return {state:s,message:'Choose three flowers first.'};return {state:{...s,laid:true},message:'Petals mark a welcoming path from the door to the street.'};}const item=pick(stems,input.slice(5));if(!input.startsWith('stem:')||!item||s.laid)return {state:s,message:''};if(s.stems.includes(item.id))return {state:{...s,stems:s.stems.filter(id=>id!==item.id)},message:item.label+' put back.'};if(s.stems.length>=STEMS)return {state:s,message:'The bouquet holds three. Put one back to change it.'};return {state:{...s,stems:ids(stems).filter(id=>id===item.id||s.stems.includes(id))},message:item.label+': '+item.note+'.'};},
 },
 'alebrije-gallery':{
  title:'Paint an alebrije',
  initial:()=>({feature:'',body:'',pattern:''}),
  normalise:raw=>({feature:pick(features,raw?.feature)?.id??'',body:pick(paints,raw?.body)?.id??'',pattern:pick(paints,raw?.pattern)?.id??''}),
  done:s=>!!s.feature&&!!s.body&&!!s.pattern,
  view:s=>({prompt:'Inés hands you an unpainted carving. Alebrijes combine parts of different animals in bright, patterned colour. Make three choices; the carving changes as you go.',groups:[group('Add','feature',features,s.feature),group('Body colour','body',paints,s.body),group('Pattern colour','pattern',paints,s.pattern)],status:s.feature&&s.body&&s.pattern?'Your alebrije stands on the display.':[!s.feature&&'a feature',!s.body&&'a body colour',!s.pattern&&'a pattern colour'].filter(Boolean).join(', ').replace(/^/,'Still to choose: ')}),
  reduce(s,input){const [key,id]=input.split(':');if(key==='feature'&&pick(features,id))return {state:{...s,feature:id},message:pick(features,id).label+' added to the carving.'};if((key==='body'||key==='pattern')&&pick(paints,id))return {state:{...s,[key]:id},message:pick(paints,id).label+(key==='body'?' body painted.':' pattern painted.')};return {state:s,message:''};},
 },
 cafe:{
  title:'Share a drink and leave a promise',
  initial:()=>({drink:'',promise:''}),
  normalise:raw=>({drink:pick(drinks,raw?.drink)?.id??'',promise:pick(promises,raw?.promise)?.id??''}),
  done:s=>!!s.drink&&!!s.promise,
  view:s=>({prompt:'Mateo sets a cup at your table. Choose what to drink, then pin one small promise to the café’s memory board. Only your choice is saved, in this browser.',groups:[group('Drink','drink',drinks,s.drink),...(s.drink?[group('My promise','promise',promises,s.promise)]:[])],status:s.drink&&s.promise?'Your promise is pinned to the memory board.':s.drink?'Now choose a promise.':''}),
  reduce(s,input){const [key,id]=input.split(':');if(key==='drink'&&pick(drinks,id))return {state:{...s,drink:id},message:pick(drinks,id).note};if(key==='promise'&&pick(promises,id)){if(!s.drink)return {state:s,message:'Choose a drink first.'};return {state:{...s,promise:id},message:'Pinned: '+pick(promises,id).label.toLowerCase()+'.'};}return {state:s,message:''};},
 },

 market:{
  title:'Choose a small gift',
  initial:()=>({gift:''}),
  normalise:raw=>({gift:pick(keepsakes,raw?.gift)?.id??''}),
  done:s=>!!s.gift,
  view:s=>({prompt:'Rosario offers small gifts from the market. Choose one to carry with you; it represents something you would like to remember.',groups:[group('Gift','gift',keepsakes,s.gift)],status:s.gift?pick(keepsakes,s.gift).label+' chosen.':''}),
  reduce(s,input){const item=pick(keepsakes,input.slice(5));if(!input.startsWith('gift:')||!item)return {state:s,message:''};return {state:{gift:item.id},message:item.note};},
 },
 cantina:{
  title:'Pick a drink for the road',
  initial:()=>({drink:''}),
  normalise:raw=>({drink:pick(drinks,raw?.drink)?.id??''}),
  done:s=>!!s.drink,
  view:s=>({prompt:'Joaquin pours a warm drink. Choose what sounds good for the road ahead.',groups:[group('Drink','pick',drinks,s.drink)],status:s.drink?pick(drinks,s.drink).label+' chosen.':''}),
  reduce(s,input){const item=pick(drinks,input.slice(5));if(!input.startsWith('pick:')||!item)return {state:s,message:''};return {state:{drink:item.id},message:item.note};},
 },
 workshop:{
  title:'Paint a mask pattern',
  initial:()=>({pattern:''}),
  normalise:raw=>({pattern:pick(paints,raw?.pattern)?.id??''}),
  done:s=>!!s.pattern,
  view:s=>({prompt:'Carmela lets you paint a pattern on a blank mask. Choose a colour for the first coat.',groups:[group('Pattern colour','pattern',paints,s.pattern)],status:s.pattern?pick(paints,s.pattern).label+' painted.':''}),
  reduce(s,input){const [key,id]=input.split(':');if(key!=='pattern'||!pick(paints,id))return {state:s,message:''};return {state:{pattern:id},message:pick(paints,id).label+' painted on the mask.'};},
 },
 'music-hall':{
  title:'Listen and keep a beat',
  initial:()=>({beats:0}),
  normalise:raw=>({beats:Number.isInteger(raw?.beats)?Math.max(0,Math.min(BEATS,raw?.beats)):0}),
  done:s=>s.beats>=BEATS,
  view:s=>({prompt:'Sofia plays a song on the small stage. Clap along at your own pace; each clap lights a lantern.',groups:[{label:'',options:[{value:'clap',label:s.beats>=BEATS?'All eight lanterns are lit':'Clap',pressed:false,done:s.beats>=BEATS}]}],status:Math.min(s.beats,BEATS)+' of '+BEATS+' lanterns lit'}),
  reduce(s,input){if(input!=='clap'||s.beats>=BEATS)return {state:s,message:''};const beats=s.beats+1;return {state:{beats},message:beats===BEATS?'Eight lanterns glow above the stage.':'Lantern '+beats+' lit.'};},
 },
 'candle-maker':{
  title:'Light a light for someone',
  initial:()=>({candle:''}),
  normalise:raw=>({candle:pick(found,raw?.candle)?.id??''}),
  done:s=>!!s.candle,
  view:s=>({prompt:'Amparo lets you choose what your candle represents. Pick one and she will light it for you.',groups:[group('Candle for','candle',found,s.candle)],status:s.candle?pick(found,s.candle).label+' lit.':''}),
  reduce(s,input){const [key,id]=input.split(':');if(key!=='candle'||!pick(found,id))return {state:s,message:''};return {state:{candle:id},message:pick(found,id).note};},
 },
};
export const afterlifeActivityIds=Object.keys(afterlifeActivities);
/** Saved activity states for every stop, repaired so the world and the card can trust them. */
export function normaliseActivities(raw){const out={};for(const id of afterlifeActivityIds){const a=afterlifeActivities[id];let value;try{value=a.normalise(raw&&typeof raw==='object'?raw[id]:undefined);}catch{value=a.initial();}out[id]=value;}return out;}
export const activityDone=(id,state)=>!!afterlifeActivities[id]?.done(state);
