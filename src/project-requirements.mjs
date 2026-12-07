
/** Requirements transcribed from the latest school deck (November 2026). */
export const schoolBriefFile='school-brief-latest.pdf';

/** Task Sheet 1 is individual work. The student reports completing this sheet;
 * the site keeps the checklist and sources available without claiming submission. */
export const taskSheet1Requirements=[
 {subject:'Mathematics',checks:['Three photographed, annotated real-life situations modelled by quadratic equations','Show each equation and explain how the variables and domain fit the situation']},
 {subject:'Social Studies',checks:['Define the celebration and explain its cultural roots, dates and practices','Identify the US states with the largest Mexican-origin communities using a dated Census source']},
 {subject:'English Language Arts',checks:['Explain four persuasive techniques and give an example of each']},
 {subject:'Science',checks:['Answer both Biology and Chemistry questions: bone counts and parts, movement and decay resistance; marigold pest-control chemistry, embalming materials, bone composition and incense combustion']},
 {subject:'French and German',checks:['Complete the Task Sheet 1 questions in the assigned language']},
 {subject:'ICT',checks:['Give at least three reasons image editing matters; define GIMP and explain why it is a strong photo-editor alternative','Explain pixel size, resolution and colour depth, and compare RGB, CMYK and grayscale with their uses']},
];

/** The school names five group functions, but does not assign students to them. */
export const groupRoles=[
 {title:'Trouble Shooter',detail:'Finds problems in the plan or prototype, checks causes, and helps the team resolve them.'},
 {title:'Task Tracker',detail:'Keeps the task list, deadlines, evidence and unfinished work visible to the team.'},
 {title:'Coordinator',detail:'Connects the work across members, confirms decisions and keeps the group deliverables together.'},
 {title:'Resource Mentor / Monitor / Technician',detail:'The deck uses both Mentor and Monitor in different places. Collects materials and helps with digital tools and equipment.'},
 {title:'Facilitator',detail:'Makes sure everyone can contribute, keeps discussions focused and supports the presentation.'},
];

export const schoolScheduleNotes=[
 'Group deliverables are due Tuesday, 8 December at 8:30 a.m. The Step 8 and Step 10 slides say Tuesday, 9 December at 8:30 a.m.; 9 December 2026 is Wednesday. Confirm the intended date.',
 'The live class presentation must be 3 minutes or less. Step 7 wording is inconsistent: the main slide says “not less than 3–5 mins” while its checklist says “not less than 3 mins”. Aim for 3–5 minutes and ask whether a five-minute cap applies.',
 'The deck moves from Step 8 to Step 10. No Step 9 requirement is stated in the supplied deck; check Google Classroom for any separate assignment.',
 'The Step 5 instructions specify GIMP, while the final checklist says Photoshop. The project files are GIMP-compatible; confirm which application and editable file type the teacher will grade.',
 'The brochure brief asks for the first US year. Available sources document early public arts events in 1972 but do not establish the first-ever US observance. Ask the teacher whether the earliest documented event in the cited sources is acceptable.',
 'The five group roles are blank in the school template. The group must agree on role owners; the site does not assign students without the team’s decision.',
 'The class feedback slide asks students to complete the school survey. The group leader submits group products and video links once; each student submits individual work in their own Classroom assignment. Task Sheet 2 is also a printed hard copy.',
];

export const classPresentationRequirements=[
 'Give a live presentation of 3 minutes or less and show the part of the project the group is proudest of.',
 'Explain the main stages of the project. Make sure all seven Group 2 members have a speaking part.',
 'Speak to the audience, do not read from a phone or paper, use eye contact and confident body language, and avoid distracting behaviour.',
 'Be ready for thoughtful peer questions and listen respectfully to other groups.',
];
export const schoolFeedbackSurvey='https://forms.gle/FvbiKX6RVGKomvqW6';
export const schoolSubmissionRules=[
 'Each student submits their own individual tasks in the matching Google Classroom assignment.',
 'The group leader submits group deliverables once, using the matching Classroom assignment. Upload videos to a drive and submit the share link.',
 'Task Sheets are planning tools and do not need submission, except Maths Task Sheet 2, which must be printed with all calculations and the graph; the mobile game screen recording is also required.',
];

