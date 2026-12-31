const Lab=(()=>{
const LOGO='<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="lg" x1="0" x2="1"><stop offset="0" stop-color="#d9ad45"/><stop offset="1" stop-color="#f2cd72"/></linearGradient></defs><circle cx="24" cy="24" r="22" fill="#0e2142" stroke="#21406f"/><ellipse cx="24" cy="24" rx="19" ry="7" fill="none" stroke="#5cc8f2" stroke-width="1.2" transform="rotate(-25 24 24)"/><path d="M10 27 L38 17 L34 22 L25 24 L21 32 L18 32 L20 25 L13 27 Z" fill="url(#lg)"/></svg>';
const R=document.documentElement.dataset.root||'..';
function page(o){
 document.body.insertAdjacentHTML('afterbegin',`<header class="top"><div class="wrap"><a class="brand" href="${R}/">${LOGO}<span><b>معمل هندسة الطيران الافتراضي</b><small>استكشف الطيران والفضاء بالعربية</small></span></a>
 <nav aria-label="القائمة"><a href="${R}/#experiments">التجارب</a><a href="${R}/#applied">التطبيقية</a><a href="${R}/#coupled">المترابطة</a><a href="${R}/#discovery">الاكتشاف</a><a href="${R}/#paths">مسارات التعلم</a><a href="${R}/topics.html">المواضيع</a><a href="${R}/#reach">الأثر</a></nav></div></header>`);
 document.body.insertAdjacentHTML('beforeend',`<footer class="ft"><div class="wrap cols"><div><h4>معمل هندسة الطيران الافتراضي</h4><p>نماذج تعليمية مبسّطة للاستكشاف والتعلّم، وليست بديلًا عن التحليل الهندسي المعتمد.</p></div><div><h4>استكشف</h4><a href="${R}/stations/">محطات التحليل الخمس</a><a href="${R}/topics.html">كل المواضيع</a><a href="${R}/#experiments">كل التجارب</a></div><div><h4>عن المعمل</h4><a href="${R}/limits.html">أدلة النماذج وحدودها</a><a href="#">العودة للأعلى ↑</a></div></div><div class="wrap" style="margin-top:18px;font-size:13.5px">© 2026 معمل هندسة الطيران الافتراضي</div></footer>`);
}
const f=(v,d=2)=>Number.isFinite(v)?v.toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d}):'—';
function slider(box,o,cb){const id='s_'+o.id;const d=document.createElement('div');d.className='sl';
 d.innerHTML=`<label for="${id}"><span>${o.label}</span><output id="o_${o.id}"></output></label><input type="range" id="${id}" min="${o.min}" max="${o.max}" step="${o.step}" value="${o.val}">`;
 box.appendChild(d);const i=d.querySelector('input'),out=d.querySelector('output');
 const show=()=>{out.textContent=(o.fmt?o.fmt(+i.value):f(+i.value,o.dp??(o.step<1?(o.step<.1?2:1):0)))+(o.unit?' '+o.unit:'')};
 i.addEventListener('input',()=>{show();cb&&cb()});show();return{get:()=>+i.value,set:v=>{i.value=v;show()},el:i}}
function seg(box,items,val,cb){const d=document.createElement('div');d.className='seg';d.setAttribute('role','group');
 items.forEach(([k,t])=>{const b=document.createElement('button');b.type='button';b.textContent=t;b.dataset.k=k;if(k===val)b.classList.add('on');b.setAttribute('aria-pressed',k===val);
  b.onclick=()=>{d.querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});cb(k)};d.appendChild(b)});box.appendChild(d);return d}
let AB=null,LAST=null,KEL=null;
function kpis(el,arr){KEL=el;LAST=arr;if(!el.dataset.ab){el.dataset.ab=1;const bar=document.createElement('div');bar.className='abbar';bar.innerHTML='<button type="button" class="btn ghost" data-a="s">حفظ الإعداد الحالي كـ A</button><button type="button" class="btn ghost" data-a="r" disabled>استرجاع A</button><button type="button" class="btn ghost" data-a="c" disabled>مسح A</button><span class="abhint">احفظي إعدادًا، ثم غيّري المدخلات وقارني B بـ A</span>';el.before(bar);
  bar.onclick=e=>{const a=e.target.dataset.a;if(!a)return;if(a==='s'){AB={v:LAST.map(k=>k.v),inp:[...document.querySelectorAll('input[type=range]')].map(i=>[i.id,i.value])}}else if(a==='c')AB=null;else if(a==='r'&&AB){AB.inp.forEach(([id,v])=>{const i=document.getElementById(id);if(i){i.value=v;i.dispatchEvent(new Event('input'))}})}
  bar.querySelectorAll('[data-a=r],[data-a=c]').forEach(b=>b.disabled=!AB);kpis(KEL,LAST)}}
 el.innerHTML=arr.map((k,i)=>`<div><small>${k.l}</small><b class="${k.c||''}">${k.v}</b>${k.u?`<em>${k.u}</em>`:''}${AB&&AB.v[i]!==undefined?`<em class="ab">A: ${AB.v[i]}</em>`:''}</div>`).join('')}
