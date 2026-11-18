import {createRequirementsUI} from './project-requirements-ui';
import {createProjectAdventure} from './project-games.mjs';
import type {World} from './world/runtime';
import './project-adventure.css';
type Options={storage:Storage|null;world:()=>World|undefined;visit:(id:string)=>Promise<void>;show:(html:string)=>void;announce:(text:string)=>void;finish:()=>void;onStart?:()=>void};
/** Keeps academic requirements, French/German interview tools, and evidence export without the story-room quiz HUD or sequence game. */
export function createProjectController(options:Options){
 const requirements=createRequirementsUI(options);
 const model=createProjectAdventure(options.storage);
 const experience=document.querySelector('#experience');
 experience?.setAttribute('data-project-active','false');
 return {
  async start(){options.onStart?.();},
  overview(){requirements.open();},
  coverage(){requirements.open();},
  languages:requirements.play,
  exportTaskEvidence:requirements.exportEvidence,
  sync(){},
  choose(_choice?:number){},
  enter(_id?:string){},
  piece(n:number){model.recordPiece(n);},
  get active(){return false;},
  get count(){return 0;},
  next:()=>undefined as string|undefined,
  restart(){},
  get model(){return model;},
 };
}
