export const visitorName='Ahmed Ramy';
export const mokhlesName='Karim Mokhles';
export const malekName='Malek Wesam';
export const visitCast=[
 {id:'mokhles',name:mokhlesName,role:'Town guide',chapter:'street',floor:[-.84,0,-13.65],yaw:.18,variant:5,palette:'paperTeal',prop:'brochure',lines:[
  'Welcome to the Day of the Dead. The marigolds guide us into town.',
  'Our brochure shows the timeline and how different traditions came together.',
 ]},
 {id:'maya',name:'Maya Tamer',role:'Ofrenda decorator',chapter:'home',floor:[-9.70,0,-21.60],yaw:1.30,variant:8,palette:'rose',prop:'frame',lines:[
  'I’m setting up the ofrenda. The photo shows who we’re remembering.',
  'We light candles and put out marigolds and a food they loved.',
 ]},
 {id:'hazem',name:'Karim Hazem',role:'Game developer',chapter:'playroom',floor:[-21.65,3.30,-11.94],yaw:.8,variant:9,palette:'blue',prop:'controller',lines:[
  'I used three straight lines and three parabolas to build the bridge.',
  'When you’re ready, try it on the TV. The equation changes as you drive.',
 ]},
 {id:'sara',name:'Sara Kadry',role:'French journalist',chapter:'celebration',floor:[-17.16,0,-28.02],yaw:1.78,variant:2,palette:'purple',prop:'microphone',lines:[
  'Bonjour ! Qu’espérez-vous découvrir pendant le Jour des morts ?',
  'What do you hope to discover here? The French interview is in the cinema.',
 ]},
 {id:'omar',name:'Omar Hani',role:'Science guide',chapter:'cemetery',floor:[53.50,0,-20.10],yaw:-1.8,variant:1,palette:'rust',prop:'notes',lines:[
  'Minerals help make bone hard; collagen helps it flex.',
  'At the exhibit, you can see how the joints move and read about preservation.',
 ]},
 {id:'malek',name:malekName,role:'Afterlife guide',chapter:'underworld',floor:[59.03,82.095,-104.10],yaw:-.23,variant:7,palette:'ochre',prop:'lantern',lines:[
  'Welcome to the World of the Dead. Follow the lanterns along the terrace.',
  'The promenade leads to the Grand Opera.',
 ]},
];
export function findVisitCast(id){return visitCast.find(person=>'visit-cast:'+person.id===id);}
