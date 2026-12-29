"use client";
import { useMemo, useRef, useState, type PointerEvent } from "react";
import { MINI_RULES, MISS_SOUND, traceMove, tracePath, tracePoints, traceScore, traceSound, traceSoundDue, type TracePlay } from "@/lib/minigame";
import { play as playSound } from "../sound";
import RoundFrame, { capture, padPoint } from "./RoundFrame";
import { useRound } from "./useRound";

const BASE_COLOR: Record<string, string> = { G: "#bfe8d2", A: "#ffd98a", T: "#f7a8bd", C: "#9fc3f0" };
const Tiles = ({ text, y }: { text: string; y: number }) =>
  [...text].map((k, i) => (
    <g key={i}>
      <rect x={15 + i * 45} y={y} width="43" height="40" fill={BASE_COLOR[k]} stroke="#22314D" strokeWidth="2" />
      <text x={37 + i * 45} y={y + 27} textAnchor="middle" fontSize="20">{k}</text>
    </g>
  ));

/** 선을 따라 긋기 */
export default function Trace({ play, onEnd }: { play: TracePlay; onEnd: (score: number) => void }) {
  const path = useMemo(() => tracePath(play), [play]);
  const points = useMemo(() => tracePoints(path), [path]);
  const state = useRef({ at: 0, off: false, miss: 0 });
  const down = useRef(false);
  const lastSound = useRef(0);
  const [at, setAt] = useState(0);
  const { left, finish, ended } = useRound(MINI_RULES.seconds.t, () => traceScore(state.current, points.length), onEnd);
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!down.current || ended.current) return;
    const before = state.current;
    state.current = traceMove(before, points, ...padPoint(e, e.currentTarget));
    // 선을 따라 나아갈 때마다 소리가 난다. 빨리 그어도 소리가 뭉치지 않게 사이를 둔다
    if (state.current.miss > before.miss) playSound(MISS_SOUND);
    else if (traceSoundDue(play, before.at, state.current.at) && e.timeStamp - lastSound.current > MINI_RULES.traceSoundGap * 1000) {
      lastSound.current = e.timeStamp;
      playSound(traceSound(play));
    }
    setAt(state.current.at);
    if (state.current.at >= points.length - 1) finish();
  };
  const up = () => { down.current = false; };
  const line = path.join(" ");
  return (
    <RoundFrame left={left} how={play.label}>
      <svg className="pad" viewBox="0 0 300 200" onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onPointerDown={(e) => { e.preventDefault(); capture(e.currentTarget, e.pointerId); down.current = true; move(e); }}>
        {play.dna && <><Tiles text="GAATTC" y={30} /><Tiles text="CTTAAG" y={130} /></>}
        <polyline points={line} fill="none" stroke="#1F8A5F" strokeWidth="20" opacity=".25" />
        <polyline points={line} fill="none" stroke="#22314D" strokeWidth="3" strokeDasharray="8 6" />
        <polyline points={at ? points.slice(0, at + 1).join(" ") : ""} fill="none" stroke="#D9412E" strokeWidth="6" />
        <circle cx={path[0][0]} cy={path[0][1]} r="10" fill="#D9412E" />
      </svg>
      <p className="hint">빨간 점에서 시작해요. 벗어나면 감점!</p>
    </RoundFrame>
  );
}
