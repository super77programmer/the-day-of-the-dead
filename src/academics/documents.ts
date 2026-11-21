/** The independently downloadable deliverables, and the tasks that only the group can do. */
export type ProjectDocument={id:string;subject:string;subjectName:string;title:string;note:string;files:[label:string,file:string][];print?:string;read?:boolean};
export const documents:ProjectDocument[]=[
 {id:'story',subject:'english',subjectName:'English Language Arts',title:'Short story: The Lantern on the Marigold Bridge',note:'The complete story with a one-page analysis of its characters, setting, point of view, conflict, climax and resolution.',files:[['Word','story.docx'],['PDF','story.pdf']],print:'story',read:true},
 {id:'brochure',subject:'social',subjectName:'Social Studies',title:'Paths of Remembrance invitation pamphlet',note:'Class 10E Group 2’s finished two-sided tri-fold invitation pamphlet featuring the celebration guide, thoughtful-guest etiquette, sourced US timeline to 2021, and cause-and-effect diagram.',files:[['PDF','brochure.pdf']],print:'brochure',read:true},
 {id:'math',subject:'math',subjectName:'Mathematics',title:'Task Sheet 2: calculations and graph',note:'Six equations with domains, full working for each, the join checks and the graph.',files:[['Calculations','math.pdf'],['Graph','route-graph.pdf']],print:'math',read:true},
 {id:'car-road',subject:'math',subjectName:'Mathematics',title:'Playroom car: jump and road measurements',note:'Use the worksheet and data alongside the Playroom Teacher Mode demonstration. The jump graph uses time, and the bridge graph uses horizontal distance.',files:[['Worksheet PDF','car-road-math.pdf'],['Measurements CSV','car-road-measurements.csv']],read:true},
 {id:'french',subject:'french',subjectName:'French',title:'Interview script and storyboard',note:'The journalist and tourist dialogue in French with English translation, vocabulary, and a six-frame animation storyboard.',files:[['PDF','french-interview.pdf']],print:'french',read:true},
 {id:'german',subject:'german',subjectName:'German',title:'Comic book “Eine Zitrone für Oma”, script & Task Sheet 1',note:'Malek Wessam & Kareem Mokhless’s 8-panel comic book, complete German dialogue with English translation, vocabulary, Task Sheet 1 Q&A and Step 9 speaking prompts.',files:[['PDF','german-interview.pdf']],print:'german',read:true},
 {id:'cd',subject:'ict',subjectName:'ICT',title:'CD cover, front and back',note:'Front 120 × 120 mm and back 150 × 118 mm at 300 ppi, with a proof sheet showing trim sizes. The “layers” files are OpenRaster images that open in GIMP with every layer separate.',files:[['Front PNG','cd-front.png'],['Back PNG','cd-back.png'],['Front layers','cd-front.ora'],['Back layers','cd-back.ora'],['Proof PDF','cd-proof.pdf']],print:'cd',read:true},
 {id:'poster',subject:'science',subjectName:'Biology & Chemistry',title:'Science poster (A3)',note:'The labelled skeleton, how it moves, three joint types, and the materials and process of embalming.',files:[['PDF','science-poster.pdf']],print:'poster',read:true},
 {id:'guide',subject:'guide',subjectName:'Presentation',title:'Team guide script',note:'The section-by-section speaking script with timings and likely questions, ready to print for rehearsal.',files:[['PDF','team-guide.pdf']],print:'guide'},
];
export const groupTasks:[string,string][]=[
 ['Decide who speaks','Enter real names in Presentation Mode and agree who takes each section.'],
 ['Rehearse with the timer','Run the Team Guide from start to finish at least twice.'],
 ['Record the final group video','Film every teammate speaking. Add short clips of the gameplay and subject materials to show the work.'],
 ['Record the maths gameplay','Record the full six-piece mobile route with the active equation and domain visible for Task Sheet 2. Use the Playroom car clips for the presentation.'],
 ['Record the final interview voices','Record the journalist and tourist in your assigned language. Match their voices to the supplied animation and captions.'],
 ['Record the individual language videos','Each member records their own spoken piece.'],
 ['Open the CD cover in GIMP','Open the layered .ora files in GIMP, make your own adjustments, and save an XCF copy to show your teacher the layers and tools you used.'],
 ['Print and submit','Print the brochure, poster, task sheet and CD cover, and hand everything in.'],
];
