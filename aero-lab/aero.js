/* ===== Aerodynamic solvers (pure functions) ===== */
const AERO=(()=>{
const PI=Math.PI;
/* NACA 4-digit, cosine spacing, closed TE. Returns nodes TE→lower→LE→upper→TE */
function naca4(m,p,t,n=80){const xs=[];for(let i=0;i<=n;i++)xs.push(.5*(1-Math.cos(PI*i/n)));
 const pt=(x,s)=>{const yt=5*t*(.2969*Math.sqrt(x)-.126*x-.3516*x*x+.2843*x**3-.1036*x**4);let yc=0,dy=0;
  if(m>0&&p>0){if(x<p){yc=m/(p*p)*(2*p*x-x*x);dy=2*m/(p*p)*(p-x)}else{yc=m/((1-p)**2)*((1-2*p)+2*p*x-x*x);dy=2*m/((1-p)**2)*(p-x)}}
  const th=Math.atan(dy);return[x-s*yt*Math.sin(th),yc+s*yt*Math.cos(th)]};
 const X=[],Y=[];for(let i=n;i>=0;i--){const q=pt(xs[i],-1);X.push(q[0]);Y.push(q[1])}
 for(let i=1;i<=n;i++){const q=pt(xs[i],1);X.push(q[0]);Y.push(q[1])}
 X[0]=X[X.length-1]=1;Y[0]=Y[Y.length-1]=(Y[0]+Y[Y.length-1])/2;return{X,Y}}
/* Selig-format text (TE upper→LE→TE lower) → our order */
function parseSelig(txt){const pts=[];for(const l of txt.split(/\r?\n/)){const m=l.trim().split(/[\s,;]+/).map(Number);if(m.length>=2&&m.every(Number.isFinite)&&Math.abs(m[0])<=1.5)pts.push([m[0],m[1]])}
 if(pts.length<20)return null;let mn=0;pts.forEach((p,i)=>{if(p[0]<pts[mn][0])mn=i});const up=pts.slice(0,mn+1),lo=pts.slice(mn);
 const ordUp=up[0][0]>up[up.length-1][0];const U=ordUp?up.reverse():up,Lw=lo[0][0]<lo[lo.length-1][0]?lo.reverse():lo;
 const X=[],Y=[];Lw.forEach(p=>{X.push(p[0]);Y.push(p[1])});U.slice(1).forEach(p=>{X.push(p[0]);Y.push(p[1])});
 const yu=Y.slice(Lw.length),yl=Y.slice(0,Lw.length);if(Math.max(...yu)<Math.max(...yl))return{X:X.slice().reverse(),Y:Y.slice().reverse()};return{X,Y}}
function lu(A){const n=A.length,P=[...Array(n).keys()];for(let k=0;k<n;k++){let mx=k;for(let i=k+1;i<n;i++)if(Math.abs(A[i][k])>Math.abs(A[mx][k]))mx=i;
 if(mx!==k){[A[k],A[mx]]=[A[mx],A[k]];[P[k],P[mx]]=[P[mx],P[k]]}const akk=A[k][k];for(let i=k+1;i<n;i++){const f=A[i][k]/=akk;if(f){const Ai=A[i],Ak=A[k];for(let j=k+1;j<n;j++)Ai[j]-=f*Ak[j]}}}return{A,P}}
function luSolve({A,P},b){const n=A.length,y=new Float64Array(n);for(let i=0;i<n;i++){let s=b[P[i]];const Ai=A[i];for(let j=0;j<i;j++)s-=Ai[j]*y[j];y[i]=s}
 for(let i=n-1;i>=0;i--){let s=y[i];const Ai=A[i];for(let j=i+1;j<n;j++)s-=Ai[j]*y[j];y[i]=s/Ai[i]}return y}
/* Hess–Smith panel method. Geometry prep (α-independent) */
function prepare(G){const X=G.X,Y=G.Y,N=X.length-1,xm=new Float64Array(N),ym=new Float64Array(N),th=new Float64Array(N),len=new Float64Array(N);
 for(let i=0;i<N;i++){xm[i]=(X[i]+X[i+1])/2;ym[i]=(Y[i]+Y[i+1])/2;th[i]=Math.atan2(Y[i+1]-Y[i],X[i+1]-X[i]);len[i]=Math.hypot(X[i+1]-X[i],Y[i+1]-Y[i])}
 const S=[],Cc=[],LN=[],BE=[];
 for(let i=0;i<N;i++){const s=new Float64Array(N),c=new Float64Array(N),l=new Float64Array(N),b=new Float64Array(N);
  for(let j=0;j<N;j++){const d=th[i]-th[j];s[j]=Math.sin(d);c[j]=Math.cos(d);
   if(i===j){l[j]=0;b[j]=PI}else{const dx1=xm[i]-X[j],dy1=ym[i]-Y[j],dx2=xm[i]-X[j+1],dy2=ym[i]-Y[j+1];l[j]=Math.log(Math.hypot(dx2,dy2)/Math.hypot(dx1,dy1));b[j]=Math.atan2(dx1*dy2-dy1*dx2,dx2*dx1+dy2*dy1)}}
  S.push(s);Cc.push(c);LN.push(l);BE.push(b)}
 const A=[];const k2=1/(2*PI);
 for(let i=0;i<N;i++){const r=new Float64Array(N+1);let v=0;for(let j=0;j<N;j++){r[j]=k2*(S[i][j]*LN[i][j]+Cc[i][j]*BE[i][j]);v+=Cc[i][j]*LN[i][j]-S[i][j]*BE[i][j]}r[N]=k2*v;A.push(r)}
 const r=new Float64Array(N+1);for(const k of[0,N-1]){let v=0;for(let j=0;j<N;j++){r[j]+=k2*(S[k][j]*BE[k][j]-Cc[k][j]*LN[k][j]);v+=S[k][j]*LN[k][j]+Cc[k][j]*BE[k][j]}r[N]+=k2*v}A.push(r);
 return{N,X,Y,xm,ym,th,len,S,Cc,LN,BE,F:lu(A.map(a=>Array.from(a)))}}
function solve(P,adeg){const a=adeg*PI/180,N=P.N,b=new Float64Array(N+1);for(let i=0;i<N;i++)b[i]=Math.sin(P.th[i]-a);b[N]=-Math.cos(P.th[0]-a)-Math.cos(P.th[N-1]-a);
 const x=luSolve(P.F,b),g=x[N],k2=1/(2*PI),Cp=new Float64Array(N);let fx=0,fy=0,cm=0;
 for(let i=0;i<N;i++){let vt=Math.cos(P.th[i]-a),sq=0,sg=0;const S=P.S[i],C=P.Cc[i],LN=P.LN[i],BE=P.BE[i];for(let j=0;j<N;j++){sq+=x[j]*(S[j]*BE[j]-C[j]*LN[j]);sg+=S[j]*LN[j]+C[j]*BE[j]}vt+=k2*(sq+g*sg);Cp[i]=1-vt*vt;
  const nx=-Math.sin(P.th[i]),ny=Math.cos(P.th[i]),f=-Cp[i]*P.len[i];fx+=f*nx;fy+=f*ny;cm+=f*((P.xm[i]-.25)*ny-P.ym[i]*nx)*-1}
 const cl=fy*Math.cos(a)-fx*Math.sin(a);let per=0;for(let i=0;i<N;i++)per+=P.len[i];return{cl,clG:2*g*per,cm,Cp,q:x,cdp:fx*Math.cos(a)+fy*Math.sin(a)}}
/* compressibility */
const GAM=1.4;
const kt=(cp0,M)=>{if(M<=0)return cp0;const b=Math.sqrt(1-M*M);return cp0/(b+M*M/(1+b)*cp0/2)};
const cpStar=M=>2/(GAM*M*M)*(Math.pow((2+(GAM-1)*M*M)/(GAM+1),GAM/(GAM-1))-1);
function mcrit(cpmin0){let lo=.05,hi=.99;for(let k=0;k<50;k++){const m=(lo+hi)/2;if(kt(cpmin0,m)<cpStar(m))hi=m;else lo=m}return(lo+hi)/2}
/* ISA + Sutherland */
function isa(h){let T,p;if(h<=11000){T=288.15-.0065*h;p=101325*Math.pow(T/288.15,5.25588)}else{T=216.65;p=22632.1*Math.exp(-9.80665*(h-11000)/(287.053*T))}
 const rho=p/(287.053*T),a=Math.sqrt(GAM*287.053*T),mu=1.458e-6*T**1.5/(T+110.4);return{T,p,rho,a,mu}}
/* skin friction based profile-drag estimate */
function cdProfile(Re,tc,cl,clmd=.2){const cf=Re<5e5?1.328/Math.sqrt(Re):.074/Math.pow(Re,.2)-1742/Re;const FF=1+2*tc+60*tc**4;return 2*cf*FF+.0075*(cl-clmd)**2}
/* Prandtl lifting line (monoplane equation) */
function liftingLine({AR,lam,twist,a0,aL0,alpha,K=41}){const PI=Math.PI,b=1,S=b*b/AR,cr=2*S/(b*(1+lam)),M=[],rhs=[],th=[],ys=[],cs=[];
 for(let k=1;k<=K;k++){const t=k*PI/(K+1),y=-.5*Math.cos(t),c=cr*(1-(1-lam)*Math.abs(2*y)),ag=(alpha+twist*Math.abs(2*y))*PI/180;th.push(t);ys.push(y);cs.push(c);
  const r=[];for(let n=1;n<=K;n++)r.push(Math.sin(n*t)*(4*b/(a0*c)+n/Math.sin(t)));M.push(r);rhs.push(ag-aL0)}
 const A=luSolve(lu(M),rhs),CL=PI*AR*A[0];let s=0;for(let n=1;n<=K;n++)s+=n*A[n-1]*A[n-1];const CDi=PI*AR*s;
 const cl=th.map((t,k)=>{let g=0;for(let n=1;n<=K;n++)g+=A[n-1]*Math.sin(n*t);return 4*b*g/cs[k]});
 return{CL,CDi,e:CDi>1e-12?CL*CL/(PI*AR*CDi):1,ys,cs,cl,cr,S}}
/* DATCOM / Helmbold lift-curve slope with sweep (per rad) */
const datcom=(AR,sw,M,a0)=>{const b2=1-M*M,k=a0/(2*PI),t=Math.tan(sw*PI/180);return 2*PI*AR/(2+Math.sqrt(AR*AR*b2/(k*k)*(1+t*t/b2)+4))};
return{naca4,parseSelig,prepare,solve,kt,cpStar,mcrit,isa,cdProfile,liftingLine,datcom,lu,luSolve}})();
if(typeof module!=='undefined')module.exports=AERO;
if(typeof module!=="undefined")module.exports=AERO;
