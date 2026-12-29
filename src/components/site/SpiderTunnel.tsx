import { useEffect, useRef, useState } from 'react';

const W=480,H=270,G=224,P=90,STEP=1/120;
type Thing={x:number,y:number,kind:'coin'|'box'|'gap',taken?:boolean};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function SpiderTunnel(){
 const [open,setOpen]=useState(false),[mode,setMode]=useState<'intro'|'play'|'end'>('intro'),[score,setScore]=useState(0),[best,setBest]=useState(0);
 const canvas=useRef<HTMLCanvasElement>(null),held=useRef(false),pressed=useRef(false);
 useEffect(()=>{try{setBest(Number(localStorage.getItem('sipora-tunnel-best')||0));if(!sessionStorage.getItem('sipora-tunnel-seen'))setOpen(true)}catch{}},[]);
 const close=()=>{held.current=false;pressed.current=false;setOpen(false);setMode('intro');try{sessionStorage.setItem('sipora-tunnel-seen','1')}catch{}};
 const show=()=>{setMode('intro');setOpen(true)};
 useEffect(()=>{window.addEventListener('sipora-open-arcade',show);return()=>window.removeEventListener('sipora-open-arcade',show)},[]);
 useEffect(()=>{if(!open)return;const down=(e:KeyboardEvent)=>{if(e.code==='Escape'){close();return}if(mode==='play'&&(e.code==='Space'||e.code==='ArrowUp')){e.preventDefault();if(!e.repeat){held.current=true;pressed.current=true}}};const up=(e:KeyboardEvent)=>{if(e.code==='Space'||e.code==='ArrowUp')held.current=false};const blur=()=>{held.current=false;pressed.current=false};window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur)}},[open,mode]);
 useEffect(()=>{if(!open||mode!=='play')return;const c=canvas.current,ctx=c?.getContext('2d');if(!c||!ctx)return;
 const sprites:Record<string,HTMLImageElement>={};for(const name of ['run','jump','hang','idle']){const img=new Image();img.src='/sipo-spider/'+name+'.png';sprites[name]=img;}
 let frame=0,last=0,acc=0,dist=0,y=G,vy=0,ground=true,coyote=.1,buffer=0,hold=0,swing=0,anchor=0,scoreN=0,next=330,seed=12345,flash=0,dead=false,things:Thing[]=[];
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const spawn=()=>{while(next<dist+W+100){const x=next,kind=rand()<.38?'gap':'box';things.push({x,y:G,kind});for(let i=0;i<4;i++)things.push({x:x-76+i*23,y:G-42-Math.sin(i/3*Math.PI)*30,kind:'coin'});next+=220+rand()*90}};
 const end=()=>{if(dead)return;dead=true;setScore(scoreN);setBest(b=>{const n=Math.max(b,scoreN);try{localStorage.setItem('sipora-tunnel-best',String(n))}catch{}return n});setMode('end')};
 const step=(dt:number)=>{const speed=Math.min(290,135+dist*.009);dist+=speed*dt;spawn();if(pressed.current){buffer=.12;pressed.current=false}buffer=Math.max(0,buffer-dt);coyote=ground?.1:Math.max(0,coyote-dt);
 if(buffer>0&&coyote>0){vy=-335;ground=false;coyote=0;buffer=0;swing=0;hold=0;}
 if(held.current&&!ground){hold+=dt;if(hold>.14&&!swing&&vy> -100){swing=.001;anchor=dist+P+42;}}
 if(!held.current){hold=0;swing=0;}
 const oldY=y;if(swing){swing+=dt;const target=G-55-30*Math.sin(Math.min(1,swing/.7)*Math.PI);y+=(target-y)*Math.min(1,dt*9);vy=0;if(swing>.7)swing=0;}else{vy+=850*dt;y+=vy*dt;}
 const gap=things.some(t=>t.kind==='gap'&&dist+P>=t.x&&dist+P<t.x+68);ground=false;if(y>=G&&!gap&&oldY<=G+2){y=G;vy=0;ground=true;}
 if(y>H+15){end();return;}
 for(const t of things){const x=t.x-dist;if(t.kind==='coin'&&!t.taken&&Math.abs(x-P)<18&&Math.abs(t.y-(y-23))<25){t.taken=true;scoreN++;setScore(scoreN);flash=.2;}
 if(t.kind==='box'&&x<P+10&&x+30>P-9&&y>G-27&&y-40<G){end();return;}}
 things=things.filter(t=>t.x-dist>-100);flash=Math.max(0,flash-dt);
 };
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
 const draw=()=>{ctx.imageSmoothingEnabled=false;rect(0,0,W,H,'#101a30');
 // Distant windows, midground pipes and near track move at distinct speeds.
 for(let i=-1;i<10;i++){const x=i*64-(dist*.15%64);rect(x,40,62,160,'#17263e');rect(x+5,47,48,3,'#253a55');rect(x+12,62,4,120,'#20334c');rect(x+24,84,24,42,'#111e33');rect(x+27,88,18,3,'#35516b');rect(x+28,96,4,17,'#29445e');rect(x+36,96,5,17,'#29445e');}
 for(let i=-1;i<12;i++){const x=i*48-(dist*.38%48);rect(x,0,46,16,'#31435b');rect(x+2,16,40,5,'#203149');rect(x+6,21,5,13,'#40546c');rect(x+7,32,7,3,'#f4bc69');rect(x+29,25,10,3,'#65809a');}
 for(let i=-1;i<10;i++){const x=i*64-(dist%64);rect(x,G,63,7,'#8da0ae');rect(x,G+7,63,5,'#40566e');rect(x,G+12,63,35,'#1d3049');rect(x+8,G+17,30,3,'#2b4058');rect(x+5,G+2,3,3,'#455b70');}
 for(const t of things){const x=Math.round(t.x-dist);if(x<-80||x>W+30)continue;if(t.kind==='gap'){rect(x,G,68,46,'#080f20');rect(x,G,4,5,'#e2a454');rect(x+64,G,4,5,'#e2a454');}else if(t.kind==='box'){rect(x,G-32,30,32,'#101727');rect(x+2,G-30,26,28,'#aa5941');rect(x+5,G-27,20,4,'#ef9a5d');rect(x+5,G-19,20,3,'#723c35');rect(x+12,G-23,5,16,'#f1b66d');}else if(!t.taken){const glint=Math.round(Math.sin(dist*.08+x)*2);rect(x-7,t.y-7,14,14,'#8f5122');rect(x-5,t.y-8,10,14,'#ffcc52');rect(x-2,t.y-5,4,8,'#fff2a0');rect(x+5,t.y-8+glint,2,2,'#fff7cf');}}
 const py=Math.round(y);rect(P-12,G+1,25,3,'#243448');if(swing){ctx.strokeStyle='#d8f4ff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(Math.round(anchor-dist),15);ctx.lineTo(P+4,py-38);ctx.stroke();}
 const sprite=sprites[swing?'hang':ground?'run':'jump'];const bob=ground?Math.round(Math.sin(dist*.16)*1.5):0;if(sprite?.complete&&sprite.naturalWidth){const height=55,width=Math.round(height*sprite.naturalWidth/sprite.naturalHeight);ctx.drawImage(sprite,P-width/2,py-height+bob,width,height);}else{rect(P-9,py-40,18,20,'#e63b48');rect(P-7,py-20,14,20,'#28568c');}
 if(flash>0){rect(P+14,py-43,3,3,'#ffe38b');rect(P+20,py-36,3,3,'#ffe38b');}
 };
 const tick=(now:number)=>{if(dead)return;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;acc+=dt;while(acc>=STEP&&!dead){step(STEP);acc-=STEP}draw();if(!dead)frame=requestAnimationFrame(tick)};frame=requestAnimationFrame(tick);return()=>{cancelAnimationFrame(frame);held.current=false;pressed.current=false};
 },[open,mode]);
 const start=()=>{held.current=false;pressed.current=false;setScore(0);setMode('play')};
 return <><button onClick={show} className="fixed bottom-24 right-4 z-40 rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white shadow-lg md:bottom-5" aria-label="Open Spider Tunnel game">Spider Rush</button>
 {open&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3" role="dialog" aria-modal="true" aria-label="Spider Tunnel Rush" onClick={close}><div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-600 bg-[#101a30] text-white shadow-2xl" onClick={e=>e.stopPropagation()}>
 <div className="flex items-center justify-between px-4 py-3"><strong className="tracking-widest">SPIDER TUNNEL RUSH</strong><button className="rounded-full bg-slate-700 px-3 py-1" onClick={close} aria-label="Close game">✕</button></div>
 {mode==='play'?<><div className="flex justify-between px-4 pb-2 text-sm"><span>Coins: {score}</span><span>Best: {best}</span></div><canvas ref={canvas} width={W} height={H} className="block w-full touch-none select-none" style={{imageRendering:'pixelated'}} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);held.current=true;pressed.current=true}} onPointerUp={()=>{held.current=false}} onPointerCancel={()=>{held.current=false}} onLostPointerCapture={()=>{held.current=false}}/><p className="p-3 text-center text-xs" dir="rtl">اضغط للقفز • دوس مطول للتأرجح بالخيط</p></>:<div className="space-y-4 p-6 text-center" dir="rtl"><h2 className="text-2xl font-bold">{mode==='end'?'الجولة خلصت!':'تحدي سبايدر في النفق'}</h2><p>{mode==='end'?`جمعت ${score} عملة! أفضل نتيجة: ${best}`:'اجري، اقفز واتعلق بالخيط واجمع العملات. تقدر تكسر الرقم القياسي؟'}</p><p className="text-sm text-slate-300">نسخة تجريبية — النقاط لا تمنح خصمًا فعليًا حاليًا.</p><button onClick={start} className="rounded-xl bg-red-600 px-8 py-3 font-bold">{mode==='end'?'العب تاني':'ابدأ اللعب'}</button></div>}
 </div></div>}</>;
}
