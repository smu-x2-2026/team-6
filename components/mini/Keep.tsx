"use client";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { keepInside, keepResult, keepSound, keepStart, keepTick, MINI_RULES, type KeepPlay } from "@/lib/minigame";
import { play as playSound } from "../sound";
import RoundFrame, { capture } from "./RoundFrame";
import { useRound } from "./useRound";

/** 방향키로 알맞은 범위 지키기. 꾹 누르기는 인정하지 않고, 터치 기기에만 화살표 버튼을 보여 준다 */
export default function Keep({ play: c, onEnd }: { play: KeepPlay; onEnd: (score: number) => void }) {
  const span = c.max - c.min;
  const state = useRef({ v: c.v, record: keepStart(), jump: 2.2, held: false });
  const bar = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(c.v);
  const [warn, setWarn] = useState(false);
  const set = (x: number) => { state.current.v = Math.max(c.min, Math.min(c.max, x)); setValue(state.current.v); };

  const { left, ended } = useRound(MINI_RULES.seconds.k, () => keepResult(state.current.record), onEnd, (dt) => {
    const s = state.current;
    s.record = keepTick(s.record, keepInside(c, s.v), dt);
    s.jump -= dt;
    let d = c.drift * dt;
    if (s.jump < 0) {
      s.jump = 2 + Math.random();
      d += Math.sign(c.drift) * span * MINI_RULES.keepJump;
      setWarn(true);
    } else if (s.jump < 1.5) setWarn(false);
    if (!s.held) set(s.v + d);
  });
  const nudge = (d: number) => {
    if (ended.current) return;
    playSound(keepSound(d)); // 누를 때마다: 올리면 '띡', 내리면 '뚝'
    set(state.current.v + d * span * MINI_RULES.keepNudge);
  };
  const press = useRef(nudge);
  useEffect(() => { press.current = nudge; });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      e.preventDefault();
      if (!e.repeat) press.current(e.key === "ArrowUp" ? 1 : -1);
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, []);
  const slide = (e: PointerEvent) => {
    if (ended.current || !state.current.held) return;
    const r = bar.current!.getBoundingClientRect();
    set(c.min + ((r.bottom - e.clientY) / r.height) * span);
  };
  const up = () => { state.current.held = false; };
  const pc = (v: number) => ((v - c.min) / span) * 100;
  return (
    <RoundFrame left={left} how={`${c.name ?? "온도"}를 방향키(↑↓)로 ${c.lo}~${c.hi}${c.u}에 지키기`}>
      <div
        className="gaugev" ref={bar} tabIndex={0} onPointerMove={slide} onPointerUp={up} onPointerCancel={up}
        onPointerDown={(e) => { if (e.pointerType === "mouse") return; e.preventDefault(); capture(e.currentTarget, e.pointerId); state.current.held = true; slide(e); }}
      >
        <i className="z" style={{ bottom: `${pc(c.lo)}%`, height: `${pc(c.hi) - pc(c.lo)}%` }} />
        <i className="h" style={{ bottom: `${pc(value)}%` }} />
      </div>
      <p className={`hint ${warn ? "warnt" : ""}`} aria-live="off">{value.toFixed(span < 20 ? 1 : 0)}{c.u}{keepInside(c, value) ? " · 범위 안" : ""}</p>
      <div className="grid2 touchkeys">
        <button className="btn n-btn" aria-label="올리기" onPointerDown={() => nudge(1)}>▲</button>
        <button className="btn n-btn" aria-label="내리기" onPointerDown={() => nudge(-1)}>▼</button>
      </div>
    </RoundFrame>
  );
}
