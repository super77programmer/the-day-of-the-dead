import '@fontsource/fraunces/latin-500.css';
import '@fontsource/fraunces/latin-600.css';
import '@fontsource/fraunces/latin-600-italic.css';
import '@fontsource/source-sans-3/latin-400.css';
import '@fontsource/source-sans-3/latin-600.css';
import '@fontsource/source-sans-3/latin-700.css';
import './shell.css';
import { mountUi2Shell } from './index.ts';

const host=document.querySelector<HTMLElement>('#r35-preview');
if(host){
  mountUi2Shell(host,{
    onModeSelect:mode=>console.info('[R35 preview] mode selected:',mode),
    onMenuNavigate:destination=>console.info('[R35 preview] menu navigation:',destination),
    onArchiveQuery:(query,subject)=>console.debug('[R35 preview] archive filter:',{query,subject}),
    onArchiveItem:id=>console.info('[R35 preview] archive item selected:',id),
    onHudAction:action=>console.info('[R35 preview] HUD action:',action),
    onScreenChange:screen=>console.info('[R35 preview] shell screen:',screen),
  });
}
