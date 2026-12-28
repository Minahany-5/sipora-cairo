import { useEffect, useRef, useState } from 'react';
import './sipo-spider.css';

const lines = ['نورت يا نجم، عطشان؟', 'أنا هنا أراقب الاختيارات بس!', 'إيه الشياكة دي يا جدعان!', 'معنديش فلوس أجيب واحدة لنفسي.', 'اتفرج براحتك، أنا مش مستعجلك!'];
const added = ['أيوه كده! الكلام دخل الجد!', 'يا سلام عليك يا ذوق!', 'حطيناها في الشنطة يا معلم!'];
const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];

// Articulated pixel-style puppet: each limb has its own pivot, not a pose slideshow.
function Puppet({ mode, facing }: { mode: string; facing: number }) {
  return <svg viewBox="0 0 80 104" className={'sipo-puppet ' + mode} aria-hidden="true" style={{ transform: `scaleX(${facing})` }}>
    <g stroke="#15192b" strokeWidth="3" strokeLinejoin="miter" shapeRendering="crispEdges">
      <g className="sipo-leg sipo-leg-back" style={{transformOrigin:'31px 72px'}}>
        <path fill="#17477c" d="M25 68H38V86H35V94H23V83H25Z"/><path fill="#df2539" d="M23 88H35V94H39V100H21V95H23Z"/>
      </g>
      <g className="sipo-leg sipo-leg-front" style={{transformOrigin:'47px 72px'}}>
        <path fill="#205994" d="M41 68H54V87H51V95H39V84H41Z"/><path fill="#f12b40" d="M39 88H52V93H58V100H38Z"/>
      </g>
      <g className="sipo-arm sipo-arm-back" style={{transformOrigin:'24px 53px'}}>
        <path fill="#17477c" d="M18 51H28V67H24V75H14V65H16Z"/><path fill="#e7293c" d="M13 68H24V79H12V75H9V70H13Z"/>
      </g>
      <path fill="#17477c" d="M25 49H54V72H50V79H29V75H24Z"/>
      <path fill="#ec263c" d="M29 49H49V65H45V70H33V65H29Z"/>
      <path fill="#15192b" stroke="none" d="M37 54H42V61H37ZM34 55H36V58H34ZM43 55H45V58H43ZM34 60H36V63H34ZM43 60H45V63H43Z"/>
      <g className="sipo-arm sipo-arm-front" style={{transformOrigin:'52px 53px'}}>
        <path fill="#245c96" d="M49 51H59V57H63V68H53V64H49Z"/><path fill="#ef293f" d="M54 64H65V68H69V76H57V73H54Z"/>
      </g>
    </g>
    <image href="/sipo-spider/head.png" x="7" y="0" width="66" height="62.2" />
  </svg>;
}

export function SipoSpider({ count }: { count: number }) {
  const [mode, setMode] = useState('idle');
  const [message, setMessage] = useState('');
  const [position, setPosition] = useState(20);
  const [facing, setFacing] = useState(1);
  const [shot, setShot] = useState(false);
  const [jump, setJump] = useState(false);
  const [moving, setMoving] = useState(false);
  const pos = useRef(20);
  const previous = useRef(count);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const speech = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busy = useRef(false);
  const later = (fn: () => void, ms: number) => { const t = setTimeout(fn, ms); timers.current.push(t); return t; };
  const say = (s: string) => { if (speech.current) clearTimeout(speech.current); setMessage(s); speech.current = setTimeout(() => setMessage(''), 4500); };
  const act = (celebrate = false) => {
    if (busy.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    busy.current = true;
    const next = pos.current > 55 ? 18 + Math.random()*20 : 62 + Math.random()*20;
    setFacing(next > pos.current ? 1 : -1);
    setMode('walk'); setMoving(true);
    later(() => { pos.current = next; setPosition(next); }, 30);
    later(() => { setMoving(false); setMode('leap'); setJump(true); setShot(true); }, 1900);
    later(() => { setShot(false); }, 2650);
    later(() => { setJump(false); setMode('idle'); busy.current = false; }, 2850);
    if (celebrate) say(pick(added));
  };
  useEffect(() => {
    const welcome = setTimeout(() => say(lines[0]), 1200);
    const interval = setInterval(() => act(), 7500);
    return () => { clearTimeout(welcome); clearInterval(interval); timers.current.forEach(clearTimeout); if (speech.current) clearTimeout(speech.current); };
  }, []);
  useEffect(() => { if (count > previous.current) { say(pick(added)); act(true); } previous.current = count; }, [count]);
  return <div className="sipo-spider-track">
    <div className={'sipo-spider-position' + (moving ? ' sipo-moving' : '')} style={{left: `${position}%`}}>
      {message && <div className="sipo-spider-bubble" dir="rtl" role="status">{message}</div>}
      {shot && <svg className={'sipo-web ' + (facing < 0 ? 'sipo-web-left' : '')} viewBox="0 0 110 55" aria-hidden="true"><path d="M0 52 Q48 12 105 4 M0 52 Q55 32 105 4 M0 52 Q66 47 105 4 M40 29 Q46 35 50 39 M66 15 Q72 24 77 27 M88 8 Q92 13 94 15" fill="none" stroke="#9ca6b5" strokeWidth="2"/></svg>}
      <button type="button" className={'sipo-spider-button' + (jump ? ' sipo-jump' : '')} aria-label="اتكلم مع سبايدي" onClick={() => { say(pick(lines)); act(); }}>
        <Puppet mode={mode} facing={facing}/>
      </button>
    </div>
  </div>;
}
