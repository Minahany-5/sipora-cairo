import { useEffect, useRef, useState } from 'react';
import './sipo-spider.css';

const greetings = ['نورت يا نجم، عطشان؟', 'أنا هنا أراقب الاختيارات بس!', 'إيه الشياكة دي يا جدعان!', 'معنديش فلوس أجيب واحدة لنفسي.', 'اتفرج براحتك، أنا مش مستعجلك!'];
const added = ['أيوه كده! الكلام دخل الجد!', 'يا سلام عليك يا ذوق!', 'حطيناها في الشنطة يا معلم!'];
const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];

// The puppet uses separate hip, knee, shoulder and elbow joints. All rotations
// are in SVG coordinates, so the feet and the web attachment share one rig.
function Puppet({ svgRef }: { svgRef: React.RefObject<SVGSVGElement | null> }) {
  return <svg ref={svgRef} viewBox="0 0 80 104" className="sipo-puppet" aria-hidden="true">
    <g stroke="#15192b" strokeWidth="2.5" strokeLinejoin="miter" shapeRendering="crispEdges">
      {[0,1].map(i => <g key={i} data-joint={'hip'+i}>
        <path fill={i ? '#245c96' : '#17477c'} d={i ? 'M40 68H52V84H40Z' : 'M26 68H38V84H26Z'}/>
        <g data-joint={'knee'+i}><path fill="#22558c" d={i ? 'M40 82H52V94H40Z' : 'M26 82H38V94H26Z'}/><path fill="#ef293f" d={i ? 'M40 91H52V94H58V100H39Z' : 'M25 91H38V95H42V100H24Z'}/></g>
      </g>)}
      <g data-joint="backarm"><path fill="#17477c" d="M19 50H29V65H24V74H14V64H17Z"/><path fill="#e7293c" d="M13 69H24V79H12V75H10V71H13Z"/></g>
      <path fill="#17477c" d="M25 49H54V72H50V79H29V75H24Z"/>
      <path fill="#ec263c" d="M29 49H49V65H45V70H33V65H29Z"/>
      <path fill="#15192b" stroke="none" d="M37 54H42V62H37ZM34 55H36V59H34ZM43 55H45V59H43ZM34 61H36V64H34ZM43 61H45V64H43Z"/>
      <g data-joint="arm"><path fill="#245c96" d="M49 51H59V57H63V67H53V64H49Z"/>
        <g data-joint="elbow"><path fill="#245c96" d="M54 63H64V70H54Z"/><path fill="#ef293f" d="M55 68H65V70H70V76H57V74H54Z"/></g>
      </g>
    </g>
    <image href="/sipo-spider/head.png" x="7" y="0" width="66" height="62.2" />
    <g data-joint="web" fill="none" stroke="#9ba9bb" strokeWidth="1.6" strokeLinecap="round" opacity="0">
      <path data-joint="strand" d="M0 0L0 0"/><path data-joint="strand2" d="M0 0L0 0"/>
    </g>
  </svg>;
}

function rotate(x:number,y:number,cx:number,cy:number,angle:number) {
  const a=angle*Math.PI/180, c=Math.cos(a), s=Math.sin(a);
  return [cx+(x-cx)*c-(y-cy)*s,cy+(x-cx)*s+(y-cy)*c];
}