export const requirementSteps=[
 {id:'brochure',step:'Step 1',title:'Create the Social Studies travel brochure',station:'culture',checks:['An illustrated cover showing what visitors may see','A sourced US timeline from the earliest documented public events available in the sources through 2021','Cause-and-effect explanation of cultural blending'],files:[['Illustrated two-sided brochure','brochure.pdf']],remaining:'Print and submit both hard and soft copies through the group leader. The brief asks for the first US year; current sources support early public arts events in 1972, not a verified first-ever observance. Ask the teacher whether this evidence-based wording meets the rubric.'},
 {id:'math-draft',step:'Step 2',title:'Graph the six-function route',station:'math',checks:['At least three parabolas and three straight lines','Equations, restricted domains and working for each function','All six functions plotted together in graphing software so the graph matches the draft'],files:[['Calculations and domains','math.pdf'],['Printable route graph','route-graph.pdf'],['Car and road measurements','car-road-math.pdf']],remaining:'Transfer the final working to official Maths Task Sheet 2. Submit the completed sheet with every calculation and a printed copy of the matching graph.'},
 {id:'math-play',step:'Step 3',title:'Record the six-function maths race',station:'math',checks:['Drive all six functions in The Last Lantern Run','Record the complete crossing','Keep the equation and restricted domain visible for every piece'],files:[['Open The Last Lantern Run','/?dde=race'],['Equations and graph','math.pdf']],remaining:'The group leader submits the recording link and turns in the printed Task Sheet 2 and graph.'},
 {id:'languages',step:'Step 4',title:'Create the French and German animated TV interviews',station:'production',checks:['A journalist interviews a tourist who travelled to Mexico for Día de Muertos','Complete French and German dialogue scripts','The animated interviews include the full assigned-language dialogue and matching captions'],files:[['French interview script','french-interview.pdf'],['German interview script and comic','german-interview.pdf'],['Full French interview','interviews/fr.mp4'],['Full German interview','interviews/de.mp4']],remaining:'Review the audio and captions against the full French and German lines from beginning to end.'},
 {id:'design',step:'Step 5',title:'Prepare the game CD front and back',station:'design',checks:['Front and back covers in the school’s print dimensions, showing the game theme and main character','At least three mixed pictures and a colour-wheel palette','Game title, story summary on the back, sponsor field, barcode, game logo and copyright notice'],files:[['Front PNG','cd-front.png'],['Back PNG','cd-back.png'],['Front editable layers','cd-front.ora'],['Back editable layers','cd-back.ora'],['Print proof','cd-proof.pdf'],['Disc artwork','game-disc.png'],['Editable disc image','PS5_Disc_The_Day_of_the_Dead.xcf']],remaining:'The deck’s written instruction says GIMP; its checklist says Photoshop. Ask the teacher which editable format will be graded. The supplied ORA files open as layers in GIMP. Confirm the printer template, complete the sponsor field accurately, and print the finished cover.'},
 {id:'science',step:'Step 6',title:'Make the Biology and Chemistry poster',station:'anatomy',checks:['At least ten labelled skeletal parts','At least three joint types and the movements they allow','Show how the biceps and triceps move as a pair','Explain embalming materials and steps and add pictures'],files:[['Illustrated Biology and Chemistry poster','science-poster.pdf'],['Supporting research and source list','research.pdf'],['Full source register','sources.pdf']],remaining:'The revised A3 poster pictures three material roles and four professional stages. Print it and check label size and clarity; this safe overview is not a procedure to copy.'},
 {id:'group-video',step:'Step 7',title:'Record the group YouTube promotional video',station:'rhetoric',checks:['A group promo of at least 3 minutes; aim for 3–5 minutes until the duration discrepancy is confirmed','All seven members introduce themselves, appear and speak; hook the audience and describe the game','English plus French or German; every member says at least three foreign-language sentences describing the festival and their opinion','Use at least four persuasive techniques and include a counterclaim with a reasoned refutation'],files:[['Generic video script','video-script.pdf'],['Named group recording pack','group-recording-pack.pdf']],remaining:'The group must film and speak for itself, show real project/game footage, and check every member’s languages and audio. Upload the finished video to a drive and give its link to the group leader for the correct Google Classroom assignment.'},
 {id:'individual-language',step:'Step 8',title:'Submit each student’s individual language video',station:'production',checks:['Each student makes an individual video in their assigned French or German','Explain what Día de Muertos is and how people celebrate it in Mexico','Mention offerings, marigolds and skull decorations','Give a personal opinion and say what they like most'],files:[['French speaking prompts','french-interview.pdf'],['German speaking prompts','german-interview.pdf']],remaining:'You have said your own individual assignment is complete. Keep your recording and Classroom submission evidence; each other student must also submit their own video in the assigned language.'},
 {id:'science-reflection',step:'Step 10',title:'Complete the individual science reflection',station:'reflection',checks:['Answer the official individual science-reflection questions from Google Classroom','Explain personal learning and connect it to the project evidence','Submit the reflection in the individual Classroom assignment'],files:[['Reflection guide','reflection.pdf']],remaining:'The PDF deck does not include the exact reflection questions. Use the official Classroom prompt, not this guide alone. Confirm the Tuesday, 9 December label with the teacher because that date is a Wednesday in 2026.'}
];

