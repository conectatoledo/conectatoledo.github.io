/* Letras de vidro: mede a distância de cada ponto até a borda da letra e, com ela, curva a foto de trás como uma lente.
   Tudo é desenhado uma vez (e de novo só quando a luz anda). Sem WebGL2 no aparelho, fica a letra branca comum. */
export const LARGURAS=[125,112.5,100,87.5,75,62.5];
const PALAVRA={125:'expanded',112.5:'semi-expanded',100:'normal',87.5:'semi-condensed',75:'condensed',62.5:'extra-condensed'};
const VS=`#version 300 es
in vec2 a;out vec2 v;void main(){v=a*vec2(.5,-.5)+.5;gl_Position=vec4(a,0.,1.);}`;
/* ajuste do vidro: curva da borda, aumento, fosco do miolo, véu branco (alto e baixo), profundidade e sombra */
const AJUSTE={DOBRA:'90.',LUPA:'14.',FOSCO:'8.',VEU1:'.43',VEU2:'.21',FUNDO:'.18',SOMBRA:'.38'};
const FS=`#version 300 es
precision highp float;precision highp sampler2D;
in vec2 v;out vec4 o;
uniform sampler2D D,F;      // distância até a borda; foto de trás
uniform vec4 R,Q;           // retângulo do desenho e da foto, na medida da foto
uniform vec3 P;             // luz do mouse: x, y e força
uniform vec2 L,A;           // de onde vem a luz; topo e altura das letras
uniform float B,X,E,H;      // chanfro; faixa de luz; pontos por medida; passo da distância
float d(vec2 u){return texture(D,(u-R.xy)/R.zw).r;}
vec3 f(vec2 u,float l){return textureLod(F,(u-Q.xy)/Q.zw,l).rgb;}
vec3 fosco(vec2 u,float r){vec3 s=vec3(0.);float l=max(0.,log2(r*E*.6));
 for(int i=0;i<20;i++){float q=sqrt((float(i)+.5)/20.),t=float(i)*2.39996;s+=f(u+r*q*vec2(cos(t),sin(t)),l);}return s/20.;}
void main(){
 vec2 u=R.xy+v*R.zw,e=vec2(H,0.);float s=d(u),w=max(fwidth(s),.3);
 vec2 g=vec2(d(u+e.xy)-d(u-e.xy),d(u+e.yx)-d(u-e.yx))/(2.*H);
 float b=1.-clamp(s/B,0.,1.),b2=b*b,sn=sin(b2*1.35),y=clamp((u.y-A.x)/A.y,0.,1.);
 vec2 fora=-g;vec3 n=normalize(vec3(fora*sn,cos(b2*1.35)));vec2 l2=normalize(L);
 // a foto passa por dentro: levemente fosca no miolo, dobrada e nítida perto da borda
 vec2 r=fora*b2*b*DOBRA,m=vec2(0.,-LUPA);
 vec3 c=vec3(fosco(u+m+r*.9,FOSCO*(1.-b*.8)).r,fosco(u+m+r,FOSCO*(1.-b*.8)).g,fosco(u+m+r*1.1,FOSCO*(1.-b*.8)).b);
 float lu=dot(c,vec3(.3,.59,.11));c=mix(vec3(lu),c,1.28)*1.04;
 // véu branco em diagonal, igual ao dos cartões
 float k=clamp((u.x-R.x)/R.z*.35+y*.65,0.,1.),veu=mix(VEU1,VEU2,smoothstep(0.,.75,k));
 c=mix(c,vec3(1.),veu);
 // brilho que nasce na borda e some para dentro
 float li=dot(fora,l2);c=mix(c,vec3(1.),b2*b*(.30+.34*max(li,0.)+.16*max(-li,0.)));
 c*=1.-FUNDO*b2*smoothstep(.2,1.,-li);
 // reflexo da luz na curva
 vec3 h=normalize(normalize(vec3(l2,.75))+vec3(0.,0.,1.));c+=vec3(1.)*pow(max(dot(n,h),0.),70.)*.75*smoothstep(.02,.3,b);
 vec3 h2=normalize(normalize(vec3(-l2,.9))+vec3(0.,0.,1.));c+=vec3(.85,.95,1.)*pow(max(dot(n,h2),0.),60.)*.34*smoothstep(.02,.3,b);
 // fio brilhante no contorno
 float fio=smoothstep(0.,w,s)*(1.-smoothstep(w*1.1+.7,w*2.+2.2,s));c=mix(c,vec3(1.),fio*(.55+.45*max(li,0.)+.28*max(-li,0.)));
 // luz do mouse e faixa que passa na abertura
 float dm=length(u-P.xy);c+=vec3(1.)*P.z*exp(-dm*dm/70000.)*(.20+.55*b2);
 float fx=(u.x+(A.x+A.y-u.y)*.45-X)/95.;c+=vec3(1.)*exp(-fx*fx)*(.40+.35*b2);
 c=clamp(c,0.,1.);
 float cob=smoothstep(-.5*w,.5*w,s);
 // sombra macia, só para baixo
 float so=SOMBRA*smoothstep(-52.,16.,d(u-vec2(0.,24.)))+.16*smoothstep(-9.,3.,s);
 o=vec4(c*cob+vec3(.015,.07,.2)*so*(1.-cob),cob+so*(1.-cob));}`.replace(/DOBRA|LUPA|FOSCO|VEU1|VEU2|FUNDO|SOMBRA/g,k=>AJUSTE[k]);
