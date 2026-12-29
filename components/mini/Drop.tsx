"use client";
import { useRef, useState, type PointerEvent } from "react";
import { shuffle } from "@/lib/game";
import { dropScore, dropSound, MINI_RULES, PIECE_SOUND, type DropPlay } from "@/lib/minigame";
import { play as playSound } from "../sound";
import RoundFrame, { capture } from "./RoundFrame";
import { useRound } from "./useRound";

/** 알맞은 조각을 끌어다 놓기 */
export default function Drop({ play, hint, onEnd }: { play: DropPlay; hint?: string; onEnd: (score: number) => void }) {
  const [pieces] = useState(() => shuffle(play.opt, Math.random));
  const [wrong, setWrong] = useState<string[]>([]);
  const [drag, setDrag] = useState<{ name: string; x: number; y: number; dx: number; dy: number } | null>(null);
  const slot = useRef<HTMLDivElement>(null);
  const result = useRef({ ok: false, wrong: 0 });
  const { left, finish, ended } = useRound(MINI_RULES.seconds.d, () => dropScore(result.current.ok, result.current.wrong), onEnd);

  const put = (name: string) => {
    if (ended.current) return;
    playSound(dropSound(true, name === play.opt[0])); // 칸에 놓았을 때: 맞으면 '딩동', 틀리면 '뿌뿌'
    if (name === play.opt[0]) {
      result.current.ok = true;
      finish();
    } else {
      result.current.wrong++;
      setWrong((w) => [...w, name]);
    }
  };
  const up = (e: PointerEvent) => {
    if (!drag) return;
    const r = slot.current!.getBoundingClientRect();
    if (e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top - 20 && e.clientY < r.bottom + 20) put(drag.name);
    else if (!ended.current) playSound(dropSound(false, false)); // 칸 밖에 내려놓으면 '톡'
    setDrag(null);
  };
  return (
    <RoundFrame left={left} how={`${play.q} (끌어다 놓기)`}>
      {hint && <p className="qh"><b>뜻</b>{hint}</p>}
      <div className="slot" ref={slot}>{wrong.length ? "맞지 않아요" : "여기에 놓기"}</div>
      <div className="grid2">
        {pieces.map((name) => (
          <button
            key={name} className="btn n-btn piece" disabled={wrong.includes(name)}
            style={drag?.name === name ? { transform: `translate(${drag.dx}px,${drag.dy}px)` } : undefined}
            onPointerDown={(e) => { e.preventDefault(); capture(e.currentTarget, e.pointerId); playSound(PIECE_SOUND); setDrag({ name, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }); }}
            onPointerMove={(e) => { if (drag?.name === name) setDrag({ ...drag, dx: e.clientX - drag.x, dy: e.clientY - drag.y }); }}
            onPointerUp={up} onPointerCancel={() => setDrag(null)}
            onClick={(e) => { if (e.detail === 0) put(name); }}
          >
            {name}
          </button>
        ))}
      </div>
    </RoundFrame>
  );
}
