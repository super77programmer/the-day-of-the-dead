type SettingsHandle={element:HTMLElement;dispose:()=>void};
const storageGet=(key:string)=>{try{return window.localStorage.getItem(key);}catch{return null;}};
const storageSet=(key:string,value:string)=>{try{window.localStorage.setItem(key,value);}catch{}}
const motionButton=()=>document.getElementById('dock-motion') as HTMLButtonElement|null;
const motionOn=()=>motionButton()?.getAttribute('aria-pressed')==='true';

export function mountVisitSettings(mount:HTMLElement,{deferUntilReady=true}:{deferUntilReady?:boolean}={}):SettingsHandle {
 const element=document.createElement('section');element.id='accessibility-settings';element.className='accessibility-settings';element.setAttribute('aria-label','Accessibility settings');
 const heading=document.createElement('h3');heading.textContent='Accessibility';
 const scaleLabel=document.createElement('label');scaleLabel.className='settings-row';scaleLabel.htmlFor='ui-scale';scaleLabel.append(document.createTextNode('UI scale'));
 const scale=document.createElement('select');scale.id='ui-scale';scale.setAttribute('aria-label','UI scale');
 for(const [value,label] of [['0.9','90%'],['1','100%'],['1.1','110%'],['1.2','120%']]){const option=document.createElement('option');option.value=value;option.textContent=label;scale.append(option);}scaleLabel.append(scale);
 const motionLabel=document.createElement('label');motionLabel.className='settings-row settings-check';
 const reduced=document.createElement('input');reduced.id='reduced-motion';reduced.type='checkbox';
 const motionText=document.createElement('span');motionText.textContent='Reduce petals, fireworks & transitions';motionLabel.append(reduced,motionText);
 element.append(heading,scaleLabel,motionLabel);
 const scaleSaved=storageGet('dde:ui-scale');
 const setScale=(value:string,save:boolean)=>{const allowed=['0.9','1','1.1','1.2'].includes(value)?value:'1';scale.value=allowed;document.documentElement.dataset.uiScale=allowed;document.documentElement.style.setProperty('--ui-scale',allowed);if(save)storageSet('dde:ui-scale',allowed);};
 setScale(scaleSaved||'1',false);
 const onScaleChange=()=>setScale(scale.value,true);
 scale.addEventListener('change',onScaleChange);
 const savedMotion=storageGet('dde:reduced-motion');
 let pendingApply=savedMotion==='true'&&deferUntilReady,forcedOff=false,applying=false;
 reduced.checked=savedMotion==='true';
 if(reduced.checked&&!deferUntilReady)document.documentElement.dataset.reducedMotion='true';
 const applyMotion=()=>{
  if(applying)return;
  applying=true;
  if(reduced.checked){
   document.documentElement.dataset.reducedMotion='true';
   if(motionOn()){const button=motionButton();button?.click();forcedOff=true;}
  }else{
   delete document.documentElement.dataset.reducedMotion;
   if(forcedOff&&!motionOn())motionButton()?.click();
   forcedOff=false;
  }
  applying=false;
 };
 const persistMotion=()=>storageSet('dde:reduced-motion',String(reduced.checked));
 const busy=()=>mount.getAttribute('aria-busy')==='true';
 let sawBusy=busy();
 const applyPending=()=>{if(!pendingApply)return;pendingApply=false;applyMotion();};
 const busyObserver=new MutationObserver(()=>{
  if(busy()){sawBusy=true;return;}
  if(sawBusy){sawBusy=false;applyPending();}
 });
 busyObserver.observe(mount,{attributes:true,attributeFilter:['aria-busy']});
 reduced.addEventListener('change',()=>{
  persistMotion();
  if(busy()){pendingApply=true;return;}
  pendingApply=false;applyMotion();
 });
 const onMotionClick=(event:Event)=>{
  const target=event.target as HTMLElement|null;
  if(!target?.closest('#dock-motion,#motion-toggle'))return;
  if(applying||!reduced.checked||!motionOn())return;
  reduced.checked=false;pendingApply=false;delete document.documentElement.dataset.reducedMotion;forcedOff=false;persistMotion();
 };
 document.addEventListener('click',onMotionClick);
 return {element,dispose(){busyObserver.disconnect();scale.removeEventListener('change',onScaleChange);document.removeEventListener('click',onMotionClick);element.remove();}};
}
