import { useEffect, useRef, useState } from 'react';

// Arcade preview: scores are local only. No checkout discount is issued here.
export function BottleRush() {
  const [open,setOpen]=useState(false), [running,setRunning]=useState(false);
  const [score,setScore]=useState(0), [best,setBest]=useState(0), [lane,setLane]=useState(1);
  const [scene,setScene]=useState<{id:number; lane:number; y:number; kind:'bottle'|'obstacle'}[]>([]);
  const player=useRef(1), points=useRef(0), objects=useRef<typeof scene>([]);
  const move=(n:number)=>{player.current=Math.max(0,Math.min(2,n));setLane(player.current);};
  const start=()=>{points.current=0;objects.current=[];move(1);setScore(0);setScene([]);setRunning(true);};
  useEffect(()=>{
    if(!running)return;
    let frame=0,last=0,elapsed=0,spawn=0,id=0;
    const tick=(now:number)=>{
      const dt=last?Math.min(now-last,50):0;last=now;elapsed+=dt;spawn+=dt;
      if(spawn>=Math.max(370,1050-points.current*13)){
        spawn=0;objects.current.push({id:id++,lane:Math.floor(Math.random()*3),y:-12,kind:Math.random()<.63?'bottle':'obstacle'});
      }
      const speed=Math.min(.035,.013+points.current*.00065);
      for(const o of objects.current){
        o.y+=dt*speed;
        if(o.y>=83 && o.y<=92 && o.lane===player.current){
          if(o.kind==='obstacle'){setRunning(false);setBest(b=>Math.max(b,points.current));setScene([...objects.current]);return;}
          points.current++;setScore(points.current);o.y=120;
        }
      }
      objects.current=objects.current.filter(o=>o.y<110);setScene(objects.current.map(o=>({...o})));frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    const key=(e:KeyboardEvent)=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(player.current+(e.key==='ArrowLeft'?-1:1));}if(e.key==='Escape'){setRunning(false);setOpen(false);}};
    window.addEventListener('keydown',key);return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',key);};
  },[running]);
  return <><button type="button" className="rounded-full border bg-card px-4 py-2 text-sm font-semibold" onClick={()=>setOpen(true)}>🎮 Bottle Rush</button>
    {open&&<div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" onClick={()=>{setRunning(false);setOpen(false);}}>
      <section role="dialog" aria-modal="true" aria-label="Bottle Rush" dir="rtl" className="w-full max-w-sm rounded-3xl bg-card p-5 text-card-foreground shadow-xl" onClick={e=>e.stopPropagation()}>
        <div className="flex items-center justify-between"><strong>🎮 Sipo Bottle Rush</strong><button type="button" aria-label="إغلاق" onClick={()=>{setRunning(false);setOpen(false);}}>✕</button></div>
        <p className="my-2 text-sm">اجمع الإزازات واتجنب الحواجز. كل نقطة = 1% في نظام اللعبة.</p>
        <p className="text-sm">النقاط: {score} | أفضل جولة: {best}</p>
        <div dir="ltr" className="relative my-3 h-64 overflow-hidden rounded-xl border bg-slate-100 text-3xl" style={{backgroundImage:'linear-gradient(90deg, transparent 33%, #cbd5e1 33%, #cbd5e1 33.5%, transparent 33.5%, transparent 66%, #cbd5e1 66%, #cbd5e1 66.5%, transparent 66.5%)'}}>
          {scene.map(o=><span key={o.id} className="absolute -translate-x-1/2" style={{left:`${(o.lane+.5)*100/3}%`,top:`${o.y}%`}}>{o.kind==='bottle'?'🧴':'🚧'}</span>)}
          <img src="/sipo-spider/head.png" alt="سبايدي" className="absolute bottom-1 h-10 w-10 -translate-x-1/2" style={{left:`${(lane+.5)*100/3}%`,imageRendering:'pixelated'}}/>
        </div>
        {running?<div className="flex justify-between gap-3" dir="ltr"><button className="flex-1 rounded-xl border p-3" onClick={()=>move(player.current-1)}>←</button><button className="flex-1 rounded-xl border p-3" onClick={()=>move(player.current+1)}>→</button></div>:<button type="button" className="w-full rounded-xl bg-primary p-3 text-primary-foreground" onClick={start}>ابدأ جولة</button>}
        <p className="mt-2 text-xs text-muted-foreground">نسخة تجريبية: النقاط لا تصدر كود خصم حتى يتم ربطها بالسيرفر.</p>
      </section></div>}
  </>;
}
