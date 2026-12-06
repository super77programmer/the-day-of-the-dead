import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import postcss from 'postcss';
import {JSDOM} from 'jsdom';

const root=new URL('../',import.meta.url);
const read=p=>readFileSync(new URL(p,root),'utf8');
const main=read('src/main.ts');
const loading=main.match(/<div id="loading"[^>]*>[\s\S]*?<\/div>/)?.[0];

test('the loading label has no spinner styling in any stylesheet with loading selectors',()=>{
 const {window}=new JSDOM(loading);
 try{
  const label=window.document.querySelector('#loading .loading-label');
  const spinner=window.document.querySelector('#loading .loading-spin');
  assert.ok(label&&spinner);
  assert.equal(spinner.getAttribute('aria-hidden'),'true');
  assert.equal(spinner.textContent,'');
  assert.match(main,/setLoadingStage\(stage:string\)\{[^\n]*\$\('#loading \.loading-label'\)\.textContent=stage/);
  const css=readdirSync(new URL('src/',root),{recursive:true}).filter(p=>p.endsWith('.css'));
  for(const p of css){
   postcss.parse(read(join('src',p)),{from:p}).walkRules(rule=>{
    for(const s of rule.selectors.filter(s=>s.includes('#loading')&&!s.includes('::'))){
     let matches=false;
     try{matches=label.matches(s);}catch{/* pseudo-elements and unsupported selectors cannot style this element in the fixture */}
     if(!matches)continue;
     rule.walkDecls(/^(?:(?:min-|max-)?(?:width|height|inline-size|block-size)|border.*)$/,decl=>assert.fail(`${p}: ${s} applies ${decl.prop} to the loading label`));
    }
   });
  }
  assert.match(read('src/immersive-controls.css'),/@media\(prefers-reduced-motion:reduce\)\s*\{[\s\S]*?#loading \.loading-spin\{animation:none!important/);
 }finally{window.close();}
});

test('entry focuses the chooser instead of painting focus on the Academic Tour button',()=>{
 const css=read('src/immersive-controls.css');
 assert.match(main,/id="mode-chooser"[^>]*tabindex="-1"/);
 assert.match(main,/queueMicrotask\(\(\)=>chooserEl\.focus\(\{preventScroll:true\}\)\)/);
 assert.match(css,/#mode-chooser \.mode-btn:focus-visible/);
 assert.match(css,/#mode-chooser \.mode-btn:focus:not\(:focus-visible\)\{outline:none\}/);
 assert.match(css,/body:has\(#data-files:not\(\[hidden\]\)\) #build-id\{display:none\}/);
 assert.match(css,/@media\(max-width:700px\)\{#build-id\{display:none\}\}/);
});
