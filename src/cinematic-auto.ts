/**
 * `/cinematic.html` — the hidden filming page.
 *
 * The game's own entry (`src/main.ts`) is loaded unchanged, so the page renders the real town,
 * the real instancing and the real lighting. Once that entry has built its world, this module
 * attaches the camera tooling from `src/cinematic-mode.ts`. The entry file itself is never
 * edited: this is the one and only place the hidden mode is switched on.
 *
 * It records nothing. The group films the screen themselves, or uses the studio's own recorder.
 */
import './main';
import {installCinematicMode,probeWorld} from './cinematic-mode';
import {installCameraPathEditor} from './cinematic-editor';

// `cinematic.html` always films, even if the query string is bare; `?cinematic=0` still exits.
const withDefault=/(^|[?&])cinematic=/.test(location.search)?location.search:`${location.search}${location.search?'&':'?'}cinematic=1`;

let mode:ReturnType<typeof installCinematicMode>;
let editor:ReturnType<typeof installCameraPathEditor>;
function attach(){
  mode=installCinematicMode({},withDefault);
  if(!mode)return;
  // The tooling is also reachable from the console while the tab is open, for the group to use.
  (window as unknown as {__cinematic?:unknown}).__cinematic=mode;
  const stopOnEscape=(event:KeyboardEvent)=>{
    if(event.key!=='Escape')return;
    // The editor owns Escape while its panel is open (it closes the panel, not the mode).
    if(editor?.isOpen)return;
    document.removeEventListener('keydown',stopOnEscape,true);
    mode?.stop();
  };
  document.addEventListener('keydown',stopOnEscape,true);
  // The path editor is tooling: it mounts only when the URL asks for it, and `E` toggles it.
  editor=installCameraPathEditor({mode:()=>mode,announce:text=>console.info(`[camera-path] ${text}`)},withDefault);
  (window as unknown as {__cameraPath?:unknown}).__cameraPath=editor;
  console.info(editor
    ?'[camera-path] editor ready. E opens the panel, R records the pose you are looking at, P previews the spline.'
    :'[cinematic] ready. Esc returns the normal view; __cinematic.seek(1..5,"dusk"|"night") jumps to a vista. ?cinematic=editor opens the path editor.');
}

/**
 * For the integrator, if the flag should also work on the main page: one call after the entry
 * has loaded (see `docs/cinematic-mode.md` §8). It does not import the entry, so it cannot recurse.
 */
export function armFromQuery(){
  const search=location.search.includes('cinematic=')?location.search:'';
  if(!search||/cinematic=0/.test(search))return undefined;
  return installCinematicMode({},search);
}

// The entry is imported, so its module body has already run; give it a frame to mount its DOM.
const begin=()=>requestAnimationFrame(()=>requestAnimationFrame(attach));
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',begin,{once:true});
else begin();

// The town is built lazily on its first visit; the mode is armed on arrival, so the group never
// has to race the loader by hand. `?cinematic=0` still leaves the page alone.
let armed=0;
const arm=()=>{
  if(mode?.active||armed>0)return;
  armed=1;
  if(probeWorld()?.cinema?.render&&!mode?.active)attach();
};
if(!/cinematic=0/.test(withDefault)){
  const timer=setInterval(()=>{arm();if(mode?.active)clearInterval(timer);},400);
  setTimeout(()=>clearInterval(timer),120000);
}
