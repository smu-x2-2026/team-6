"use client";
import { useRef, useState, type PointerEvent } from "react";
import { MINI_RULES, rubScore, rubSound, type Arrow, type RubPlay } from "@/lib/minigame";
import { play as playSound } from "../sound";
import RoundFrame, { capture, padPoint } from "./RoundFrame";
import { useRound } from "./useRound";

const KEYS: Record<string, Arrow> = { ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→" };

/** 화살표 순서대로 문지르기 */
export default function Rub({ play, onEnd }: { play: RubPlay; onEnd: (score: number) => void }) {
  const state = useRef({ n: 0, bad: 0 });
  const from = useRef<[number, number] | null>(null);
  const [view, setView] = useState({ n: 0, wrong: false });
  const { left, finish, ended } = useRound(MINI_RULES.seconds.r, () => rubScore(state.current.n, play.n, state.current.bad), onEnd);
  const turn = view.n % play.seq.length;

  const stroke = (arrow: Arrow) => {
    if (ended.current) return;
    const s = state.current, right = arrow === play.seq[s.n % play.seq.length][1];
    if (right) s.n++;
    else s.bad++;
    playSound(rubSound(right)); // 화살표 하나마다 '휙'
    setView({ n: s.n, wrong: !right });
    if (s.n >= play.n) finish();
  };
  const move = (e: PointerEvent) => {
    if (!from.current || ended.current) return;
    const p = padPoint(e, e.currentTarget), dx = p[0] - from.current[0], dy = p[1] - from.current[1];
    if (Math.hypot(dx, dy) <= MINI_RULES.rubDistance) return;
    from.current = null; // 한 번 그을 때마다 손을 뗐다가 다시 누른다
    stroke(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "→" : "←") : dy > 0 ? "↓" : "↑");
  };
  const up = () => { from.current = null; };
  return (
    <RoundFrame left={left} how="화살표 순서대로 판 위를 문질러요">
      <div className="order">{play.seq.map(([name, arrow], i) => <span key={i} className={i === turn ? "on" : ""}>{arrow} {name}</span>)}</div>
      <div
        className="pad rub" tabIndex={0} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onPointerDown={(e) => { e.preventDefault(); capture(e.currentTarget, e.pointerId); from.current = padPoint(e, e.currentTarget); }}
        onKeyDown={(e) => { const a = KEYS[e.key]; if (a) { e.preventDefault(); stroke(a); } }}
      >
        <b>{play.seq[turn][1]}</b>
        <small>{view.n} / {play.n}번 {view.wrong ? "순서가 달라요" : ""}</small>
      </div>
    </RoundFrame>
  );
}
