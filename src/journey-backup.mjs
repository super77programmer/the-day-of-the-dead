import {normaliseAfterlifeJourney,afterlifeJourneyKey} from './afterlife-journey.mjs';
import {activityDone} from './afterlife-activities.mjs';
import {normaliseVisit,visitKey} from './visit-checkpoint.mjs';
import {afterlifeQuests} from './afterlife-quests.mjs';
import {projectGames} from './project-games.mjs';
import {requirementSteps} from './project-requirements.mjs';
export const backupKeys={story:afterlifeJourneyKey,visit:visitKey,project:'dia-project-adventure-v1',found:'dia-found-questions-v1',evidence:'dia-requirement-evidence-v1',afterlife:'dia-afterlife-v1'};
const object=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
const unique=values=>[...new Set(values)];
function project(value){
 const raw=object(value),completed=projectGames.filter(game=>Array.isArray(raw.completed)&&raw.completed.includes(game.id)).map(game=>game.id),rounds={},ready={},journal={};
 for(const game of projectGames){const round=raw.rounds?.[game.id];rounds[game.id]=Number.isInteger(round)&&round>=0&&round<game.steps.length?round:0;ready[game.id]=raw.ready?.[game.id]===true;}
 for(const name of ['contribution','learning','improvement'])journal[name]=typeof raw.journal?.[name]==='string'?raw.journal[name].slice(0,4000):'';
 return {version:1,active:raw.active===true,completed,rounds,ready,course:Number.isInteger(raw.course)&&raw.course>=0&&raw.course<=6?raw.course:0,journal};
}
function evidence(value){
 const raw=object(value),links={},answers={fr:[],de:[]};
 for(const step of requirementSteps){const url=raw.links?.[step.id];if(typeof url==='string'&&url.length<=2000){try{const parsed=new URL(url);if(['http:','https:'].includes(parsed.protocol))links[step.id]=url;}catch{}}}
 for(const lang of ['fr','de']){const values=raw.answers?.[lang]??raw.languagePractice?.[lang];if(Array.isArray(values))answers[lang]=unique(values.filter(n=>Number.isInteger(n)&&n>=0&&n<3));}
 return {links,answers};
}
export function normaliseBackup(value){
 const raw=object(value);let data;if(raw.application==='dia-de-muertos'&&raw.version!==1)throw Error('This backup version is not supported by this app.');
 if(raw.application==='dia-de-muertos'&&raw.version===1)data=object(raw.data);
 else if(raw.progress?.version===1)data={project:raw.progress,found:raw.found};
 else if(raw.version===1&&raw.rounds&&raw.journal)data={project:raw};
 else if(raw.links&&raw.languagePractice)data={evidence:raw};
 else throw Error('Choose a journey backup, discoveries export, or task-evidence export from this app.');
 const found=Array.isArray(data.found)?unique(data.found.filter(id=>projectGames.some(game=>game.id===id))):[];
 return {application:'dia-de-muertos',version:1,data:{story:normaliseAfterlifeJourney(data.story),visit:normaliseVisit(data.visit),project:project(data.project),found,evidence:evidence(data.evidence),afterlife:Array.isArray(data.afterlife)?unique(data.afterlife.filter(id=>Object.hasOwn(afterlifeQuests,id))):[]}};
}
export function parseBackup(text){if(typeof text!=='string'||text.length>512000)throw Error('The backup must be a JSON file smaller than 512 KB.');let raw;try{raw=JSON.parse(text);}catch{throw Error('This file is not valid JSON. Choose an exported journey backup.');}return normaliseBackup(raw);}
export function mergeBackups(current,incoming){
 const a=normaliseBackup(current).data,b=normaliseBackup(incoming).data,result=project(a.project);
 result.completed=projectGames.filter(game=>a.project.completed.includes(game.id)||b.project.completed.includes(game.id)).map(game=>game.id);
 for(const game of projectGames){const id=game.id,ra=a.project.rounds[id],rb=b.project.rounds[id];result.rounds[id]=Math.max(ra,rb);result.ready[id]=rb>ra?b.project.ready[id]:ra>rb?a.project.ready[id]:a.project.ready[id]||b.project.ready[id];}
 result.course=Math.max(a.project.course,b.project.course);result.active=a.project.active||b.project.active;
 for(const name of Object.keys(result.journal))result.journal[name]=a.project.journal[name].trim()?a.project.journal[name]:b.project.journal[name];
 const combined={links:{...b.evidence.links,...a.evidence.links},answers:{fr:unique([...a.evidence.answers.fr,...b.evidence.answers.fr]),de:unique([...a.evidence.answers.de,...b.evidence.answers.de])}};
 return normaliseBackup({application:'dia-de-muertos',version:1,data:{story:normaliseAfterlifeJourney({version:1,completed:[...a.story.completed,...b.story.completed],activities:Object.fromEntries(Object.keys(b.story.activities).map(id=>[id,activityDone(id,b.story.activities[id])||!activityDone(id,a.story.activities[id])?b.story.activities[id]:a.story.activities[id]]))}),visit:(a.visit||b.visit)?{...(a.visit??b.visit),discovered:unique([...(a.visit?.discovered||[]),...(b.visit?.discovered||[])])}:null,project:result,found:unique([...a.found,...b.found]),evidence:combined,afterlife:unique([...a.afterlife,...b.afterlife])}});
}
export function backupSummary(value){const data=normaliseBackup(value).data;return {answers:projectGames.reduce((sum,game)=>sum+(data.project.completed.includes(game.id)?game.steps.length:data.project.rounds[game.id]+Number(data.project.ready[game.id])),0),places:data.found.length,links:Object.keys(data.evidence.links).length,languageAnswers:data.evidence.answers.fr.length+data.evidence.answers.de.length,journalNotes:Object.values(data.project.journal).filter(text=>text.trim()).length};}
export function storeBackup(storage,value){
 if(!storage)throw Error('Browser saving is unavailable. Keep your backup file and restore it in a browser with storage enabled.');
 const data=normaliseBackup(value).data,previous={},written=[],keys=Object.keys(backupKeys).filter(name=>name!=='visit'||data.visit!==null);
 try{for(const name of keys)previous[name]=storage.getItem(backupKeys[name]);for(const name of keys){storage.setItem(backupKeys[name],JSON.stringify(data[name]));written.push(name);}}
 catch{for(const name of written.reverse()){try{if(previous[name]===null)storage.removeItem(backupKeys[name]);else storage.setItem(backupKeys[name],previous[name]);}catch{}}throw Error('The backup could not be saved. Your existing data was restored where browser storage allowed it. Keep the file and try another browser.');}
}
