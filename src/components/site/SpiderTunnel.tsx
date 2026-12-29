import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getAuth } from '@/integrations/supabase/auth-factory';

type SpiderRewardResult = {
  claimed_coins: number;
  awarded_points: number;
  points_balance: number;
  points_earned_total: number;
  code: string | null;
  percent: number | null;
  daily_points_remaining: number;
};
type GameRpcResponse = { data: unknown; error: { message: string } | null };
const gameRpc = (name: string, args?: Record<string, unknown>) =>
  (supabase.rpc as unknown as (fn: string, rpcArgs?: Record<string, unknown>) => Promise<GameRpcResponse>)(name, args);

const W=480,H=270,G=220,P=88,STEP=1/120;
type Ob={x:number,kind:'crate'|'gap'|'stack'|'bar',w:number,h:number};
type Coin={x:number,y:number,taken:boolean};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export function SpiderTunnel(){
 const [open,setOpen]=useState(false),[mode,setMode]=useState<'intro'|'play'|'end'>('intro');
 const [score,setScore]=useState(0),[best,setBest]=useState(0),[muted,setMuted]=useState(false),[level,setLevel]=useState(1);
 const [rewardResult,setRewardResult]=useState<SpiderRewardResult|null>(null),[rewardPending,setRewardPending]=useState(false),[rewardMessage,setRewardMessage]=useState('');
 const [starting,setStarting]=useState(false);
 const startLock=useRef(false), startGeneration=useRef(0);
 const canvas=useRef<HTMLCanvasElement>(null),held=useRef(false),pressed=useRef(false),audio=useRef<HTMLAudioElement>(null),muteRef=useRef(false),gameSession=useRef<string|null>(null);
 const stop=()=>{held.current=false;pressed.current=false;if(audio.current){audio.current.pause();audio.current.currentTime=0}};
 const close=()=>{startGeneration.current++;startLock.current=false;setStarting(false);stop();const sessionId=gameSession.current;gameSession.current=null;if(sessionId)void gameRpc('spider_rush_abandon',{_session_id:sessionId});setOpen(false);setMode('intro');try{sessionStorage.setItem('sipora-promo-seen-v3','1')}catch{}};
 const show=()=>{startGeneration.current++;startLock.current=false;setStarting(false);const sessionId=gameSession.current;gameSession.current=null;if(sessionId)void gameRpc('spider_rush_abandon',{_session_id:sessionId});setMode('intro');setOpen(true)};
 useEffect(()=>{try{setBest(Number(localStorage.getItem('sipora-tunnel-best')||0));}catch{};try{if(!sessionStorage.getItem('sipora-promo-seen-v3'))setOpen(true)}catch{setOpen(true)};window.addEventListener('sipora-open-arcade',show);return()=>window.removeEventListener('sipora-open-arcade',show)},[]);
 useEffect(()=>{if(!open)return;const down=(e:KeyboardEvent)=>{if(e.code==='Escape'){close();return}if(mode==='play'&&(e.code==='Space'||e.code==='ArrowUp')){e.preventDefault();if(!e.repeat){held.current=true;pressed.current=true}}};const up=(e:KeyboardEvent)=>{if(e.code==='Space'||e.code==='ArrowUp')held.current=false};const blur=()=>{held.current=false;pressed.current=false;if(audio.current)audio.current.pause()};window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur)}},[open,mode]);
 useEffect(()=>{if(!open||mode!=='play')return;const c=canvas.current,ctx=c?.getContext('2d');if(!c||!ctx)return;
 const sprites:Record<string,HTMLImageElement>={};for(const name of ['run','jump','hang']){const img=new Image();img.src='/sipo-spider/'+name+'.png';sprites[name]=img;}
 let frame=0,last=0,acc=0,dist=0,y=G,vy=0,ground=true,coyote=.09,buffer=0,swing=0,hold=0,webUsed=false,anchor=0,scoreN=0,next=320,seed=Date.now()>>>0,flash=0,dead=false,stage=1,pattern=0;
 let obs:Ob[]=[],coins:Coin[]=[];
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 const speed=()=>Math.min(355,175+scoreN*1.65);
 const spawn=()=>{while(next<dist+W+100){
  const difficulty=Math.min(1,scoreN/65),x=next;
  const r=rand();let kind:Ob['kind']=r<.28?'gap':r<.48?'crate':r<.68?'stack':'bar';
  if(scoreN<4)kind=r<.5?'crate':'gap';
  const w=kind==='gap'?58+difficulty*20:kind==='bar'?34:kind==='stack'?30:26;
  const h=kind==='stack'?48:kind==='bar'?24:32;
  obs.push({x,kind,w,h});
  // Coins trace a readable arc, but do not force a collision.
  const n=rand()<.48?0:1;for(let i=0;i<n;i++)coins.push({x:x+w*.5,y:G-(kind==='stack'?88:62),taken:false});
  // Later patterns combine obstacles with short, speed-aware recovery windows.
  const v=speed();const recovery= Math.max(48,v*(.48-difficulty*.13));
  next=x+w+recovery+rand()*32;pattern++;
  if(scoreN>=12&&pattern%4===0){obs.push({x:next,kind:'crate',w:26,h:32});next+=26+Math.max(65,v*.43);}
 }};
 const end=()=>{if(dead)return;dead=true;stop();setScore(scoreN);setBest(b=>{const n=Math.max(b,scoreN);try{localStorage.setItem('sipora-tunnel-best',String(n))}catch{}return n});setMode('end');
  const sessionId=gameSession.current;gameSession.current=null;
  if(sessionId){setRewardPending(true);setRewardMessage('');void (async()=>{try{const {data,error}=await gameRpc('spider_rush_finish',{_session_id:sessionId,_claimed_coins:scoreN});if(error)throw new Error(error.message);if(!data||typeof data!=='object')throw new Error('The game result could not be verified.');const r=data as Record<string,unknown>;setRewardResult({claimed_coins:Number(r.claimed_coins)||scoreN,awarded_points:Number(r.awarded_points)||0,points_balance:Number(r.points_balance)||0,points_earned_total:Number(r.points_earned_total)||0,code:typeof r.code==='string'?r.code:null,percent:typeof r.percent==='number'?r.percent:null,daily_points_remaining:Number(r.daily_points_remaining)||0});}catch(error){setRewardMessage(error instanceof Error?error.message:'Could not submit the game result.');}finally{setRewardPending(false);}})();}
  else{setRewardPending(false);setRewardMessage('اللعب متاح، لكن تسجيل النقاط يحتاج إلى تسجيل الدخول وبدء جولة متصلة بحسابك.');}
 };
 const step=(dt:number)=>{
  const v=speed();dist+=v*dt;spawn();
  const newStage=1+Math.floor(scoreN/10);if(newStage!==stage){stage=newStage;setLevel(stage);flash=.5;}
  if(pressed.current){buffer=.11;pressed.current=false;webUsed=false;}
  coyote=ground?.085:Math.max(0,coyote-dt);
  if(buffer>0&&coyote>0){vy=-365;ground=false;coyote=0;buffer=0;swing=0;hold=0;}
  buffer=Math.max(0,buffer-dt);
  if(held.current&&!ground){hold+=dt;if(hold>.16&&vy> -90&&swing===0&&!webUsed){swing=.001;webUsed=true;anchor=dist+P+40;}}
  if(!held.current){hold=0;swing=0;webUsed=false;}
  const oldY=y;
  if(swing>0){swing+=dt;const target=G-58-25*Math.sin(Math.min(1,swing/.65)*Math.PI);y+=(target-y)*Math.min(1,dt*10);vy=0;if(swing>.65){swing=0;vy=110;}}
  else{vy+=920*dt;y+=vy*dt;}
  const foot=dist+P,overGap=obs.some(o=>o.kind==='gap'&&foot+5>o.x&&foot-5<o.x+o.w);
  ground=false;if(y>=G&&!overGap&&oldY<=G+2){y=G;vy=0;ground=true;}
  if(y>H+10){end();return;}
  for(const o of obs){if(o.kind==='gap')continue;const left=foot-8,right=foot+8;
   const top=o.kind==='bar'?G-62:G-o.h,bottom=o.kind==='bar'?G-38:G;
   if(right>o.x+2&&left<o.x+o.w-2&&y>top+3&&y-34<bottom-2){end();return;}
  }
  for(const coin of coins){if(!coin.taken&&Math.abs(coin.x-foot)<17&&Math.abs(coin.y-(y-20))<23){coin.taken=true;scoreN++;setScore(scoreN);flash=.15;}}
  obs=obs.filter(o=>o.x+o.w>dist-50);coins=coins.filter(o=>o.x>dist-50);flash=Math.max(0,flash-dt);
 };
 const rect=(x:number,y:number,w:number,h:number,color:string)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
 const disc=(x:number,y:number,r:number,color:string)=>{ctx.fillStyle=color;ctx.beginPath();ctx.arc(Math.round(x),Math.round(y),r,0,Math.PI*2);ctx.fill()};
 const draw=()=>{ctx.imageSmoothingEnabled=false;rect(0,0,W,H,'#101a30');
 for(let i=-1;i<10;i++){const x=i*64-dist*.15%64;rect(x,40,62,160,'#17263e');rect(x+5,47,48,3,'#253a55');rect(x+12,62,4,120,'#20334c');rect(x+24,84,24,42,'#111e33');rect(x+27,88,18,3,'#35516b');}
 for(let i=-1;i<12;i++){const x=i*48-dist*.38%48;rect(x,0,46,16,'#31435b');rect(x+2,16,40,5,'#203149');rect(x+6,21,5,13,'#40546c');rect(x+7,32,7,3,'#f4bc69');}
 for(let i=-1;i<10;i++){const x=i*64-dist%64;rect(x,G,63,7,'#8da0ae');rect(x,G+7,63,5,'#40566e');rect(x,G+12,63,35,'#1d3049');rect(x+8,G+17,30,3,'#2b4058');}
 for(const o of obs){const x=Math.round(o.x-dist);if(x< -90||x>W+40)continue;
 if(o.kind==='gap'){rect(x,G,o.w,50,'#080f20');rect(x,G,4,5,'#e2a454');rect(x+o.w-4,G,4,5,'#e2a454');}
 else if(o.kind==='bar'){rect(x,G-62,o.w,24,'#9a4c42');rect(x,G-62,o.w,4,'#ffb36a');rect(x+4,G-38,4,38,'#52677c');}
 else{rect(x,G-o.h,o.w,o.h,'#101727');rect(x+2,G-o.h+2,o.w-4,o.h-2,'#aa5941');rect(x+5,G-o.h+5,o.w-10,4,'#ef9a5d');rect(x+o.w/2-2,G-o.h+9,4,o.h-12,'#f1b66d');}}
 for(const coin of coins){if(coin.taken)continue;const x=coin.x-dist;if(x< -12||x>W+12)continue;const y=coin.y+Math.sin(dist*.06+coin.x)*1.5;
 // Circular coins with a round rim, inner face and highlight.
 disc(x,y,9,'#704018');disc(x,y-1,8,'#e99b24');disc(x,y-1,6,'#ffdb62');disc(x-2,y-3,2,'#fff5bf');rect(x-1,y-3,2,5,'#d28a23');}
 const py=Math.round(y);rect(P-12,G+1,25,3,'#243448');
 if(swing){ctx.strokeStyle='#d8f4ff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(anchor-dist,15);ctx.lineTo(P+4,py-38);ctx.stroke();}
 const sprite=sprites[swing?'hang':ground?'run':'jump'];const bob=ground?Math.round(Math.sin(dist*.16)*1.5):0;
 if(sprite?.complete&&sprite.naturalWidth){const h=55,w=Math.round(h*sprite.naturalWidth/sprite.naturalHeight);ctx.drawImage(sprite,P-w/2,py-h+bob,w,h);}else{rect(P-9,py-40,18,20,'#e63b48');rect(P-7,py-20,14,20,'#28568c');}
 if(flash>0){disc(P+16,py-39,3,'#ffe38b');disc(P+22,py-32,2,'#ffe38b');}
 };
 const tick=(now:number)=>{if(dead)return;const dt=last?Math.min(.05,(now-last)/1000):0;last=now;acc+=dt;while(acc>=STEP&&!dead){step(STEP);acc-=STEP}if(!dead){draw();frame=requestAnimationFrame(tick)}};frame=requestAnimationFrame(tick);
 return()=>{cancelAnimationFrame(frame);held.current=false;pressed.current=false};
 },[open,mode]);
 const start=async()=>{if(startLock.current)return;startLock.current=true;setStarting(true);const generation=++startGeneration.current;try{sessionStorage.setItem('sipora-promo-seen-v3','1')}catch{};held.current=false;pressed.current=false;gameSession.current=null;setRewardResult(null);setRewardPending(false);setRewardMessage('');setScore(0);setLevel(1);
  try{const auth=await getAuth();const {data:{user},error:userError}=await auth.getUser();if(userError)throw userError;if(!user){setRewardMessage('سجّل الدخول قبل اللعب عشان تجمع نقاط وتحصل على خصومات.');}else{const {data,error}=await gameRpc('spider_rush_start',{});if(error)throw new Error(error.message);if(typeof data!=='string')throw new Error('Could not start a verified game session.');if(generation!==startGeneration.current){void gameRpc('spider_rush_abandon',{_session_id:data});return;}gameSession.current=data;}}catch(error){if(generation!==startGeneration.current)return;setRewardMessage(error instanceof Error?error.message:'تعذر بدء جلسة النقاط. يمكنك اللعب، لكن هذه الجولة لن تُحتسب.');}
  if(generation!==startGeneration.current)return;startLock.current=false;setStarting(false);setMode('play');if(audio.current&&!muteRef.current){audio.current.currentTime=0;void audio.current.play().catch(()=>{});}};
 const toggle=()=>{const next=!muted;setMuted(next);muteRef.current=next;if(audio.current){audio.current.muted=next;if(!next&&mode==='play')void audio.current.play().catch(()=>{});}};
 return <><audio ref={audio} src="/audio/love-me.mp3" loop preload="none"/>
 <button onClick={show} className="fixed bottom-24 right-4 z-40 rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white shadow-lg md:bottom-5" aria-label="Open Spider Tunnel game">Spider Rush</button>
 {open&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3" role="dialog" aria-modal="true" aria-label="Spider Tunnel Rush" onClick={close}><div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-600 bg-[#101a30] text-white shadow-2xl" onClick={e=>e.stopPropagation()}>
 <div className="flex items-center justify-between gap-2 px-4 py-3"><strong className="tracking-widest">SPIDER TUNNEL RUSH</strong><div className="flex gap-2"><button onClick={toggle} className="rounded-full bg-slate-700 px-3 py-1" aria-label={muted?'Enable music':'Mute music'}>{muted?'🔇':'🔊'}</button><button className="rounded-full bg-slate-700 px-3 py-1" onClick={close} aria-label="Close game">✕</button></div></div>
 {mode==='intro'?<div className="relative"><img src="/spider-rush-promo.png" alt="SIPORA Spider Tunnel Rush: tap to jump, hold to swing, and collect coins. Earn points and receive an automatic account-bound reward code." className="block w-full" draggable={false}/><button type="button" onClick={start} disabled={starting} aria-label="Play now" className="absolute inset-0 h-full w-full cursor-pointer touch-manipulation rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"/><button type="button" onClick={close} aria-label="Close promotion" className="absolute right-[1%] top-[7%] z-10 h-[13%] w-[9%] cursor-pointer rounded-lg touch-manipulation focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"/><button type="button" onClick={start} disabled={starting} className="mx-auto mt-3 block min-h-12 w-[90%] touch-manipulation rounded-xl bg-red-600 px-6 py-3 text-base font-bold disabled:opacity-60">{starting?'Starting…':'Play now'}</button><p className="px-3 py-2 text-center text-xs text-slate-300" dir="rtl">سجّل الدخول، اجمع العملات، وحوّل النقاط تلقائيًا إلى كود خصم. كل نقطة = 1% بحد أقصى 50%.</p></div>:mode==='play'?<><div className="flex justify-between px-4 pb-2 text-sm"><span>Coins: {score}</span><span>Level: {level}</span><span>Best: {best}</span></div>{rewardMessage&&<p role="status" className="px-4 pb-2 text-center text-xs text-amber-200">{rewardMessage}</p>}<canvas ref={canvas} width={W} height={H} className="block w-full touch-none select-none" style={{imageRendering:'pixelated'}} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);held.current=true;pressed.current=true}} onPointerUp={()=>{held.current=false}} onPointerCancel={()=>{held.current=false}} onLostPointerCapture={()=>{held.current=false}}/><p className="p-3 text-center text-xs" dir="rtl">اضغط للقفز • دوس مطول للتأرجح بالخيط</p></>:<div className="space-y-4 p-6 text-center" dir="rtl"><h2 className="text-2xl font-bold">{mode==='end'?'الجولة خلصت!':'تحدي سبايدر في النفق'}</h2><p>{mode==='end'?`جمعت ${score} عملة! أفضل نتيجة: ${best}`:'اجري واقفز فوق العوائق واتعلق بالخيط. السرعة والتحديات بتزيد مع العملات.'}</p><p className="text-sm text-slate-300">كل نقطة معتمدة تساوي 1% خصم على الزجاجات المنفردة، بحد أقصى 50%. لازم تكون مسجل دخول عشان تكسب نقاط.</p>{rewardPending&&<p className="rounded-xl bg-sky-900/60 p-3 text-sm">جارٍ التحقق من الجولة وإضافة النقاط…</p>}{rewardMessage&&<p role="status" className="rounded-xl bg-slate-800 p-3 text-sm">{rewardMessage}</p>}{rewardResult&&<div className="space-y-2 rounded-xl border border-slate-600 p-3 text-sm"><p>النقاط المعتمدة في الجولة: <strong>{rewardResult.awarded_points}</strong> من {rewardResult.claimed_coins} عملة.</p><p>إجمالي رصيد النقاط: <strong>{rewardResult.points_balance}</strong></p>{rewardResult.code&&<div className="rounded-lg bg-emerald-950 p-3"><p>كود الخصم الخاص بك ({rewardResult.percent}%):</p><p className="my-2 font-mono text-xl font-bold tracking-widest" dir="ltr">{rewardResult.code}</p><button type="button" onClick={()=>{void navigator.clipboard.writeText(rewardResult.code!).then(()=>setRewardMessage('تم نسخ كود الخصم.'),()=>setRewardMessage('تعذر نسخ الكود.'));}} className="rounded-lg bg-emerald-600 px-4 py-2 font-bold">نسخ الكود</button></div>}{!rewardResult.code&&<p className="text-slate-300">تم حفظ النقاط في رصيدك. ستصدر مكافأتك تلقائيًا بعد استخدام الكود الحالي أو في نهاية جولة لاحقة.</p>}</div>}<button type="button" onClick={start} disabled={starting} className="min-h-12 touch-manipulation rounded-xl bg-red-600 px-8 py-3 font-bold disabled:opacity-60">{starting?'جارٍ بدء اللعب…':mode==='end'?'العب تاني':'ابدأ اللعب'}</button></div>}
 </div></div>}</>;
}