export const historyMilestones=[
 {year:'1972',title:'Documented early public arts events in California',text:'Self Help Graphics in East Los Angeles and Galería de la Raza in San Francisco shared remembrance through community art. The sources establish these events, not the first US observance.',source:'https://www.selfhelpgraphics.com/dia-de-los-muertos'},
 {year:'1975',title:'A Sacramento procession',text:'Community organisers held a procession from a high school to St Mary’s Cemetery, an example of remembrance taking place in public.',source:'https://www.abc10.com/article/news/local/sacramento-dia-de-los-muertos-celebration/103-05c26475-97ba-4a1e-aa2d-6cd56eed137d'},
 {year:'1984',title:'Viva la Vida begins in Austin',text:'Mexic-Arte Museum’s community festival extends public Día de Muertos art and celebration to another US city.',source:'https://texashistory.unt.edu/explore/partners/MAMU/'},
 {year:'1985',title:'Community support sustains the event',text:'Self Help Graphics reports that local popularity allowed its celebration to continue without the organisation’s primary support.',source:'https://www.selfhelpgraphics.com/dia-de-los-muertos'},
 {year:'2020',title:'Participation moves online',text:'Mexic-Arte presented Viva la Vida Goes Virtual, using online programming to maintain community participation during the pandemic.',source:'https://mexic-artemuseum.org/event/viva-la-vida/'},
 {year:'2021',title:'In-person and online participation',text:'Self Help Graphics offered its 48th season of workshops, altars and art. Mexic-Arte’s Viva la Vida took place on October 30 with in-person and online participation.',source:'https://mexic-artemuseum.org/miembros-newsletter-november-2021/'}
];

const KEY='dia-requirement-evidence-v1';
export function createRequirementEvidence(storage){
 let links={},saved=!!storage;
 /** @type {Record<'fr'|'de',number[]>} */
 let answers={fr:[],de:[]};
 try{const value=JSON.parse(storage?.getItem(KEY)||'{}');for(const step of requirementSteps){const link=value.links?.[step.id];if(typeof link==='string'&&/^https?:\/\//i.test(link))links[step.id]=link.slice(0,2000);}for(const lang of ['fr','de'])if(Array.isArray(value.answers?.[lang]))answers[lang]=[...new Set(value.answers[lang].filter(n=>Number.isInteger(n)&&n>=0&&n<3))];}catch{saved=false;}
 function persist(){try{if(!storage)throw Error();storage.setItem(KEY,JSON.stringify({links,answers}));saved=true;}catch{saved=false;}}
 return {get saved(){return saved;},link:id=>links[id]||'',get answers(){return {fr:[...answers.fr],de:[...answers.de]};},
  setLink(id,url){if(!requirementSteps.some(s=>s.id===id))return false;const text=url.trim();if(text&&!/^https?:\/\//i.test(text))return false;links[id]=text.slice(0,2000);persist();return true;},
  keepAnswer(lang,index){if(!['fr','de'].includes(lang)||!Number.isInteger(index)||index<0||index>2)return;if(!answers[lang].includes(index))answers[lang].push(index);persist();},
  export(){return JSON.stringify({project:'Día de Muertos',links,languagePractice:answers,note:'Links and practice are student evidence, not verification of submission or teacher approval.'},null,2);}
 };
}
