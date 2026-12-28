/* desenha TOLEDO em letras de vidro sobre a foto; sem WebGL2 no aparelho, fica a letra branca */
import{vidrar,LARGURAS}from'./letras.js';
const q=document.querySelector('#quadro'),img=q.querySelector('img'),t=q.querySelector('.letra'),f=q.querySelector('.frase-l'),cv=q.querySelector('canvas');
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches,luz={x:-.55,y:-.85,p:[0,0,0]};
let v=null,chave='',passou=false;
function desenha(){
 const k=q.offsetWidth/2560;if(k<.02)return;
 const vis=q.parentNode.clientWidth/k,cel=vis<1700,x=cel?.6:.5;q.style.setProperty('--fx',x);
 const alvo=Math.min(vis,2560)*(cel?.9:.8);let s=cel?390:500,w=0,e;
 for(e of LARGURAS){t.style.fontStretch=e+'%';t.style.fontSize=s+'px';w=t.getComputedTextLength();if(w<=alvo)break}
 if(w>alvo){s*=alvo/w;t.style.fontSize=s+'px';w=alvo}
 /* o nome fica sempre entre a marca, em cima, e o cartão, embaixo; em tela baixa ele sobe e, se precisar, diminui */
 const pe=e=>document.querySelector(e),alto=(pe('.marca').offsetTop+pe('.marca').offsetHeight+10)/k,baixo=(pe('.cartao').offsetTop-20)/k;
 let y=Math.min(cel?760:800,baixo),g=cel?vis*.085:112;const cabe=Math.min(1,(y-alto)/(s*.69+g*1.2));s*=cabe;w*=cabe;g*=cabe;t.style.fontSize=s+'px';
 const cap=s*.69;t.setAttribute('x',x*2560);t.setAttribute('y',y);
 f.textContent='Um dia em';f.style.fontSize=g+'px';f.setAttribute('x',x*2560-w/2+8);f.setAttribute('y',y-cap-g*.36);
 const c=[w,s,k,x,y,img.currentSrc,devicePixelRatio].join();if(c===chave)return;chave=c;v?.fim();v=null;
 try{v=vidrar({nome:'TOLEDO',x:x*2560,y,w,s,cap,e,k,cv,img})}catch(erro){console.warn(erro)}
 q.classList.toggle('vidrada',!!v);q.classList.add('pronto');if(!v)return;v.pinta(luz);
 if(!passou&&!calmo){passou=true;const r=cv.animate(null,{duration:1900,delay:850}),anda=()=>{const p=r.effect.getComputedTiming().progress;if(v&&p!=null)v.pinta({...luz,faixa:v.R[0]-300+(v.R[2]+800)*p});if(r.playState==='finished'||r.playState==='idle')v?.pinta(luz);else requestAnimationFrame(anda)};requestAnimationFrame(anda)}
}
const quando=()=>Promise.all([img.decode().catch(()=>{}),document.fonts.load('900 100px Archivo').catch(()=>{}),document.fonts.load('700 100px Urbanist').catch(()=>{})]).then(desenha);
quando();img.addEventListener('load',quando);addEventListener('resize',quando);
