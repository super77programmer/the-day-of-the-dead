import {test} from 'node:test';
import assert from 'node:assert/strict';
import ts from 'typescript';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import * as host from '../src/runner-tour-gate.mjs';
const modulePath=new URL('../src/academic-runner-frame.ts',import.meta.url);
const compiled=ts.transpileModule(readFileSync(modulePath,'utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
}).outputText;

test('the embedded runner must finish all six levels in the current frame; closing discards the run',()=>{
  const dom=new JSDOM('<div id="host"></div>',{url:'https://tour.example/'});
  let complete=0,closed=0;
  const {window}=dom;
  const {document}=window;
  const exports={};
  new Function('exports','require','window','document','crypto','performance',compiled)(
    exports,()=>host,window,document,window.crypto,window.performance,
  );
  const slot=document.querySelector('#host');
  const session=exports.mountAcademicRunnerFrame(slot,new URL('https://tour.example/runner3d.html'),{
    complete(){complete++;},close(){closed++;},
  });
  try{
    const button=text=>[...slot.querySelectorAll('button')].find(n=>n.textContent===text);
    function frameInfo(){
      const frame=slot.querySelector('iframe');
      return {frame,token:new URL(frame.src).searchParams.get('tourToken')};
    }
    let {frame,token}=frameInfo();
    const post=(data,origin='https://tour.example',source=frame.contentWindow)=>window.dispatchEvent(new window.MessageEvent('message',{source,origin,data}));
    const progress=(type,level,detail={})=>({channel:'path-runner/v1',token,type,level,...detail});
    const summary={source:'path-of-remembrance-runner',type:'runner:complete',version:1,completed:true,stageCount:6,stagesCompleted:6,totalTimeSeconds:415.1,retries:2};
    assert.ok(token);
    assert.equal(button('Continue tour').hidden,true);
    post(summary);
    post(progress('started',1),'https://other.example');
    post(progress('level-finished',1));
    assert.equal(button('Continue tour').hidden,true);
    frame.dispatchEvent(new window.Event('load'));
    const old=frame;
    button('Reload runner').click();
    ({frame,token}=frameInfo());
    assert.notEqual(old,frame);
    post(progress('started',1),undefined,old.contentWindow);
    post(progress('level-finished',1));
    assert.equal(button('Continue tour').hidden,true);
    post(progress('started',1));
    post(progress('level-finished',6));
    for(let level=1;level<=6;level++){
      post(progress('level-finished',level));
      assert.equal(button('Continue tour').hidden,level<6);
    }
    post(summary);
    assert.match(slot.querySelector('[role=status]').textContent,/415 seconds/);
    button('Continue tour').click();
    button('Continue tour').click();
    assert.equal(complete,1);
    button('Return to Playroom').click();
    assert.equal(closed,1);
    session.dispose();
    assert.equal(slot.querySelector('iframe'),null);
  }finally{session.dispose();window.close();}
});