let G=null;
function gpu(){if(G&&!G.gl.isContextLost())return G;const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{premultipliedAlpha:true,antialias:false,alpha:true});if(!gl)return null;
 const p=gl.createProgram();for(const[t,x]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const s=gl.createShader(t);gl.shaderSource(s,x);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(s));return null}gl.attachShader(p,s)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))return null;gl.useProgram(p);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const u={};for(const n of['D','F','R','Q','P','L','A','B','X','E','H'])u[n]=gl.getUniformLocation(p,n);gl.uniform1i(u.D,0);gl.uniform1i(u.F,1);
 return G={cv,gl,u}}
/* distância exata até a borda, respeitando o contorno suavizado da letra */
const INF=1e20;
function linha(q,o,p,n,f,v,z){v[0]=0;z[0]=-INF;z[1]=INF;f[0]=q[o];for(let i=1,k=0,s=0;i<n;i++){f[i]=q[o+i*p];const i2=i*i;do{const r=v[k];s=(f[i]-f[r]+i2-r*r)/(i-r)/2}while(s<=z[k]&&--k>-1);k++;v[k]=i;z[k]=s;z[k+1]=INF}
 for(let i=0,k=0;i<n;i++){while(z[k+1]<i)k++;const r=v[k],d=i-r;q[o+i*p]=f[r]+d*d}}
function borda(cob,w,h,esc){const n=w*h,fo=new Float64Array(n),de=new Float64Array(n),m=Math.max(w,h),f=new Float64Array(m),v=new Uint16Array(m),z=new Float64Array(m+1);
 for(let i=0;i<n;i++){const a=cob(i);if(a>=1){fo[i]=0;de[i]=INF}else if(a<=0){fo[i]=INF;de[i]=0}else{const d=.5-a;fo[i]=d>0?d*d:0;de[i]=d<0?d*d:0}}
 for(const g of[fo,de]){for(let x=0;x<w;x++)linha(g,x,w,h,f,v,z);for(let y=0;y<h;y++)linha(g,y*w,1,w,f,v,z)}
 const s=new Float32Array(n);for(let i=0;i<n;i++)s[i]=Math.max(-200,Math.min(200,(Math.sqrt(de[i])-Math.sqrt(fo[i]))/esc));return s}
