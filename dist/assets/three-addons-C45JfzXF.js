import{B as pe,a as xe,V as P,C as V,b as T,F as j,L as Te,c as _e,S as Me,M as Ce,O as Se,d as ee,U as ce,W as ue,H as he,N as we,e as ye,A as Ae,f as Ee,R as Re,g as Pe,h as Be,i as Ue,j as ze,k as Fe,l as Ne,m as Ie,n as Oe,o as De}from"./three-B7HCvr5H.js";function Je(u,e=!1){const t=u[0].index!==null,r=new Set(Object.keys(u[0].attributes)),a=new Set(Object.keys(u[0].morphAttributes)),s={},i={},n=u[0].morphTargetsRelative,l=new pe;let f=0;for(let o=0;o<u.length;++o){const h=u[o];let m=0;if(t!==(h.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+o+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const c in h.attributes){if(!r.has(c))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+o+'. All geometries must have compatible attributes; make sure "'+c+'" attribute exists among all geometries, or in none of them.'),null;s[c]===void 0&&(s[c]=[]),s[c].push(h.attributes[c]),m++}if(m!==r.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+o+". Make sure all geometries have the same number of attributes."),null;if(n!==h.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+o+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const c in h.morphAttributes){if(!a.has(c))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+o+".  .morphAttributes must be consistent throughout all geometries."),null;i[c]===void 0&&(i[c]=[]),i[c].push(h.morphAttributes[c])}if(e){let c;if(t)c=h.index.count;else if(h.attributes.position!==void 0)c=h.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+o+". The geometry must have either an index or a position attribute"),null;l.addGroup(f,c,o),f+=c}}if(t){let o=0;const h=[];for(let m=0;m<u.length;++m){const c=u[m].index;for(let b=0;b<c.count;++b)h.push(c.getX(b)+o);o+=u[m].attributes.position.count}l.setIndex(h)}for(const o in s){const h=be(s[o]);if(!h)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+o+" attribute."),null;l.setAttribute(o,h)}for(const o in i){const h=i[o][0].length;if(h===0)break;l.morphAttributes=l.morphAttributes||{},l.morphAttributes[o]=[];for(let m=0;m<h;++m){const c=[];for(let p=0;p<i[o].length;++p)c.push(i[o][p][m]);const b=be(c);if(!b)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+o+" morphAttribute."),null;l.morphAttributes[o].push(b)}}return l}function be(u){let e,t,r,a=-1,s=0;for(let f=0;f<u.length;++f){const o=u[f];if(e===void 0&&(e=o.array.constructor),e!==o.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(t===void 0&&(t=o.itemSize),t!==o.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(r===void 0&&(r=o.normalized),r!==o.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(a===-1&&(a=o.gpuType),a!==o.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;s+=o.count*t}const i=new e(s),n=new xe(i,t,r);let l=0;for(let f=0;f<u.length;++f){const o=u[f];if(o.isInterleavedBufferAttribute){const h=l/t;for(let m=0,c=o.count;m<c;m++)for(let b=0;b<t;b++){const p=o.getComponent(m,b);n.setComponent(m+h,b,p)}}else i.set(o.array,l);l+=o.count*t}return a!==void 0&&(n.gpuType=a),n}function Ye(u,e=1e-4){e=Math.max(e,Number.EPSILON);const t={},r=u.getIndex(),a=u.getAttribute("position"),s=r?r.count:a.count;let i=0;const n=Object.keys(u.attributes),l={},f={},o=[],h=["getX","getY","getZ","getW"],m=["setX","setY","setZ","setW"];for(let x=0,C=n.length;x<C;x++){const v=n[x],d=u.attributes[v];l[v]=new d.constructor(new d.array.constructor(d.count*d.itemSize),d.itemSize,d.normalized);const F=u.morphAttributes[v];F&&(f[v]||(f[v]=[]),F.forEach((_,B)=>{const U=new _.array.constructor(_.count*_.itemSize);f[v][B]=new _.constructor(U,_.itemSize,_.normalized)}))}const c=e*.5,b=Math.log10(1/e),p=Math.pow(10,b),g=c*p;for(let x=0;x<s;x++){const C=r?r.getX(x):x;let v="";for(let d=0,F=n.length;d<F;d++){const _=n[d],B=u.getAttribute(_),U=B.itemSize;for(let O=0;O<U;O++)v+=`${~~(B[h[O]](C)*p+g)},`}if(v in t)o.push(t[v]);else{for(let d=0,F=n.length;d<F;d++){const _=n[d],B=u.getAttribute(_),U=u.morphAttributes[_],O=B.itemSize,W=l[_],ie=f[_];for(let S=0;S<O;S++){const N=h[S],I=m[S];if(W[I](i,B[N](C)),U)for(let w=0,D=U.length;w<D;w++)ie[w][I](i,U[w][N](C))}}t[v]=i,o.push(i),i++}}const z=u.clone();for(const x in u.attributes){const C=l[x];if(z.setAttribute(x,new C.constructor(C.array.slice(0,i*C.itemSize),C.itemSize,C.normalized)),x in f)for(let v=0;v<f[x].length;v++){const d=f[x][v];z.morphAttributes[x][v]=new d.constructor(d.array.slice(0,i*d.itemSize),d.itemSize,d.normalized)}}return z.setIndex(o),z}function et(u){if(u.groups.length===0)return console.warn("THREE.BufferGeometryUtils.mergeGroups(): No groups are defined. Nothing to merge."),u;let e=u.groups;if(e=e.sort((i,n)=>i.materialIndex!==n.materialIndex?i.materialIndex-n.materialIndex:i.start-n.start),u.getIndex()===null){const i=u.getAttribute("position"),n=[];for(let l=0;l<i.count;l+=3)n.push(l,l+1,l+2);u.setIndex(n)}const t=u.getIndex(),r=[];for(let i=0;i<e.length;i++){const n=e[i],l=n.start,f=l+n.count;for(let o=l;o<f;o++)r.push(t.getX(o))}u.dispose(),u.setIndex(r);let a=0;for(let i=0;i<e.length;i++){const n=e[i];n.start=a,a+=n.count}let s=e[0];u.groups=[s];for(let i=1;i<e.length;i++){const n=e[i];s.materialIndex===n.materialIndex?s.count+=n.count:(s=n,u.groups.push(s))}return u}class tt{constructor(e=.1,t=6){this.maxEdgeLength=e,this.maxIterations=t}modify(e){e.index!==null&&(e=e.toNonIndexed());const t=this.maxIterations,r=this.maxEdgeLength*this.maxEdgeLength,a=new P,s=new P,i=new P,n=new P,l=[a,s,i,n],f=new P,o=new P,h=new P,m=new P,c=[f,o,h,m],b=new V,p=new V,g=new V,z=new V,x=[b,p,g,z],C=new T,v=new T,d=new T,F=new T,_=[C,v,d,F],B=new T,U=new T,O=new T,W=new T,ie=[B,U,O,W],S=e.attributes,N=S.normal!==void 0,I=S.color!==void 0,w=S.uv!==void 0,D=S.uv1!==void 0;let q=S.position.array,re=N?S.normal.array:null,oe=I?S.color.array:null,ae=w?S.uv.array:null,ne=D?S.uv1.array:null,X=q,K=re,$=oe,Z=ae,J=ne,ge=0,me=!0;function H(M,y,k){const G=l[M],L=l[y],Q=l[k];if(X.push(G.x,G.y,G.z),X.push(L.x,L.y,L.z),X.push(Q.x,Q.y,Q.z),N){const A=c[M],E=c[y],R=c[k];K.push(A.x,A.y,A.z),K.push(E.x,E.y,E.z),K.push(R.x,R.y,R.z)}if(I){const A=x[M],E=x[y],R=x[k];$.push(A.r,A.g,A.b),$.push(E.r,E.g,E.b),$.push(R.r,R.g,R.b)}if(w){const A=_[M],E=_[y],R=_[k];Z.push(A.x,A.y),Z.push(E.x,E.y),Z.push(R.x,R.y)}if(D){const A=ie[M],E=ie[y],R=ie[k];J.push(A.x,A.y),J.push(E.x,E.y),J.push(R.x,R.y)}}for(;me&&ge<t;){ge++,me=!1,q=X,X=[],N&&(re=K,K=[]),I&&(oe=$,$=[]),w&&(ae=Z,Z=[]),D&&(ne=J,J=[]);for(let M=0,y=0,k=q.length;M<k;M+=9,y+=6){a.fromArray(q,M+0),s.fromArray(q,M+3),i.fromArray(q,M+6),N&&(f.fromArray(re,M+0),o.fromArray(re,M+3),h.fromArray(re,M+6)),I&&(b.fromArray(oe,M+0),p.fromArray(oe,M+3),g.fromArray(oe,M+6)),w&&(C.fromArray(ae,y+0),v.fromArray(ae,y+2),d.fromArray(ae,y+4)),D&&(B.fromArray(ne,y+0),U.fromArray(ne,y+2),O.fromArray(ne,y+4));const G=a.distanceToSquared(s),L=s.distanceToSquared(i),Q=a.distanceToSquared(i);G>r||L>r||Q>r?(me=!0,G>=L&&G>=Q?(n.lerpVectors(a,s,.5),N&&m.lerpVectors(f,o,.5),I&&z.lerpColors(b,p,.5),w&&F.lerpVectors(C,v,.5),D&&W.lerpVectors(B,U,.5),H(0,3,2),H(3,1,2)):L>=G&&L>=Q?(n.lerpVectors(s,i,.5),N&&m.lerpVectors(o,h,.5),I&&z.lerpColors(p,g,.5),w&&F.lerpVectors(v,d,.5),D&&W.lerpVectors(U,O,.5),H(0,1,3),H(3,2,0)):(n.lerpVectors(a,i,.5),N&&m.lerpVectors(f,h,.5),I&&z.lerpColors(b,g,.5),w&&F.lerpVectors(C,d,.5),D&&W.lerpVectors(B,O,.5),H(0,1,3),H(3,1,2))):H(0,1,2)}}const Y=new pe;return Y.setAttribute("position",new j(X,3)),N&&Y.setAttribute("normal",new j(K,3)),I&&Y.setAttribute("color",new j($,3)),w&&Y.setAttribute("uv",new j(Z,2)),D&&Y.setAttribute("uv1",new j(J,2)),Y}}class st extends Te{constructor(e){super(e)}load(e,t,r,a){const s=this,i=new _e(this.manager);i.setPath(this.path),i.setRequestHeader(this.requestHeader),i.setWithCredentials(this.withCredentials),i.load(e,function(n){const l=s.parse(JSON.parse(n));t&&t(l)},r,a)}parse(e){return new Ge(e)}}class Ge{constructor(e){this.isFont=!0,this.type="Font",this.data=e}generateShapes(e,t=100){const r=[],a=Le(e,t,this.data);for(let s=0,i=a.length;s<i;s++)r.push(...a[s].toShapes());return r}}function Le(u,e,t){const r=Array.from(u),a=e/t.resolution,s=(t.boundingBox.yMax-t.boundingBox.yMin+t.underlineThickness)*a,i=[];let n=0,l=0;for(let f=0;f<r.length;f++){const o=r[f];if(o===`
`)n=0,l-=s;else{const h=Ve(o,a,n,l,t);n+=h.offsetX,i.push(h.path)}}return i}function Ve(u,e,t,r,a){const s=a.glyphs[u]||a.glyphs["?"];if(!s){console.error('THREE.Font: character "'+u+'" does not exists in font family '+a.familyName+".");return}const i=new Me;let n,l,f,o,h,m,c,b;if(s.o){const p=s._cachedOutline||(s._cachedOutline=s.o.split(" "));for(let g=0,z=p.length;g<z;)switch(p[g++]){case"m":n=p[g++]*e+t,l=p[g++]*e+r,i.moveTo(n,l);break;case"l":n=p[g++]*e+t,l=p[g++]*e+r,i.lineTo(n,l);break;case"q":f=p[g++]*e+t,o=p[g++]*e+r,h=p[g++]*e+t,m=p[g++]*e+r,i.quadraticCurveTo(h,m,f,o);break;case"b":f=p[g++]*e+t,o=p[g++]*e+r,h=p[g++]*e+t,m=p[g++]*e+r,c=p[g++]*e+t,b=p[g++]*e+r,i.bezierCurveTo(h,m,c,b,f,o);break}}return{offsetX:s.ha*e,path:i}}const fe={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};class se{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}const He=new Se(-1,1,1,-1,0,1);class ke extends pe{constructor(){super(),this.setAttribute("position",new j([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new j([0,2,0,0,2,0],2))}}const Qe=new ke;class de{constructor(e){this._mesh=new Ce(Qe,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,He)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}class je extends se{constructor(e,t="tDiffuse"){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof ee?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=ce.clone(e.uniforms),this.material=new ee({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new de(this.material)}render(e,t,r){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=r.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}class ve extends se{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,r){const a=e.getContext(),s=e.state;s.buffers.color.setMask(!1),s.buffers.depth.setMask(!1),s.buffers.color.setLocked(!0),s.buffers.depth.setLocked(!0);let i,n;this.inverse?(i=0,n=1):(i=1,n=0),s.buffers.stencil.setTest(!0),s.buffers.stencil.setOp(a.REPLACE,a.REPLACE,a.REPLACE),s.buffers.stencil.setFunc(a.ALWAYS,i,4294967295),s.buffers.stencil.setClear(n),s.buffers.stencil.setLocked(!0),e.setRenderTarget(r),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),s.buffers.color.setLocked(!1),s.buffers.depth.setLocked(!1),s.buffers.color.setMask(!0),s.buffers.depth.setMask(!0),s.buffers.stencil.setLocked(!1),s.buffers.stencil.setFunc(a.EQUAL,1,4294967295),s.buffers.stencil.setOp(a.KEEP,a.KEEP,a.KEEP),s.buffers.stencil.setLocked(!0)}}class We extends se{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}}class qe{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){const r=e.getSize(new T);this._width=r.width,this._height=r.height,t=new ue(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:he}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new je(fe),this.copyPass.material.blending=we,this.clock=new ye}swapBuffers(){const e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){const t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());const t=this.renderer.getRenderTarget();let r=!1;for(let a=0,s=this.passes.length;a<s;a++){const i=this.passes[a];if(i.enabled!==!1){if(i.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(a),i.render(this.renderer,this.writeBuffer,this.readBuffer,e,r),i.needsSwap){if(r){const n=this.renderer.getContext(),l=this.renderer.state.buffers.stencil;l.setFunc(n.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),l.setFunc(n.EQUAL,1,4294967295)}this.swapBuffers()}ve!==void 0&&(i instanceof ve?r=!0:i instanceof We&&(r=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){const t=this.renderer.getSize(new T);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;const r=this._width*this._pixelRatio,a=this._height*this._pixelRatio;this.renderTarget1.setSize(r,a),this.renderTarget2.setSize(r,a);for(let s=0;s<this.passes.length;s++)this.passes[s].setSize(r,a)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}}const it=Object.freeze(Object.defineProperty({__proto__:null,EffectComposer:qe},Symbol.toStringTag,{value:"Module"}));class Xe extends se{constructor(e,t,r=null,a=null,s=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=r,this.clearColor=a,this.clearAlpha=s,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this._oldClearColor=new V}render(e,t,r){const a=e.autoClear;e.autoClear=!1;let s,i;this.overrideMaterial!==null&&(i=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(s=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:r),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(s),this.overrideMaterial!==null&&(this.scene.overrideMaterial=i),e.autoClear=a}}const rt=Object.freeze(Object.defineProperty({__proto__:null,RenderPass:Xe},Symbol.toStringTag,{value:"Module"})),Ke={uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new V(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};class te extends se{constructor(e,t=1,r,a){super(),this.strength=t,this.radius=r,this.threshold=a,this.resolution=e!==void 0?new T(e.x,e.y):new T(256,256),this.clearColor=new V(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let s=Math.round(this.resolution.x/2),i=Math.round(this.resolution.y/2);this.renderTargetBright=new ue(s,i,{type:he}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let o=0;o<this.nMips;o++){const h=new ue(s,i,{type:he});h.texture.name="UnrealBloomPass.h"+o,h.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(h);const m=new ue(s,i,{type:he});m.texture.name="UnrealBloomPass.v"+o,m.texture.generateMipmaps=!1,this.renderTargetsVertical.push(m),s=Math.round(s/2),i=Math.round(i/2)}const n=Ke;this.highPassUniforms=ce.clone(n.uniforms),this.highPassUniforms.luminosityThreshold.value=a,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new ee({uniforms:this.highPassUniforms,vertexShader:n.vertexShader,fragmentShader:n.fragmentShader}),this.separableBlurMaterials=[];const l=[3,5,7,9,11];s=Math.round(this.resolution.x/2),i=Math.round(this.resolution.y/2);for(let o=0;o<this.nMips;o++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[o])),this.separableBlurMaterials[o].uniforms.invSize.value=new T(1/s,1/i),s=Math.round(s/2),i=Math.round(i/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;const f=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=f,this.bloomTintColors=[new P(1,1,1),new P(1,1,1),new P(1,1,1),new P(1,1,1),new P(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=ce.clone(fe.uniforms),this.blendMaterial=new ee({uniforms:this.copyUniforms,vertexShader:fe.vertexShader,fragmentShader:fe.fragmentShader,blending:Ae,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new V,this._oldClearAlpha=1,this._basic=new Ee,this._fsQuad=new de(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let r=Math.round(e/2),a=Math.round(t/2);this.renderTargetBright.setSize(r,a);for(let s=0;s<this.nMips;s++)this.renderTargetsHorizontal[s].setSize(r,a),this.renderTargetsVertical[s].setSize(r,a),this.separableBlurMaterials[s].uniforms.invSize.value=new T(1/r,1/a),r=Math.round(r/2),a=Math.round(a/2)}render(e,t,r,a,s){e.getClearColor(this._oldClearColor),this._oldClearAlpha=e.getClearAlpha();const i=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),s&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=r.texture,e.setRenderTarget(null),e.clear(),this._fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=r.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this._fsQuad.render(e);let n=this.renderTargetBright;for(let l=0;l<this.nMips;l++)this._fsQuad.material=this.separableBlurMaterials[l],this.separableBlurMaterials[l].uniforms.colorTexture.value=n.texture,this.separableBlurMaterials[l].uniforms.direction.value=te.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[l]),e.clear(),this._fsQuad.render(e),this.separableBlurMaterials[l].uniforms.colorTexture.value=this.renderTargetsHorizontal[l].texture,this.separableBlurMaterials[l].uniforms.direction.value=te.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[l]),e.clear(),this._fsQuad.render(e),n=this.renderTargetsVertical[l];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,s&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(r),this._fsQuad.render(e)),e.setClearColor(this._oldClearColor,this._oldClearAlpha),e.autoClear=i}_getSeparableBlurMaterial(e){const t=[];for(let r=0;r<e;r++)t.push(.39894*Math.exp(-.5*r*r/(e*e))/e);return new ee({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new T(.5,.5)},direction:{value:new T(.5,.5)},gaussianCoefficients:{value:t}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float gaussianCoefficients[KERNEL_RADIUS];

				void main() {
					float weightSum = gaussianCoefficients[0];
					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianCoefficients[i];
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`})}_getCompositeMaterial(e){return new ee({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`})}}te.BlurDirectionX=new T(1,0);te.BlurDirectionY=new T(0,1);const ot=Object.freeze(Object.defineProperty({__proto__:null,UnrealBloomPass:te},Symbol.toStringTag,{value:"Module"})),le={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#elif defined( CUSTOM_TONE_MAPPING )

				gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};class $e extends se{constructor(){super(),this.uniforms=ce.clone(le.uniforms),this.material=new Re({name:le.name,uniforms:this.uniforms,vertexShader:le.vertexShader,fragmentShader:le.fragmentShader}),this._fsQuad=new de(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,r){this.uniforms.tDiffuse.value=r.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},Pe.getTransfer(this._outputColorSpace)===Be&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===Ue?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===ze?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===Fe?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Ne?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===Ie?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===Oe?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===De&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}const at=Object.freeze(Object.defineProperty({__proto__:null,OutputPass:$e},Symbol.toStringTag,{value:"Module"}));export{it as E,st as F,at as O,rt as R,tt as T,ot as U,et as a,Ye as b,Je as m};
