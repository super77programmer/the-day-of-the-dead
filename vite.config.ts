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
      },
      output:{
        manualChunks(id){
          if(id.includes('/node_modules/three/examples/'))return 'three-addons';
          if(id.includes('/node_modules/three/'))return 'three';
          if(id.includes('/node_modules/gsap/'))return 'gsap';
          if(id.includes('/src/world/world-of-the-dead')||id.includes('/src/world/afterlife-')||id.includes('/src/world/spirit-street-')||id.includes('/src/world/crowd-lod')||id.includes('/src/world/opera-layout')||id.includes('/src/world/theatre-'))return 'afterlife-world';
        },
      },
    },
    chunkSizeWarningLimit:550,
  },
});
