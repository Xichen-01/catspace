// Rendering Lab 0.2. Scene presets are data; input and render lifecycle are shared.
const $=id=>document.getElementById(id);
const canvas=$('render'),scene=$('scene'),scroll=$('scroll'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const presets={
 orbit:{foreground:'./orbit-foreground.svg',image:'../../v4/assets/observatory.webp',compact:'../../v4/assets/observatory-compact.webp',index:'ORBIT — 01',back:'Beyond',front:'the veil.',heading:'在光的边缘',description:'远景、实时物体和文字共用一条滚动时间轴。移动指针或滚动，观察它们的空间关系。',chapters:['远处的光','穿过轨迹','另一侧'],material:0},
 garden:{foreground:'./garden-foreground.svg',image:'../hybrid-lab/garden.svg',compact:'../hybrid-lab/garden.svg',index:'GARDEN — 02',back:'Still',front:'growing.',heading:'万物有自己的时间',description:'以暖色、植物与地形取代星空。观察同一渲染系统如何呈现柔和的有机形态。',chapters:['林间微光','生长之中','静谧之处'],material:1}
};
const state={preset:'orbit',quality:'auto',paused:reduced.matches,progress:0,x:0,y:0,tx:0,ty:0,time:0,visible:true,lost:false,autoLow:innerWidth<=700,slowSamples:0};
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
let gl,program,buffer,uniforms={},raf=0,last=0,frames=0,sampleStart=0,activeQuality='static',dirty=true;
const vertex='attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const fragment=`
precision mediump float;
uniform vec2 res, look;
uniform float t, p, material, quality;
float hash(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*4375.8545);}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
void main(){
 vec2 uv=(2.*gl_FragCoord.xy-res)/res.y;
 float aspect=res.x/res.y;
 vec2 center=vec2(aspect<1.? .03:.27,.09+.18*p)+look*.075;
 vec2 q=(uv-center)/(aspect<1.? .52:.57);
 q*=1.-.13*p;
 float m=material;
 // Real-time ray intersection with a rotated ellipsoid (a genuine 3D surface).
 vec3 ro=vec3(q,3.),rd=vec3(0.,0.,-1.);
 float angle=.26+sin(t*.32)*.15+look.x*.3;
 ro.xy=rot(angle)*ro.xy; rd.xy=rot(angle)*rd.xy;
 ro.xz=rot(.45+p*.8+look.x*.4)*ro.xz; rd.xz=rot(.45+p*.8+look.x*.4)*rd.xz;
 vec3 radii=mix(vec3(.7,.7,.7),vec3(.55,.9,.42),m);
 vec3 o=ro/radii,d=rd/radii;float B=dot(o,d),C=dot(o,o)-1.,A=dot(d,d),disc=B*B-A*C;
 vec4 col=vec4(0.);
 // Thin animated orbital strokes and particles, composited behind object.
 vec2 ringq=rot(-.35+look.x*.15)*q;
 float ring=abs(length(ringq/vec2(1.17,.39)) - 1.);
 float orbit=exp(-ring*330.)*.75*(1.-m);
 vec2 leafq=rot(.65)*q;float line=abs(leafq.x-.18*sin(leafq.y*6.));
 float stem=exp(-line*110.)*smoothstep(-1.1,-.7,leafq.y)*(1.-smoothstep(.65,1.1,leafq.y))*.45*m;
 col=vec4(mix(vec3(.70,.83,1.),vec3(.86,.69,.36),m),max(orbit,stem));
 if(disc>=0.){
  float hit=(-B-sqrt(disc))/A;vec3 v=ro+hit*rd,n=normalize(v/(radii*radii));
  vec3 light=normalize(vec3(-.55,.72,1.));float diff=max(0.,dot(n,light));
  float rim=pow(1.-abs(dot(n,normalize(-rd))),2.7);
  float spec=pow(max(0.,dot(reflect(rd,n),light)),28.);
  float wave=sin(v.y*18.+sin(v.x*10.+t*.35)*2.+v.z*12.);
  float vein=sin(30.*v.y+4.*sin(v.x*13.));
  vec3 orbitBase=mix(vec3(.13,.26,.44),vec3(.80,.89,1.),.50+.50*wave);
  vec3 leafBase=mix(vec3(.19,.31,.17),vec3(.77,.79,.43),.5+.5*vein);
  vec3 base=mix(orbitBase,leafBase,m);
  vec3 rgb=base*(.32+.74*diff)+spec*.6+rim*mix(vec3(.28,.50,.75),vec3(.32,.23,.12),m);
  col=vec4(rgb,1.);
 }
 // Small moving points, independent of image asset.
 vec2 puv=uv*mix(7.,12.,quality);puv.y-=t*.085;
 vec2 cell=floor(puv), f=fract(puv)-.5;
 float rnd=hash(cell);
 vec2 shift=vec2(sin(t*.19+rnd*40.),cos(t*.16+rnd*20.))*.19;
 float point=(1.-smoothstep(.015,.055,length(f-shift)))*step(.91,rnd)*.55*(1.-col.a);
 col.rgb=mix(col.rgb,mix(vec3(.85,.92,1.),vec3(.92,.77,.46),m),point);
 col.a=max(col.a,point);
 gl_FragColor=col;
}`;
function compile(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const reason=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error(reason)}return sh}
function init(){
 try{
 gl=canvas.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,depth:false,stencil:false});
 if(!gl)throw Error('WebGL unavailable');
 program=gl.createProgram();const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment);
 gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);gl.deleteShader(vs);gl.deleteShader(fs);
 buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 for(const n of ['res','look','t','p','material','quality'])uniforms[n]=gl.getUniformLocation(program,n);
 state.lost=false;return true;
 }catch(e){console.warn('Rendering Lab fallback',e);state.lost=true;return false}
}
function applyQuality(){
 activeQuality=state.lost||state.quality==='static'?'static':state.quality==='auto'?(state.autoLow?'low':'high'):state.quality;
 scene.dataset.fallback=String(activeQuality==='static');canvas.style.display=activeQuality==='static'?'none':'block';
 $('mode').textContent=activeQuality==='static'?'CSS 静态':activeQuality==='low'?'WebGL 低':'WebGL 高';
 $('status').textContent=state.lost?'WebGL 不可用或上下文丢失；文字和 CSS 降级图形仍可使用。':activeQuality==='static'?'已启用静态模式。':state.quality==='auto'?'自动画质：按屏幕尺寸与连续低帧率采样降级。':'手动指定画质。';
 if(activeQuality==='static'){$('fps').textContent='—';$('pixels').textContent='—'}else resize();
 dirty=true;
}
function resize(){
 if(activeQuality==='static'||!gl)return;
 const r=scene.getBoundingClientRect(),d=activeQuality==='high'?Math.min(devicePixelRatio||1,1.5):.7;
 const w=Math.max(1,Math.floor(r.width*d)),h=Math.max(1,Math.floor(r.height*d));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
 $('pixels').textContent=w+'×'+h;dirty=true;
}
function select(key){
 if(!presets[key])return;
 state.preset=key;const c=presets[key];scene.dataset.scene=key;
 $('compact').srcset=c.compact;$('image').src=c.image;$('foreground').src=c.foreground;
 for(const n of ['index','back','front','heading','description'])$(n).textContent=c[n];
 document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.preset===key)));
 updateScroll();dirty=true;draw();
}
function updateScroll(){
 const rect=scroll.getBoundingClientRect(),span=Math.max(1,scroll.offsetHeight-scene.offsetHeight);
 state.progress=clamp(-rect.top/span,0,1);
 const c=presets[state.preset],i=Math.min(2,Math.floor(state.progress*3));
 $('chapter').innerHTML='CHAPTER 0'+(i+1)+'<br>'+c.chapters[i];
 $('phase').textContent='0'+(i+1)+' / '+['观察','靠近','穿越'][i];
 dirty=true;if(state.paused||activeQuality==='static'||reduced.matches)draw();schedule();
}
function draw(){
 const motion=activeQuality!=='static'&&!reduced.matches;
 const p=motion?state.progress:0;
 scene.style.setProperty('--p',p.toFixed(4));
 scene.style.setProperty('--dx',(motion?state.x*16-p*19:0)+'px');
 scene.style.setProperty('--dy',(motion?state.y*11:0)+'px');
 scene.style.setProperty('--zoom',motion?String(1+p*.06):'1');
 scene.style.setProperty('--fgx',(motion?state.x*42:0)+'px');scene.style.setProperty('--fgy',(motion?state.y*29:0)+'px');scene.style.setProperty('--fgscale',motion?String(1+p*.13):'1');scene.style.setProperty('--fgshift',(motion?-p*110:0)+'px');
 if(activeQuality==='static'||!gl||state.lost){dirty=false;return}
 gl.uniform2f(uniforms.res,canvas.width,canvas.height);gl.uniform2f(uniforms.look,state.x,state.y);
 gl.uniform1f(uniforms.t,reduced.matches?0:state.time);gl.uniform1f(uniforms.p,p);
 gl.uniform1f(uniforms.material,presets[state.preset].material);gl.uniform1f(uniforms.quality,activeQuality==='high'?1:0);
 gl.drawArrays(gl.TRIANGLE_STRIP,0,4);dirty=false;
}
function schedule(){if(!raf&&state.visible&&!document.hidden)raf=requestAnimationFrame(frame)}
function frame(now){
 raf=0;if(document.hidden||!state.visible){last=0;return}
 const dt=last?Math.min(.05,(now-last)/1000):0;last=now;
 const moving=!state.paused&&!reduced.matches&&activeQuality!=='static';
 if(moving){state.time+=dt;state.x+=(state.tx-state.x)*Math.min(1,dt*6);state.y+=(state.ty-state.y)*Math.min(1,dt*6);draw();
 if(!sampleStart)sampleStart=now;frames++;if(now-sampleStart>=1500){const fps=Math.round(frames*1000/(now-sampleStart));$('fps').textContent=String(fps);frames=0;sampleStart=now;
 if(state.quality==='auto'&&!state.autoLow){state.slowSamples=fps<38?state.slowSamples+1:0;if(state.slowSamples>=2){state.autoLow=true;applyQuality()}}}
 }else if(dirty)draw();
 if(moving)schedule();else last=0;
}
function pauseUI(){ $('pause').disabled=reduced.matches;$('pause').textContent=reduced.matches?'减少动态已启用':state.paused?'继续运动':'暂停运动';$('pause').setAttribute('aria-pressed',String(state.paused));if(state.paused)$('fps').textContent='—';frames=0;sampleStart=0;last=0;dirty=true;schedule()}
document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.preset)));
$('quality').addEventListener('change',e=>{state.quality=e.target.value;state.slowSamples=0;if(state.quality==='auto')state.autoLow=innerWidth<=700;applyQuality();draw();schedule()});
$('pause').addEventListener('click',()=>{state.paused=!state.paused;pauseUI()});
$('reset').addEventListener('click',()=>{state.x=state.y=state.tx=state.ty=state.time=0;scroll.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});dirty=true;draw();schedule()});
const layers=['image','back','object','foreground','front'];
const checks=Array.from(document.querySelectorAll('[data-layer]'));
function updateLayers(){
 for(const input of checks){scene.setAttribute('data-hide-'+input.dataset.layer,String(!input.checked))}
 const count=checks.filter(x=>x.checked).length;
 $('depthStatus').textContent=count===layers.length?'五个图层均显示。':'已显示 '+count+' / '+layers.length+' 个图层。';
}
checks.forEach(input=>input.addEventListener('change',updateLayers));updateLayers();
$('config').addEventListener('click',()=>$('settings').scrollIntoView({behavior:reduced.matches?'instant':'smooth'}));
scene.addEventListener('pointermove',e=>{if(state.paused||reduced.matches)return;const r=scene.getBoundingClientRect();state.tx=clamp((e.clientX-r.left)/r.width*2-1,-1,1);state.ty=clamp(1-(e.clientY-r.top)/r.height*2,-1,1);schedule()});
scene.addEventListener('pointerleave',()=>{state.tx=state.ty=0});
addEventListener('scroll',updateScroll,{passive:true});addEventListener('resize',()=>{resize();updateScroll();schedule()},{passive:true});
document.addEventListener('visibilitychange',()=>{last=0;frames=0;sampleStart=0;if(document.hidden){cancelAnimationFrame(raf);raf=0}else schedule()});
if('IntersectionObserver'in window)new IntersectionObserver(entries=>{state.visible=entries[0].isIntersecting;if(!state.visible){cancelAnimationFrame(raf);raf=0;last=0;frames=0;sampleStart=0;$('fps').textContent='—'}else schedule()}).observe(scene);
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();state.lost=true;applyQuality();draw()});
canvas.addEventListener('webglcontextrestored',()=>{init();applyQuality();draw();schedule()});
reduced.addEventListener?.('change',e=>{state.paused=e.matches;pauseUI()});
$('image').addEventListener('error',()=>{$('image').style.visibility='hidden';$('status').textContent='远景素材加载失败，保留实时物体与文字。'});
$('image').addEventListener('load',()=>{$('image').style.visibility='';});
$('foreground').addEventListener('error',()=>{$('foreground').style.visibility='hidden';$('status').textContent='前景素材加载失败，保留其他图层。'});
$('foreground').addEventListener('load',()=>{$('foreground').style.visibility='';});
init();applyQuality();select('orbit');pauseUI();updateScroll();schedule();
