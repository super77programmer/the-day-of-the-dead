import ts from 'typescript';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import os from 'node:os';
import {existsSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
// Each transpiled module is written to a scratch file and imported by file URL. Embedding each module's
// code as a data: URL nests base64 once per import level, which grew one street module to ~30 MB and
// exhausted the heap on small machines.
let scratch=null;
function emit(code){
 if(!scratch){scratch=mkdtempSync(path.join(os.tmpdir(),'arena-src-'));process.once('exit',()=>rmSync(scratch,{recursive:true,force:true}));}
 // Named by content hash: identical code gets one URL, so concurrent loads share one module instance (as data: URLs did).
 const f=path.join(scratch,`${createHash('sha1').update(code).digest('hex')}.mjs`);if(!existsSync(f))writeFileSync(f,code);return pathToFileURL(f).href;
}
const urls=new Map();
export async function sourceURL(file){
 if(urls.has(file))return urls.get(file);
 let code=file.endsWith('.json')?'export default '+await readFile(file,'utf8'):ts.transpileModule(await readFile(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 code=code.replace(/^import\s+['"][^'"]+\.css['"];?$/gm,'');
 for(const spec of new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(m=>m[1]))){
  let target;
  if(spec.startsWith('.')){const f=path.resolve(path.dirname(file),spec);target=f.endsWith('.mjs')?pathToFileURL(f).href:await sourceURL(path.extname(f)?f:f+'.ts');}
  else target=import.meta.resolve(spec);
  code=code.replaceAll(`'${spec}'`,`'${target}'`).replaceAll(`"${spec}"`,`"${target}"`);
 }
 const url=emit(code);urls.set(file,url);return url;
}

/** Writes already-transpiled module code to a scratch file and returns its file URL (no data: nesting). */
export function scratchModuleURL(code){return emit(code);}
