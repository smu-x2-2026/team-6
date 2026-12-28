"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Medium } from "@/lib/game";
import QuitButton from "./QuitButton";
import { MicrobeSprite } from "./MicrobeSprite";
import { snap, Sprite, spriteSize, UNIT } from "./Sprite";

const COLONIES = [[-21, -18], [20, -15], [18, 19], [-17, 16]];
type Spot = [x: number, y: number];

/** 첫 도말: 문지를수록 콜로니가 선명해진다 */
export default function Smear({ me, medium, keyboard, onDone, onQuit }: { me: string; medium: Medium; keyboard: boolean; onDone: () => void; onQuit: () => void }) {
  const [w, h] = spriteSize(`dish-${medium}-big`);
  const [sw, sh] = spriteSize("spreader");
  const dish = useRef<HTMLDivElement>(null);
  const last = useRef<Spot | null>(null);
  const [spot, setSpot] = useState<Spot>([w / 2, h / 2]);
  const [trail, setTrail] = useState<Spot[]>([]);
  const [progress, setProgress] = useState(0);
  const done = progress >= 100;

  useEffect(() => { if (keyboard) dish.current?.focus({ preventScroll: true }); }, [keyboard]);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(onDone, 1200);
    return () => clearTimeout(t);
  }, [done, onDone]);

  // 손(포인터)은 막대 끝, 문지르는 곳은 위쪽 가로대
  const at = (e: PointerEvent): Spot => {
    const r = dish.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * w - (sw - 4 * UNIT) + sw / 2, ((e.clientY - r.top) / r.height) * h - sh + 6];
  };
  const rub = (p: Spot, amount: number) => {
    setSpot(p);
    if (done || Math.hypot(p[0] - w / 2, p[1] - h / 2) > w / 2 - 21) return;
    setTrail((t) => [...t, p]);
    setProgress((n) => Math.min(100, n + amount));
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* 지원하지 않는 기기 */ }
    last.current = at(e);
    rub(last.current, 5);
  };
  const move = (e: PointerEvent) => {
    const p = at(e);
    setSpot(p);
    if (!last.current) return;
    const d = Math.hypot(p[0] - last.current[0], p[1] - last.current[1]);
    if (d > 10) { rub(p, d / 12); last.current = p; }
  };
  const up = () => { last.current = null; };

  return (
    <div className="ov dim touch-none" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div className="col" id="smear">
        {!done && <QuitButton onQuit={onQuit} />}
        <p className="dimh">{done ? "도말 완료!" : <>막대 끝을 잡고<br />문질러 주세요</>}</p>
        <div
          className="stage" ref={dish} tabIndex={0} role="button" aria-label="배지 문지르기" style={{ width: w, height: h }}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            rub([w * 0.3 + Math.random() * w * 0.4, h * 0.3 + Math.random() * h * 0.4], 20);
          }}
        >
          <Sprite name={`dish-${medium}-big`} x={w / 2} y={h / 2} />
          <div id="trail">{trail.map(([x, y], i) => <i key={i} style={{ left: snap(x) - 3, top: snap(y) - 3 }} />)}</div>
          <div id="col" style={{ opacity: progress / 100, filter: `blur(${8 * (1 - progress / 100)}px)` }}>
            {COLONIES.map(([x, y], i) => <MicrobeSprite key={i} id={me} kind="dot1" x={w / 2 + x * UNIT} y={h / 2 + y * UNIT} />)}
            <MicrobeSprite id={me} kind="small" x={w / 2} y={h / 2} />
          </div>
          <i className="sp" id="spr" style={{ width: sw, height: sh, backgroundImage: "url(/sprites/spreader.png)", left: snap(spot[0] - sw / 2), top: snap(spot[1] - 6) }} />
        </div>
        <div className="prog"><span className="bar"><i className="fill" style={{ width: `${progress}%` }} /></span><span className="gv">{Math.round(progress)}%</span></div>
        <p className="dimp">문지를수록 콜로니가 선명해져요.<br />키보드는 Enter 또는 스페이스.</p>
      </div>
    </div>
  );
}
