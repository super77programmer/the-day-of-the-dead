/**
 * QA hook for the characters lane.
 * When the page URL contains `?qa=1`, populates `window.__qaInfo` with
 * headless-measurable scene stats: meshCount and drawCalls.
 * Intended for browser validation (Playwright) — no renderer or DOM is
 * required at import time; the hook is a no-op unless `?qa=1` is present.
 */
import {totalDrawCalls,totalMeshCount} from './character-registry';

declare global {
  interface Window {
    __qaInfo?: { meshCount:number; drawCalls:number; lane:string; source:string };
  }
}

/** Read the `?qa=1` flag from the current URL without side effects. */
export function qaEnabled():boolean{
  if(typeof location==='undefined')return false;
  return location.search.includes('qa=1');
}

/** Populate window.__qaInfo with character-scene stats. Safe to call repeatedly. */
export function exportQaInfo():void{
  if(typeof window==='undefined')return;
  if(!qaEnabled())return;
  window.__qaInfo={meshCount:totalMeshCount(),drawCalls:totalDrawCalls(),lane:'characters',source:'src/remaster/characters'};
}

/** Call from the world runtime after scene construction when ?qa=1 is active. */
export function reportQa(){exportQaInfo();}
