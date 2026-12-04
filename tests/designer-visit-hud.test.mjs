import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';

const [main,styles]=await Promise.all([
 readFile(new URL('../src/main.ts',import.meta.url),'utf8'),
 readFile(new URL('../src/designer/visit-hud.css',import.meta.url),'utf8'),
]);

test('visit HUD design sheet loads after the existing experience styles',()=>{
 const base=main.indexOf("import './video-mode.css';");
 const designer=main.indexOf("import './designer/visit-hud.css';");
 assert.ok(base>=0,'existing UI styles are present');
 assert.ok(designer>base,'designer HUD refinements cascade after the existing UI styles');
});

test('visit HUD exposes readable tokens and at-least-44px primary controls',()=>{
 for(const token of ['--visit-hud-surface','--visit-hud-edge','--visit-hud-copy','--visit-hud-active','--visit-hud-focus']){
  assert.ok(styles.includes(token),`${token} is declared and used in the design system`);
 }
 assert.match(styles,/min-width:44px;\s*min-height:44px/);
 assert.match(styles,/opacity:1/);
 assert.match(styles,/button\[aria-pressed=true\]/);
});

test('visit HUD styles preserve keyboard, reduced-motion, narrow-screen, and forced-color access',()=>{
 assert.match(styles,/:focus-visible/);
 assert.match(styles,/@media\(prefers-reduced-motion:reduce\)/);
 assert.match(styles,/@media\(max-width:380px\)/);
 assert.match(styles,/@media\(forced-colors:active\)/);
 assert.match(styles,/background:Canvas/);
 assert.match(styles,/background:Highlight/);
});
