import {defineConfig} from 'vite';
import {resolve} from 'node:path';

export default defineConfig({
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
        },
      },
    },
    chunkSizeWarningLimit:550,
  },
});
