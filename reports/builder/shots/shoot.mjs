import {chromium} from '/home/ahmedramyeais/wr/node_modules/playwright/index.mjs';
const browser=await chromium.launch({executablePath:'/tmp/opencode/dde-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const page=await browser.newPage({viewport:{width:960,height:540}});
const logs=[];page.on('console',m=>logs.push(m.type()+': '+m.text()));page.on('pageerror',e=>logs.push('pageerror: '+e.message));
await page.goto('http://127.0.0.1:5199/zz-builder-clearance-harness.html');
await page.waitForFunction(()=>window.ready||window.failed,null,{timeout:240000});
const failed=await page.evaluate(()=>window.failed);if(failed){console.log('FAILED',failed);}
const shots=[
 ['01-dining-stair-doorway',{pos:[-10.6,1.6,-14.7],target:[-13.6,.6,-14.7],fov:60}],
 ['02-playroom-west-passage',{pos:[-20.4,4.9,-15.1],target:[-23.4,3.7,-15.1],fov:60}],
 ['03-paper-home-tour-9322',{progress:.9322}],
 ['04-paper-display',{pos:[25.5,1.7,-27.0],target:[24.65,1.8,-30.4],fov:60}],
 ['05-kitchen-display',{pos:[25.5,1.7,-22.5],target:[24.65,1.8,-19.1],fov:60}],
 ['06-portrait-display',{pos:[25.5,1.7,-15.0],target:[24.65,1.8,-11.6],fov:60}],
 ['07-kitchen-tour-9411',{progress:.9411}],
 ['09-portrait-tour-9502',{progress:.9502}],
 ['10-paper-home-entry-9300',{progress:.9300}],
 ['08-west-study-companion-6484',{progress:.6484}],
];
for(const [name,s] of shots){
  await page.evaluate(s=>s.progress!==undefined?window.tour(s.progress):window.shot(s.pos,s.target,s.fov),s);
  await page.screenshot({path:`/tmp/opencode/builder/shots/${name}.png`});
}
console.log(logs.filter(l=>!/GPU stall|GL Driver Message/.test(l)).slice(0,15).join('\n'));
await browser.close();
