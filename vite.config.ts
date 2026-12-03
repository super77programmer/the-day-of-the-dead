import {defineConfig} from 'vite';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
import {copyFileSync,existsSync,rmSync} from 'node:fs';
let buildId='unavailable';try{buildId=execFileSync('git',['rev-parse','--short=12','HEAD'],{encoding:'utf8'}).trim();}catch{}

// Exclude GIMP .ora source files from the dist build (not used at runtime, ~13.8 MB combined).
const excludeOra = {
  name: 'exclude-ora-assets',
  configureServer(server) {
    server.middlewares.use((_req, res, next) => {
      const url = _req.url || '';
      if (url.endsWith('.ora')) {
        res.statusCode = 404;
        res.end('ora source files excluded from build');
        return;
      }
      next();
    });
  },
};

// Calle Taxi authors its page at `public/taxi.html`, which is also a build entry. Vite
// writes the processed copy under `dist/public/` and the verbatim public copy at
// `dist/taxi.html`, so this promotes the processed one: hashed module and stylesheet
// in production, and the plain `/src/taxi/main.ts` request while `npm run dev` runs.
const promotePublicEntryPages = (pages: string[]) => ({
  name: 'promote-public-entry-pages',
  apply: 'build',
  closeBundle() {
    const outDir = resolve(__dirname, 'dist');
    for (const page of pages) {
      const processed = resolve(outDir, 'public', page);
      if (existsSync(processed)) copyFileSync(processed, resolve(outDir, page));
    }
    const stray = resolve(outDir, 'public');
    if (existsSync(stray)) rmSync(stray, {recursive: true, force: true});
  },
});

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
  plugins: [promotePublicEntryPages(['taxi.html'])],
  build:{
    rollupOptions:{
      input:{
        main:resolve(__dirname,'index.html'),
        music:resolve(__dirname,'music.html'),
        game:resolve(__dirname,'game.html'),
        documents:resolve(__dirname,'documents.html'),
        taxi:resolve(__dirname,'taxi.html'),
        // Hidden filming page (`?cinematic=1` tooling); not linked from the site navigation.
        cinematic:resolve(__dirname,'cinematic.html'),
        mathsrally:resolve(__dirname,'maths-rally.html'),
        maths3d:resolve(__dirname,'maths-3d.html'),
        'taxi-pad':resolve(__dirname,'taxi-pad.html'),
        pad:resolve(__dirname,'pad.html'),
        tour2:resolve(__dirname,'tour2.html'),
        ui2:resolve(__dirname,'ui2-preview.html'),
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
        // Skip .ora GIMP source files when copying public assets to dist.
        assetFileNames:(assetInfo)=>{
          if(assetInfo.name?.endsWith('.ora'))return false;
          return 'assets/[name].[hash][extname]';
        },
      },
    },
    chunkSizeWarningLimit:550,
  },
});
