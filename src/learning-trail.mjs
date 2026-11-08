export const trailTasks=[
 {id:'home',title:'A place for someone',place:'The open home',question:'What makes an ofrenda personal?',choices:['A portrait and things meaningful to the person remembered','Identical decorations in every home','The price of the objects'],correct:0,explanation:'A portrait, favourite food or familiar belonging can make an offering personal. Families and communities choose different ways to remember.',source:'https://www.gob.mx/inpi/articulos/conoces-el-significado-de-los-elementos-de-una-ofrenda-de-dia-de-muertos'},
 {id:'plaza',title:'Six paths, one journey',place:'The procession',question:'Why do these six graph pieces form a continuous path?',choices:['All six pieces have the same slope','Neighbouring pieces have equal heights at every shared endpoint','Every piece is a straight line'],correct:1,explanation:'At x = 4, 8, 12, 16 and 20, the neighbouring formulas give the same height. There are no gaps, although slopes change at the joins.',source:null},
 {id:'workshop',title:'Flowers with meaning',place:'The paper-flower home',question:'What can marigolds express in an offering?',choices:['A universal rule followed by every family','A way to buy another life','A welcoming path of colour and scent'],correct:2,explanation:'Marigolds can mark a welcoming path through colour and scent. Customs vary. These flowers are a way to learn about care, not a currency for spirits.',source:'https://www.gob.mx/inpi/articulos/conoces-el-significado-de-los-elementos-de-una-ofrenda-de-dia-de-muertos'},
 {id:'kitchen',title:'A taste of a life',place:'The family kitchen',question:'Why might a family include a favourite food?',choices:['It can recall a particular person and shared memories','Every offering must use the same meal','It proves how expensive the celebration is'],correct:0,explanation:'Food can carry memories of a person and of time shared together. This kitchen is imagined; it does not prescribe what any family must offer.',source:'https://ich.unesco.org/en/RL/indigenous-festivity-dedicated-to-the-dead-00054'},
 {id:'graves',title:'Built to move',place:'Among the memories',question:'As you bend an elbow to carry flowers, what type of movement is it mainly using?',choices:['Rotation in every direction, like a shoulder','Flexion at a hinge joint','Movement between skull sutures'],correct:1,explanation:'The elbow mainly bends and straightens as a hinge joint. Muscles pull through tendons; bones act as levers. A shoulder is a ball-and-socket joint.',source:'https://openstax.org/details/books/anatomy-and-physiology-2e'},
 {id:'garden',title:'Remember with care',place:'The final memorial',question:'What is a respectful way to visit a family observance?',choices:['Assume every private altar is a photo opportunity','Treat every community as having identical customs','Follow local guidance and ask before photographing people or private altars'],correct:2,explanation:'Remembrance belongs to the families and communities who practise it. Listen, ask and follow local guidance. Our sky-lantern ending is an imagined website gesture, not a traditional ritual.',source:'https://ich.unesco.org/en/RL/indigenous-festivity-dedicated-to-the-dead-00054'}
];
/** Short, equivalent scene context for visitors using the reading route. */
export const trailScenes={
 home:{text:'In this imagined family home, an offering table holds a portrait, water, flowers and food. Each object can recall a particular person or express a welcome. Families choose what matters to them; there is no single required arrangement.',hint:'Think about what connects an object to a particular person, rather than its price or uniformity.'},
 plaza:{text:'At the procession, a raised 3D course follows six functions. Guide Elena along it, or trace the equivalent graph in reading mode. Six graph pieces connect the start at (0, 0) to the goal at (24, 2). Trace the three lines and three parabolas, compare their domains, and inspect the heights where neighbouring pieces meet.',hint:'Compare the two heights at x = 4. Then check the other shared endpoints. Equal height does not require equal slope.'},
 workshop:{text:'Neighbours in this imagined workshop fold paper flowers while fresh marigolds decorate nearby offerings. In many observances, the colour and scent of marigolds can suggest a welcoming path. Meanings and practices vary across communities.',hint:'Look for a meaning connected to welcome and remembrance, not a universal rule or a way to buy something.'},
 kitchen:{text:'A family kitchen is filled with bread, cookware and a shared table. A favourite dish on an offering can recall the tastes of someone loved and the time people spent together. This is an imagined household, not a menu that every family follows.',hint:'Think about a meal that reminds you of a particular person or a shared experience.'},
 graves:{text:'Imagine carrying flowers along a quiet cemetery path. You bend an elbow to bring the basket closer. Muscles pull on bones through tendons; the elbow mainly bends and straightens. A shoulder permits a wider range of movement than an elbow.',hint:'A hinge opens and closes in a main plane. A ball-and-socket joint, such as a shoulder, permits movement in several planes.'},
 garden:{text:'At the final memorial, pause before a family’s private offering or photograph. Remembrance belongs to the people who practise it. Visitors can listen, ask permission and follow local guidance. The website’s sky-lantern ending is an imagined gesture, not a claim about a traditional ritual.',hint:'A respectful visitor asks and listens rather than assuming that every observance is public or identical.'}
};
export const graphSegments=[
 {id:1,lo:0,hi:4,equation:'y = 0.5x',kind:'line',at:x=>.5*x},
 {id:2,lo:4,hi:8,equation:'y = −0.5(x − 6)² + 4',kind:'parabola',at:x=>-.5*(x-6)**2+4},
 {id:3,lo:8,hi:12,equation:'y = −0.25x + 4',kind:'line',at:x=>-.25*x+4},
 {id:4,lo:12,hi:16,equation:'y = −0.5(x − 14)² + 3',kind:'parabola',at:x=>-.5*(x-14)**2+3},
 {id:5,lo:16,hi:20,equation:'y = 0.25x − 3',kind:'line',at:x=>.25*x-3},
 {id:6,lo:20,hi:24,equation:'y = −0.5(x − 22)² + 4',kind:'parabola',at:x=>-.5*(x-22)**2+4}
];
const KEY='dia-learning-trail-v1',ids=new Set(trailTasks.map(t=>t.id));
export function createLearningTrail(storage){
 let active=false,visited=new Set(),completed=new Set(),traced=0,saved=true;
 try{const value=JSON.parse(storage?.getItem(KEY)??'null');if(value?.version===1){active=value.active===true;visited=new Set(Array.isArray(value.visited)?value.visited.filter(id=>ids.has(id)):[]);traced=Number.isInteger(value.traced)&&value.traced>=0&&value.traced<=6?value.traced:0;completed=new Set(Array.isArray(value.completed)?value.completed.filter(id=>visited.has(id)&&ids.has(id)&&(id!=='plaza'||traced===6)):[]);}}catch{}
 function unlocked(id){const index=trailTasks.findIndex(t=>t.id===id),next=trailTasks.findIndex(t=>!completed.has(t.id));return index>=0&&(completed.has(id)||next<0||index<=next);}
 function persist(){try{if(!storage)throw Error('Storage unavailable');storage.setItem(KEY,JSON.stringify({version:1,active,visited:[...visited],completed:[...completed],traced}));saved=true;}catch{saved=false;}}
 return {
  get active(){return active;},get count(){return completed.size;},get traced(){return traced;},get saved(){return saved;},get hasProgress(){return visited.size>0||completed.size>0||traced>0;},
  visited:id=>visited.has(id),completed:id=>completed.has(id),unlocked,
  get levels(){return trailTasks.map((t,i)=>({id:t.id,number:i+1,state:completed.has(t.id)?'complete':unlocked(t.id)?'active':'locked'}));},
  start(){active=true;persist();},
  pause(){active=false;persist();},
  visit(id){if(!active||!ids.has(id)||!unlocked(id)||visited.has(id))return false;visited.add(id);persist();return true;},
  trace(id){if(!active||!unlocked('plaza')||!visited.has('plaza')||id!==traced+1||id>6)return false;traced=id;persist();return true;},
  answer(id,choice){const task=trailTasks.find(t=>t.id===id);if(task&&!unlocked(id))return 'locked';if(!active||!task||!visited.has(id))return 'visit';if(id==='plaza'&&traced!==6)return 'trace';if(choice!==task.correct)return 'retry';completed.add(id);persist();return 'correct';},
  restart(){active=true;visited.clear();completed.clear();traced=0;persist();},
  next(){return trailTasks.find(t=>!completed.has(t.id))??null;}
 };
}
