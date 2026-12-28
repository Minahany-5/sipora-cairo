import { useEffect, useRef, useState } from "react";
import "./sipo-spider.css";

const poses = ["idle", "run", "jump", "hang", "sit"] as const;
const lines = [
  "نورت يا نجم، عطشان؟",
  "أنا هنا أراقب الاختيارات بس!",
  "إيه الشياكة دي يا جدعان!",
  "معنديش فلوس أجيب واحدة لنفسي.",
  "اتفرج براحتك، أنا مش مستعجلك!",
];
const added = [
  "أيوه كده! الكلام دخل الجد!",
  "يا سلام عليك يا ذوق!",
  "حطيناها في الشنطة يا معلم!",
];
const pick = (items: string[]) => items[Math.floor(Math.random() * items.length)];

// Client-only animation: no remote assets, API, or changes to the bag.
export function SipoSpider({ count }: { count: number }) {
  const [pose, setPose] = useState(0);
  const [message, setMessage] = useState("");
  const [side, setSide] = useState(0);
  const [celebrate, setCelebrate] = useState(false);
  const previous = useRef(count);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = (text: string, happy = false) => {
    if (timer.current) clearTimeout(timer.current);
    setMessage(text);
    setCelebrate(happy);
    timer.current = setTimeout(() => { setMessage(""); setCelebrate(false); }, 4500);
  };
  useEffect(() => {
    const welcome = setTimeout(() => show(lines[0]), 1200);
    const motion = setInterval(() => {
      setPose(p => (p + 1) % poses.length);
    }, 2400);
    const wander = setInterval(() => setSide(s => (s + 1) % 4), 7000);
    return () => {
      clearTimeout(welcome); clearInterval(motion); clearInterval(wander);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  useEffect(() => {
    if (count > previous.current) {
      show(pick(added), true);
      setPose(2);
    }
    previous.current = count;
  }, [count]);
  return (
    <div className="sipo-spider-track">
      <div className="sipo-spider-position" style={{ left: ["12%", "37%", "62%", "82%"][side] }}>
        {message && <div className="sipo-spider-bubble" dir="rtl" role="status">{message}</div>}
        <button type="button" className={"sipo-spider-button" + (celebrate ? " sipo-spider-happy" : "")}
          aria-label="اتكلم مع سبايدي" onClick={() => { show(pick(lines)); setPose(2); }}>
          <img src={"/sipo-spider/" + poses[pose] + ".png"} alt="" width="48" height="60" draggable={false} />
        </button>
      </div>
    </div>
  );
}