function canvas(el,draw){const c=el.querySelector('canvas')||el.appendChild(document.createElement('canvas'));const ctx=c.getContext('2d');let W=0,H=0;
 const fit=()=>{const r=c.getBoundingClientRect(),dp=Math.min(2,devicePixelRatio||1);W=r.width;H=r.height;c.width=W*dp;c.height=H*dp;ctx.setTransform(dp,0,0,dp,0,0)};
 new ResizeObserver(()=>{fit();draw&&draw(ctx,W,H)}).observe(c);fit();return{ctx,get W(){return W},get H(){return H},c}}
function nice(a,b,n=5){const s=(b-a)/n,m=Math.pow(10,Math.floor(Math.log10(s))),k=[1,2,2.5,5,10].find(k=>k*m>=s)*m;const r=[];for(let v=Math.ceil(a/k)*k;v<=b+1e-9;v+=k)r.push(+v.toFixed(10));return r}
function plot(svg,o){const W=o.w||640,H=o.h||300,L=58,Rr=16,T=18,B=46;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.classList.add('plot');
 let xs=[],ys=[];o.series.forEach(s=>s.pts.forEach(p=>{if(Number.isFinite(p[0])&&Number.isFinite(p[1])){xs.push(p[0]);ys.push(p[1])}}));
 let [x0,x1]=o.xr||[Math.min(...xs),Math.max(...xs)],[y0,y1]=o.yr||[Math.min(...ys),Math.max(...ys)];if(y1-y0<1e-9){y1+=1;y0-=1}if(!(x1-x0>1e-9)){x1=(x0||0)+1;x0=(x0||0)-1}if(!o.yr){const p=(y1-y0)*.08;y0-=p;y1+=p}
 const X=v=>L+(v-x0)/(x1-x0)*(W-L-Rr),Y=v=>H-B-(v-y0)/(y1-y0)*(H-T-B);let g='';
 nice(x0,x1).forEach(v=>{g+=`<line x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${H-B}" stroke="#18325a"/><text x="${X(v)}" y="${H-B+17}" text-anchor="middle">${+v.toPrecision(4)}</text>`});
 nice(y0,y1).forEach(v=>{g+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#18325a"/><text x="${L-7}" y="${Y(v)+4}" text-anchor="end">${+v.toPrecision(4)}</text>`});
 (o.bands||[]).forEach(b=>{g+=`<rect x="${X(b[0])}" y="${T}" width="${X(b[1])-X(b[0])}" height="${H-T-B}" fill="${b[2]}"/>`});
 o.series.forEach(s=>{const d=s.pts.filter(p=>Number.isFinite(p[1])).map((p,i)=>(i?'L':'M')+X(p[0]).toFixed(1)+' '+Y(Math.max(y0,Math.min(y1,p[1]))).toFixed(1)).join('');
  if(s.dots)s.pts.forEach(p=>g+=`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="${s.r||3}" fill="${s.color}"/>`);else g+=`<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.wd||2.4}" ${s.dash?`stroke-dasharray="${s.dash}"`:''}/>`});
 (o.marks||[]).forEach(m=>{g+=`<circle cx="${X(m[0])}" cy="${Y(m[1])}" r="6" fill="${m[2]||'#f2cd72'}" stroke="#06101f" stroke-width="2"/>`});
 (o.vlines||[]).forEach(v=>{g+=`<line x1="${X(v[0])}" x2="${X(v[0])}" y1="${T}" y2="${H-B}" stroke="${v[1]}" stroke-width="2" stroke-dasharray="5 4"/>`});
 g+=`<text class="t" x="${(L+W-Rr)/2}" y="${H-8}" text-anchor="middle">${o.xl||''}</text><text class="t" transform="translate(14 ${(T+H-B)/2}) rotate(-90)" text-anchor="middle">${o.yl||''}</text>`;
 svg.innerHTML=g;return{X,Y}}
function legend(el,items){el.innerHTML=items.map(([c,t,d])=>`<span><i style="background:${c}${d?';opacity:.6':''}"></i>${t}</span>`).join('')}
function coach(el,name,role,txt){el.innerHTML=`<div class="av" aria-hidden="true">${name.replace(/^(م\.|د\.|أ\.)\s*/,'')[0]}</div><div><b>${name} · ${role}</b><p>${txt}</p></div>`}
return{page,slider,seg,kpis,canvas,plot,legend,coach,f,nice}})();
