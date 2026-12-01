export const worldEntrySelector='[data-jump],[data-underworld-place],[data-night-place],[data-afterlife-map],[data-follow-escort],[data-visit-living-concert],[data-complete-checkpoint],#enter-night-of-memories,#menu-night-of-memories,#menu-cinematic-studio,#menu-other-world,#menu-afterlife-overlook,#menu-afterlife-concert,#menu-afterlife-tour,#menu-tour,#quality';
export function disableWorldDestinations(root,message){
 for(const button of root.querySelectorAll(worldEntrySelector)){button.disabled=true;button.title=message;}
}
export function restoreDrawerFocus(previous,document){
 const visible=el=>el&&el.isConnected&&!el.hasAttribute('disabled')&&!el.closest('[hidden],[inert],dialog:not([open])')&&el.getClientRects().length>0;
 const target=[previous,document.getElementById('site-menu-floating'),document.getElementById('site-menu-button'),document.getElementById('menu-button'),document.getElementById('dock-more'),document.getElementById('dock-expand-toggle')].find(visible);
 target?.focus({preventScroll:true});
}
/** Make retry available after the visitor dismisses the error and keeps reading. */
export function createWorldRetryButton(returnButton,reload){
 const button=returnButton.ownerDocument.createElement('button');
 button.type='button';button.className=returnButton.className+' cg-retry';button.textContent='Retry 3D';button.hidden=true;
 button.addEventListener('click',reload);returnButton.insertAdjacentElement('afterend',button);
 return button;
}
