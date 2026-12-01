import {defineConfig} from 'vite';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
let buildId='unavailable';try{buildId=execFileSync('git',['rev-parse','--short=12','HEAD'],{encoding:'utf8'}).trim();}catch{}

export default defineConfig({
  define:{__APP_BUILD__:JSON.stringify(buildId)},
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
        maths3d:resolve(__dirname,'maths-3d.html'),
        mathsrally:resolve(__dirname,'maths-rally.html'),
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
