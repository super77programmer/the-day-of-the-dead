import ts from 'typescript';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const urls=new Map();
export async function sourceURL(file){
 if(/^\/[A-Za-z]:[\\/]/.test(file))file=file.slice(1);
 if(urls.has(file))return urls.get(file);
 let code=file.endsWith('.json')?'export default '+await readFile(file,'utf8'):ts.transpileModule(await readFile(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 code=code.replace(/^import\s+['"][^'"]+\.css['"];?$/gm,'');
 for(const spec of new Set([...code.matchAll(/from\s+['"]([^'"]+)['"]/g)].map(m=>m[1]))){
  let target;
  if(spec.startsWith('.')){const f=path.resolve(path.dirname(file),spec);target=f.endsWith('.mjs')?pathToFileURL(f).href:await sourceURL(path.extname(f)?f:f+'.ts');}
  else target=import.meta.resolve(spec);
  code=code.replaceAll(`'${spec}'`,`'${target}'`).replaceAll(`"${spec}"`,`"${target}"`);
 }
 const url='data:text/javascript;base64,'+Buffer.from(code).toString('base64');urls.set(file,url);return url;
}
