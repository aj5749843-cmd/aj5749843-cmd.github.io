(()=>{const C=document.getElementById('hc');if(!window.THREE||!C)return;const R=new THREE.WebGLRenderer({canvas:C,antialias:true,alpha:true});R.setPixelRatio(Math.min(2,devicePixelRatio));
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(34,1,.1,100);cam.position.set(0,.35,4.2);
let run=!matchMedia('(prefers-reduced-motion: reduce)').matches;const pm=document.getElementById('pm');if(pm){pm.textContent=run?'⏸ إيقاف الحركة':'▶ تشغيل الحركة';pm.onclick=()=>{run=!run;pm.textContent=run?'⏸ إيقاف الحركة':'▶ تشغيل الحركة'}}
const L=new THREE.TextureLoader(),root=document.documentElement.dataset.root||'.',tx=n=>L.load(root+'/img/'+n);
const G=new THREE.Group();sc.add(G);G.rotation.z=.2;G.rotation.y=-2.44;
const sun=new THREE.Vector3(-1,.35,.6).normalize();
const earthMat=new THREE.ShaderMaterial({uniforms:{dayT:{value:tx('earth-day.jpg')},nightT:{value:tx('earth-night.jpg')},sun:{value:sun}},
vertexShader:'varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){vUv=uv;vN=normalize((modelMatrix*vec4(normal,0.)).xyz);vec4 w=modelMatrix*vec4(position,1.);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
fragmentShader:'uniform sampler2D dayT,nightT;uniform vec3 sun;varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){float d=dot(vN,sun);float m=smoothstep(-.18,.25,d);vec3 day=texture2D(dayT,vUv).rgb*(0.18+1.05*max(d,0.));vec3 nt=texture2D(nightT,vUv).rgb;vec3 night=nt*vec3(1.35,1.05,.6)*1.6+vec3(.01,.02,.05);vec3 c=mix(night,day,m);float f=pow(1.-max(dot(vN,vV),0.),3.);c+=vec3(.25,.55,1.)*f*.55;gl_FragColor=vec4(c,1.);}'});
const earth=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),earthMat);G.add(earth);
const cl=new THREE.Mesh(new THREE.SphereGeometry(1.012,72,48),new THREE.MeshLambertMaterial({color:0xffffff,alphaMap:tx('clouds.jpg'),transparent:true,opacity:.75,depthWrite:false}));G.add(cl);
sc.add(new THREE.AmbientLight(0x1a2a4a,.5));const dl=new THREE.DirectionalLight(0xffffff,1.25);dl.position.copy(sun).multiplyScalar(5);sc.add(dl);
const atm=new THREE.Mesh(new THREE.SphereGeometry(1.14,64,48),new THREE.ShaderMaterial({side:THREE.BackSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
vertexShader:'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
fragmentShader:'varying vec3 vN;void main(){float i=pow(.72-dot(vN,vec3(0,0,1.)),3.2);gl_FragColor=vec4(.3,.6,1.,1.)*i*.9;}'}));sc.add(atm);
// stars
const sg=new THREE.BufferGeometry(),sp=[];for(let i=0;i<1800;i++){const v=new THREE.Vector3(Math.random()*2-1,Math.random()*2-1,Math.random()*2-1).normalize().multiplyScalar(30+Math.random()*20);sp.push(v.x,v.y,v.z)}sg.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
sc.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xcfe0ff,size:.06,transparent:true,opacity:.8})));
// routes & planes
const ll=(la,lo,r=1)=>{const p=(90-la)*Math.PI/180,t=(lo+180)*Math.PI/180;return new THREE.Vector3(-r*Math.sin(p)*Math.cos(t),r*Math.cos(p),r*Math.sin(p)*Math.sin(t))};
const RT=[[24.7,46.7,51.5,-.1],[24.7,46.7,1.35,103.8],[25.3,55.3,40.6,-73.8],[21.5,39.2,30,31.2],[35.7,139.7,37.6,-122.4],[24.7,46.7,48.9,2.4],[-33.9,151.2,1.35,103.8],[26.3,50.1,13.7,100.5],[40.4,-3.7,-23.5,-46.6],[55.8,37.6,24.7,46.7]];
const ps=new THREE.Shape();ps.moveTo(0,.5);ps.lineTo(.08,.15);ps.lineTo(.5,-.05);ps.lineTo(.5,-.15);ps.lineTo(.07,-.02);ps.lineTo(.05,-.35);ps.lineTo(.18,-.45);ps.lineTo(.18,-.52);ps.lineTo(0,-.46);ps.lineTo(-.18,-.52);ps.lineTo(-.18,-.45);ps.lineTo(-.05,-.35);ps.lineTo(-.07,-.02);ps.lineTo(-.5,-.15);ps.lineTo(-.5,-.05);ps.lineTo(-.08,.15);ps.closePath();
const pg=new THREE.ShapeGeometry(ps);pg.rotateX(-Math.PI/2);pg.rotateY(Math.PI);const pmat=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide});
const planes=RT.map((r,i)=>{const a=ll(r[0],r[1]),b=ll(r[2],r[3]),pts=[];for(let k=0;k<=100;k++){const t=k/100,v=new THREE.Vector3().copy(a).lerp(b,t).normalize().multiplyScalar(1+.1*Math.sin(Math.PI*t)+.006);pts.push(v)}
 const lg=new THREE.BufferGeometry().setFromPoints(pts);const line=new THREE.Line(lg,new THREE.LineBasicMaterial({color:0xd9ad45,transparent:true,opacity:.45}));G.add(line);
 const m=new THREE.Mesh(pg,pmat);m.scale.setScalar(.085);G.add(m);const tg=new THREE.BufferGeometry(),tp=new Float32Array(40*3);tg.setAttribute('position',new THREE.BufferAttribute(tp,3));const tr=new THREE.Line(tg,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.55}));G.add(tr);
 return{pts,m,tr,tp,t:Math.random(),sp:.025+Math.random()*.02,hist:[]}});
const fit=()=>{const w=C.clientWidth,h=C.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;const narrow=w/h<1;cam.position.set(0,narrow?.1:.35,narrow?5.4:4.2);cam.lookAt(0,narrow?.05:.55,0);G.position.y=narrow?-.55:-.15;atm.position.y=G.position.y;cam.updateProjectionMatrix()};new ResizeObserver(fit).observe(C);fit();
let last=performance.now();(function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(run){G.rotation.y+=dt*.035;cl.rotation.y+=dt*.012;
 planes.forEach(p=>{p.t=(p.t+dt*p.sp)%1;const f=p.t*100,i=Math.floor(f),u=f-i,a=p.pts[i],b=p.pts[Math.min(100,i+1)],pos=new THREE.Vector3().copy(a).lerp(b,u);p.m.position.copy(pos);
  const nx=p.pts[Math.min(100,i+2)];p.m.up.copy(pos).normalize();p.m.lookAt(G.localToWorld(nx.clone()));p.hist.unshift(pos.clone());if(p.hist.length>40)p.hist.pop();if(p.t<.02)p.hist.length=1;
  for(let k=0;k<40;k++){const h=p.hist[Math.min(k,p.hist.length-1)];p.tp[k*3]=h.x;p.tp[k*3+1]=h.y;p.tp[k*3+2]=h.z}p.tr.geometry.attributes.position.needsUpdate=true})}
 R.render(sc,cam);requestAnimationFrame(loop)})(performance.now());})();
