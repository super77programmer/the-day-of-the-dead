import {defineConfig} from 'vite';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
let sourceCommit:string|null=null;
try {
  sourceCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
} catch {}
const buildId=sourceCommit?.slice(0,12)??'unavailable';

export default defineConfig({
  define:{__APP_BUILD__:JSON.stringify(buildId)},
  plugins:[{
    name:'release-identity',
    apply:'build',
    generateBundle(){
      this.emitFile({type:'asset',fileName:'build.json',source:JSON.stringify({buildId,sourceCommit})+'\n'});
    },
  }],
  server:{
    host:true,
    allowedHosts:true,
  },
  preview:{
    host:true,
    allowedHosts:true,
  },
  build:{
    rollupOptions:{
      input:{
        main:resolve(__dirname,'index.html'),
        music:resolve(__dirname,'music.html'),
        game:resolve(__dirname,'game.html'),
        documents:resolve(__dirname,'documents.html'),
      },
      output:{
        // Route data is used by the entry screen. Keep the scene and Three.js lazy.
        onlyExplicitManualChunks:true,
        manualChunks(id){
          if(id.includes('/node_modules/three/examples/'))return 'three-addons';
          if(id.includes('/node_modules/three/'))return 'three';
          if(id.includes('/node_modules/gsap/'))return 'gsap';
          if(/\/src\/world\/(?:world-of-the-dead|afterlife-districts|afterlife-theatre|afterlife-craft|spirit-street-facades)\.ts$/.test(id))return 'afterlife-world';
        },
      },
    },
    chunkSizeWarningLimit:550,
  },
});