export function SipoSpider({ count }: { count: number }) {
  const svg = useRef<SVGSVGElement>(null), button = useRef<HTMLButtonElement>(null), track = useRef<HTMLDivElement>(null);
  const [message,setMessage] = useState('');
  const previous = useRef(count), trigger = useRef<(celebrate?:boolean)=>void>(()=>{});
  useEffect(()=>{
    const root=svg.current, btn=button.current, lane=track.current;
    if(!root || !btn || !lane) return;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame=0, last=0, x=.22, target=.22, facing=1, start=0, action='idle', next=performance.now()+3500, speechTimer:ReturnType<typeof setTimeout>;
    const joint=(name:string)=>root.querySelector<SVGElement>(`[data-joint="${name}"]`)!;
    const rot=(name:string,angle:number,cx:number,cy:number)=>joint(name).setAttribute('transform',`rotate(${angle} ${cx} ${cy})`);
    const say=(s:string)=>{setMessage(s);clearTimeout(speechTimer);speechTimer=setTimeout(()=>setMessage(''),4200);};
    const walk=(now:number)=>{target=x>.53?.18+Math.random()*.15:.65+Math.random()*.17; facing=target>x?1:-1; action='walk'; start=now;};
    trigger.current=(celebrate=false)=>{if(celebrate)say(pick(added)); if(reduced.matches)return; if(action==='idle')walk(performance.now());};
    say(greetings[0]);
    const tick=(now:number)=>{
      const dt=Math.min(50,last?now-last:16); last=now;
      if(!reduced.matches && action==='idle' && now>=next)walk(now);
      let hip0=0,hip1=0,knee0=0,knee1=0,arm=0,back=0,elbow=0,lift=0,web=0;
      if(action==='walk'){
        const distance=Math.abs(target-x), step=dt*.00014;
        x+=Math.sign(target-x)*Math.min(distance,step);
        const phase=(now-start)*.013;
        hip0=28*Math.sin(phase); hip1=-hip0;
        knee0=28*Math.max(0,-Math.cos(phase)); knee1=28*Math.max(0,Math.cos(phase));
        arm=-hip0*.8;back=-hip1*.8;elbow=-10;
        lift=2*Math.abs(Math.sin(phase));
        if(distance<=step){action='jump';start=now;}
      } else if(action==='jump'){
        const t=Math.min(1,(now-start)/950), arc=Math.sin(Math.PI*t);
        lift=26*arc;hip0=-18*arc;hip1=18*arc;knee0=30*arc;knee1=24*arc;
        arm=-100*arc;back=30*arc;elbow=-12*arc;web=arc;
        if(t>=1){action='idle';next=now+5500+Math.random()*3500;}
      }
      if(reduced.matches){action='idle';}
      rot('hip0',hip0,32,70);rot('hip1',hip1,46,70);
      rot('knee0',knee0,32,83);rot('knee1',knee1,46,83);
      rot('backarm',back,24,53);rot('arm',arm,52,53);rot('elbow',elbow,59,65);
      const p=rotate(67,73,59,65,elbow), hand=rotate(p[0],p[1],52,53,arm);
      const w=joint('web');w.setAttribute('opacity',String(web));
      // A single taut strand, shot from the moving wrist, with a short trailing filament.
      const endX=94,endY=-36, ex=hand[0]+(endX-hand[0])*web,ey=hand[1]+(endY-hand[1])*web;
      joint('strand').setAttribute('d',`M${hand[0]} ${hand[1]} L${ex} ${ey}`);
      joint('strand2').setAttribute('d',`M${hand[0]} ${hand[1]} Q${(hand[0]+ex)/2-3} ${(hand[1]+ey)/2+3} ${ex} ${ey}`);
      const width=lane.clientWidth; const px=Math.max(28,Math.min(width-28,x*width));
      btn.parentElement!.style.left=`${px}px`;
      btn.style.transform=`translateY(${-lift}px)`;
      root.style.transform=`scaleX(${facing})`;
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return ()=>{cancelAnimationFrame(frame);clearTimeout(speechTimer);trigger.current=()=>{};};
  },[]);
  useEffect(()=>{if(count>previous.current)trigger.current(true);previous.current=count;},[count]);
  return <div ref={track} className="sipo-spider-track">
    <div className="sipo-spider-position" style={{left:'22%'}}>
      {message && <div className="sipo-spider-bubble" dir="rtl" role="status">{message}</div>}
      <button ref={button} type="button" className="sipo-spider-button" aria-label="اتكلم مع سبايدي" onClick={()=>{setMessage(pick(greetings));trigger.current();}}><Puppet svgRef={svg}/></button>
    </div>
  </div>;
}

// Desktop: the web is anchored to the bottom edge of the header.
export function SipoSwing({ count }: { count: number }) {
  const [message, setMessage] = useState('');
  const previous = useRef(count);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const say = (text: string) => {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(''), 4000);
  };
  useEffect(() => {
    if (count > previous.current) say(pick(added));
    previous.current = count;
  }, [count]);
  useEffect(() => () => clearTimeout(timer.current), []);
  return <div className="sipo-swing-anchor">
    <div className="sipo-swing-pendulum">
      <div className="sipo-swing-thread" aria-hidden="true" />
      {message && <div className="sipo-swing-bubble" dir="rtl" role="status">{message}</div>}
      <button type="button" className="sipo-swing-character" aria-label="اتكلم مع سبايدي" onClick={() => say(pick(greetings))}>
        <img src="/sipo-spider/hang.png" alt="" draggable={false} />
      </button>
    </div>
  </div>;
}