/* recua a letra e devolve a mesma medida: os cantos saem arredondados */
function distancia(px,w,h,esc,canto){const a=borda(i=>px[i*4+3]/255,w,h,esc),s=borda(i=>(a[i]-canto)*esc+.5,w,h,esc);for(let i=0;i<s.length;i++)s[i]+=canto;return alisa(alisa(s,w,h),w,h)}
/* média curta nas duas direções: tira o serrilhado dos brilhos nas curvas */
function alisa(s,w,h){const r=2,t=new Float32Array(s.length),x=(a,b,n,m,p,q)=>{for(let j=0;j<m;j++)for(let i=0;i<n;i++){let v=0;for(let k=-r;k<=r;k++)v+=a[j*q+Math.min(n-1,Math.max(0,i+k))*p];b[j*q+i*p]=v/(2*r+1)}};x(s,t,w,h,1,w);x(t,s,h,w,w,1);return s}
/* o: {cv, img, nome, x, y (linha de base), w, s (tamanho), cap, e (largura da letra), k (ponto da tela por medida), larg}; devolve o desenho pronto para receber a luz */
export function vidrar(o){const g=gpu();if(!g||!o.img.naturalWidth)return null;const{gl}=g,mx=Math.min(3,window.devicePixelRatio||1),B=Math.max(9,o.s*.084),canto=o.s*.034;
 const R=[o.x-o.w/2-70,o.y-o.cap-50,o.w+140,o.cap+140],esc=Math.min(1,1250/R[2]),dw=Math.round(R[2]*esc),dh=Math.round(R[3]*esc);
 const c=document.createElement('canvas');c.width=dw;c.height=dh;const q=c.getContext('2d',{willReadFrequently:true});q.scale(esc,esc);q.translate(-R[0],-R[1]);q.font=`${PALAVRA[o.e]} 900 ${o.s}px Archivo`;q.textAlign='center';q.fillText(o.nome,o.x,o.y);
 if(Math.abs(q.measureText(o.nome).width-o.w)>o.w*.03)return null;                                   // o aparelho não aceitou a largura da letra
 const sd=distancia(q.getImageData(0,0,dw,dh).data,dw,dh,esc,canto);
 // só o pedaço da foto que aparece atrás da palavra, já na medida da tela
 const Q=[Math.max(0,R[0]-90),Math.max(0,R[1]-90)];Q[2]=Math.min(2560,R[0]+R[2]+90)-Q[0];Q[3]=Math.min(2097,R[1]+R[3]+90)-Q[1];
 const E=Math.min(1.2,o.k*mx,2400/Q[2]),fc=document.createElement('canvas');fc.width=Math.round(Q[2]*E);fc.height=Math.round(Q[3]*E);const n=o.img.naturalWidth/2560;fc.getContext('2d').drawImage(o.img,Q[0]*n,Q[1]*n,Q[2]*n,Q[3]*n,0,0,fc.width,fc.height);
 const larg=Math.min(3200,Math.round(R[2]*o.k*mx)),alt=Math.round(larg*R[3]/R[2]);o.cv.width=larg;o.cv.height=alt;
 Object.assign(o.cv.style,{left:R[0]/25.6+'%',top:R[1]/20.97+'%',width:R[2]/25.6+'%',height:R[3]/20.97+'%'});o.cv.style.setProperty('--sobe',270/R[3]*100+'%');
 const tx=(un,fa)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+un);gl.bindTexture(gl.TEXTURE_2D,t);fa();for(const[a,b]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_MIN_FILTER,un?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,a,b);return t};
 const tD=tx(0,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.R16F,dw,dh,0,gl.RED,gl.FLOAT,sd)),tF=tx(1,()=>{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,fc);gl.generateMipmap(gl.TEXTURE_2D)}),ct=o.cv.getContext('2d');
 /* luz: {x,y} de -1 a 1 (de onde vem), p:[x,y,força] em medida da foto, faixa: posição da faixa de luz */
 let vivo=true;const pinta=({x=-.55,y=-.85,p=[0,0,0],faixa=-9999}={})=>{if(!vivo||gl.isContextLost())return;const{u}=g;if(g.cv.width!==larg||g.cv.height!==alt){g.cv.width=larg;g.cv.height=alt}gl.viewport(0,0,larg,alt);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tD);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tF);
  gl.uniform4f(u.R,...R);gl.uniform4f(u.Q,...Q);gl.uniform3f(u.P,...p);gl.uniform2f(u.L,x,y);gl.uniform2f(u.A,o.y-o.cap,o.cap);gl.uniform1f(u.B,B);gl.uniform1f(u.X,faixa);gl.uniform1f(u.E,E);gl.uniform1f(u.H,1.5/esc);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLES,0,3);ct.clearRect(0,0,larg,alt);ct.drawImage(g.cv,0,0)};
 return{pinta,R,fim(){vivo=false;gl.deleteTexture(tD);gl.deleteTexture(tF)}}}
