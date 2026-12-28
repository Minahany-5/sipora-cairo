import { useEffect, useRef, useState } from 'react';

// Local arcade preview. Scores are NOT redeemable until server verification is installed.
const W=480,H=270,G=224;
type Thing={x:number,y:number,kind:'coin'|'box'|'gap',taken?:boolean};
export function SpiderTunnel(){
 const [open,setOpen]=useState(false),[mode,setMode]=useState<'intro'|'play'|'end'>('intro'),[score,setScore]=useState(0),[best,setBest]=useState(0);
 const canvas=useRef<HTMLCanvasElement>(null), input=useRef(false), pulse=useRef(false), game=useRef({score:0});
 useEffect(()=>{try{setBest(Number(localStorage.getItem('sipora-tunnel-best')||0)); if(!sessionStorage.getItem('sipora-tunnel-seen')){setOpen(true);}}catch{}},[]);
 useEffect(()=>{if(!open||mode!=='play')return; const c=canvas.current,ctx=c?.getContext('2d');if(!c||!ctx)return;
 let frame=0,last=0,acc=0,dist=0,y=G,vy=0,scoreN=0,ground=true,hold=0,anchor=0,angle=0,attached=false,grace=0,buffer=0,next=300,things:Thing[]=[],seed=0,flash=0,dead=false;
 const head=new Image();head.src='/sipo-spider/head.png';
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};seed=12345;
 const spawn=()=>{while(next<dist+W+100){let x=next; const kind=rand()<.36?'gap':'box';things.push({x,y:G,kind}); for(let i=0;i<4;i++)things.push({x:x-75+i*23,y:G-43-Math.sin(i/3*Math.PI)*32,kind:'coin'}); next+=205+rand()*105;}};
 const end=()=>{if(dead)return;dead=true;game.current.score=scoreN;setScore(scoreN);setBest(b=>{const n=Math.max(b,scoreN);try{localStorage.setItem('sipora-tunnel-best',String(n))}catch{}return n});setMode('end')};
 const step=(dt:number)=>{const speed=Math.min(310,145+dist*.012);dist+=speed*dt;spawn(); if(pulse.current){buffer=.12;pulse.current=false;}buffer=Math.max(0,buffer-dt);grace=ground?.1:Math.max(0,grace-dt);
 if(buffer>0&&grace>0){vy=-310;ground=false;grace=0;buffer=0;hold=0;attached=false;}
 if(input.current&&!ground){hold+=dt;if(hold>.12&&!attached&&vy<80){attached=true;anchor=dist+58;angle=-.45;}}
 if(!input.current){hold=0;attached=false;}
 if(attached){angle+=dt*2.6;y=Math.max(95,Math.min(G-8,100+100*Math.cos(angle)));vy=40;}else{vy+=820*dt;y+=vy*dt;}
 const gap=things.some(t=>t.kind==='gap'&&dist+90>=t.x&&dist+90<t.x+68);
 ground=false;if(y>=G&&!gap){y=G;vy=0;ground=true;}
 if(y>H+20){end();return;}
 for(const t of things){const x=t.x-dist;if(t.kind==='coin'&&!t.taken&&Math.abs(x-90)<15&&Math.abs(t.y-(y-20))<24){t.taken=true;scoreN++;setScore(scoreN);flash=.18;}
 if(t.kind==='box'&&x<104&&x+30>78&&y>G-30){end();return;}}
 things=things.filter(t=>t.x-dist>-100);flash=Math.max(0,flash-dt);
 };
 const rect=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
 const draw=()=>{ctx.imageSmoothingEnabled=false;rect(0,0,W,H,'#101a30');
 // Three independently scrolling tunnel layers.
 for(let i=-1;i<10;i++){let x=i*64-(dist*.18%64);rect(x,30,60,190,'#17253e');rect(x+5,42,48,3,'#20334e');rect(x+12,60,4,125,'#1d304b');rect(x+24,82,24,44,'#142137');rect(x+27,86,18,3,'#2a4260');}
 for(let i=-1;i<12;i++){let x=i*48-(dist*.42%48);rect(x,0,46,17,'#293b54');rect(x+2,17,40,5,'#203149');rect(x+6,22,5,12,'#344960');rect(x+8,31,3,4,'#f4bc69');rect(x+30,25,10,3,'#65809a');}
 for(let i=-1;i<10;i++){let x=i*64-(dist%64);rect(x,G,63,8,'#71869a');rect(x,G+8,63,4,'#344b65');rect(x,G+12,63,35,'#1d3049');rect(x+8,G+17,30,3,'#2b4058');}
 for(const t of things){let x=Math.round(t.x-dist);if(x<-80||x>W+30)continue;if(t.kind==='gap'){rect(x,G,68,46,'#080f20');rect(x,G,4,5,'#e2a454');rect(x+64,G,4,5,'#e2a454');}else if(t.kind==='box'){rect(x,G-32,30,32,'#101727');rect(x+2,G-30,26,28,'#aa5941');rect(x+5,G-27,20,4,'#ef9a5d');rect(x+5,G-19,20,3,'#723c35');rect(x+12,G-23,5,16,'#f1b66d');}else if(!t.taken){rect(x-7,t.y-7,14,14,'#9d5e22');rect(x-5,t.y-8,10,14,'#ffd05c');rect(x-2,t.y-5,4,8,'#fff2a0');}}
 const px=90,py=Math.round(y);if(attached){ctx.strokeStyle='#d8f4ff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(anchor-dist+90,15);ctx.lineTo(px+9,py-27);ctx.stroke();}
 const phase=dist*.12, stride=ground?Math.sin(phase)*6:3;
 // Jointed pixel limbs; opposite legs alternate, with bent knees.
 rect(px-7,py-14,7,10,'#244c83');rect(px-7+stride,py-5,7,5,'#e63b48');rect(px+2,py-14,7,10,'#35669c');rect(px+2-stride,py-5,8,5,'#e63b48');
 rect(px-8,py-30,17,18,'#28568c');rect(px-6,py-30,12,12,'#e62d40');rect(px-2,py-26,4,6,'#19243b');rect(px+7,py-26,6,9,'#e63b48');rect(px-12,py-24,5,10,'#c52d40');
 if(head.complete&&head.naturalWidth)ctx.drawImage(head,px-13,py-48,27,25);else rect(px-10,py-47,22,19,'#e83a49');
 if(flash>0){rect(px+14,py-43,3,3,'#ffe38b');rect(px+20,py-36,3,3,'#ffe38b');}
 };
 const tick=(now:number)=>{if(dead)return;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;acc+=dt;while(acc>=1/120&&!dead){step(1/120);acc-=1/120;}draw();if(!dead)frame=requestAnimationFrame(tick)};frame=requestAnimationFrame(tick);
 return()=>{cancelAnimationFrame(frame);input.current=false;pulse.current=false};
 },[open,mode]);
 const close=()=>{setOpen(false);setMode('intro');try{sessionStorage.setItem('sipora-tunnel-seen','1')}catch{}};
 useEffect(()=>{const show=()=>{setMode('intro');setOpen(true)};window.addEventListener('sipora-open-arcade',show);return()=>window.removeEventListener('sipora-open-arcade',show)},[]);
 const start=()=>{input.current=false;pulse.current=false;setScore(0);setMode('play')};
 const down=()=>{if(mode==='play'&&!input.current){input.current=true;pulse.current=true}};const up=()=>{input.current=false};
 useEffect(()=>{if(!open)return;const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){close();return;}if((e.code==='Space'||e.code==='ArrowUp')&&mode==='play'){e.preventDefault();if(!e.repeat){input.current=true;pulse.current=true}}};const release=()=>{input.current=false};const ku=(e:KeyboardEvent)=>{if(e.code==='Space'||e.code==='ArrowUp')release()};window.addEventListener('keydown',key);window.addEventListener('keyup',ku);window.addEventListener('blur',release);return()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',ku);window.removeEventListener('blur',release)}},[open,mode]);
 return <><button onClick={()=>{setMode('intro');setOpen(true)}} className="fixed bottom-24 right-4 z-40 rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white shadow-lg md:bottom-5" aria-label="Open Spider Tunnel game">🎮 Spider Rush</button>
 {open&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3" role="dialog" aria-modal="true" aria-label="Spider Tunnel Rush" onClick={close}>
 <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-600 bg-[#101a30] text-white shadow-2xl" onClick={e=>e.stopPropagation()}>
 <div className="flex items-center justify-between px-4 py-3"><strong className="tracking-widest">SPIDER TUNNEL RUSH</strong><button className="rounded-full bg-slate-700 px-3 py-1" onClick={close} aria-label="Close game">✕</button></div>
 {mode==='play'?<><div className="flex justify-between px-4 pb-2 text-sm"><span>🪙 {score}</span><span>Best: {best}</span></div><canvas ref={canvas} width={W} height={H} className="block w-full touch-none select-none" style={{imageRendering:'pixelated'}} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);down()}} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}/><p className="p-3 text-center text-xs" dir="rtl">اضغط للقفز • دوس مطول للتأرجح بالخيط</p></>:<div className="space-y-4 p-6 text-center" dir="rtl"><div className="text-5xl">🕷️ 🪙</div><h2 className="text-2xl font-bold">{mode==='end'?'الجولة خلصت!':'تحدي سبايدر في النفق'}</h2><p>{mode==='end'?`جمعت ${score} عملة! أفضل نتيجة: ${best}`:'اجري، اقفز واتعلق بالخيط واجمع العملات. تقدر تكسر الرقم القياسي؟'}</p><p className="text-sm text-slate-300">نسخة تجريبية — النقاط لا تمنح خصمًا فعليًا حاليًا.</p><button onClick={start} className="rounded-xl bg-red-600 px-8 py-3 font-bold">{mode==='end'?'العب تاني':'ابدأ اللعب'}</button></div>}
 </div></div>}</>;
}
