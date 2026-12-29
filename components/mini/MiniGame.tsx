"use client";
import { useEffect, useRef, useState } from "react";
import { microbe } from "@/lib/game";
import { answerOf, average, MINI, miniGrade, type Art, type MiniStep } from "@/lib/minigame";
import { miniResultSound } from "@/lib/sound";
import { saveMiniBest } from "@/lib/storage";
import Pips from "../Pips";
import { play as playSound } from "../sound";
import { Icon, Sprite } from "../Sprite";
import Drop from "./Drop";
import Keep from "./Keep";
import Rub from "./Rub";
import Trace from "./Trace";

function Round({ step, hint, onEnd }: { step: MiniStep; hint?: string; onEnd: (score: number) => void }) {
  const p = step.play;
  if (p.y === "t") return <Trace play={p} onEnd={onEnd} />;
  if (p.y === "d") return <Drop play={p} hint={hint} onEnd={onEnd} />;
  if (p.y === "r") return <Rub play={p} onEnd={onEnd} />;
  return <Keep play={p} onEnd={onEnd} />;
}

function MiniScene({ id, art, sad }: { id: string; art: Art[]; sad: boolean }) {
  const m = microbe(id);
  return (
    <div className="scene mscene">
      <Sprite name={`wash-${m.wash}`} x={168} y={117} />
      {art.map(([name, x, y, cls]) => <Sprite key={name} name={name} x={x} y={y} cls={cls} />)}
      <Sprite name={`${id}-s${sad ? "-sad" : ""}`} x={282} y={189} label={m.name} />
    </div>
  );
}

/** 미생물로 무엇을 만드는지 단계별로 따라 하기 */
export default function MiniGame({ id, hard, onDex }: { id: string; hard: boolean; onDex: () => void }) {
  const game = MINI[id]!, total = game.steps.length;
  const [at, setAt] = useState(0);
  const [scores, setScores] = useState<number[]>([]);
  const main = useRef<HTMLButtonElement>(null);
  const answered = scores.length > at, finished = at >= total;
  const cheer = finished ? miniResultSound(average(scores)) : null; // 본게임처럼 A등급 이상은 환호, D등급은 야유
  useEffect(() => { if (cheer) playSound(cheer); }, [cheer]);
  useEffect(() => { if (answered || finished) main.current?.focus({ preventScroll: true }); }, [answered, finished]);

  const next = () => {
    if (at === total - 1) saveMiniBest(id, average(scores));
    setAt(at + 1);
  };
  const head = (
    <div className="bar2">
      <button className="btn n-btn sq" onClick={onDex} aria-label="도감으로"><Icon name="back" /></button>
      <h1 className="pt2">{game.name}</h1>
      <Pips total={total} now={at + 1} all={finished} label={`${total}단계 중 ${Math.min(at + 1, total)}단계`} />
    </div>
  );

  if (finished) {
    const avg = average(scores), grade = miniGrade(avg), face = grade === "S" ? "cool" : grade === "D" ? "cry" : "happy";
    return (
      <main className="scr two play mini">
        <div className="pane">
          {head}
          <div className="scene mscene">
            <Sprite name={`wash-${grade === "D" ? "mint" : "cream"}`} x={168} y={117} />
            <Sprite name={`${id}-${face}`} x={105} y={126} label={microbe(id).name} />
            <Sprite name={game.product} x={243} y={132} label={game.made} />
            {grade !== "D" && <><Sprite name="spark" x={204} y={66} /><Sprite name="spark" x={300} y={186} /></>}
            <Sprite name={`stamp-${grade}`} x={291} y={48} label={`${grade}등급 도장`} />
          </div>
          <div className="res"><p className="resh">{grade === "D" ? `${game.made} 만들기 D등급` : `${game.made} 완성! ${grade}등급`}</p><p>평균 {avg}점</p></div>
        </div>
        <div className="pane">
          <ol className="ml n-panel">{game.steps.map((s, i) => <li key={i}><span>{i + 1}. {s.title}</span><b>{scores[i]}점</b></li>)}</ol>
          <p className="msg n-msg">{game.tail}</p>
          <p className="nd">실제 공정을 단순하게 줄인 게임용 과정이에요.</p>
          <div className="push" />
          <button ref={main} className="btn n-go cta" onClick={() => { setScores([]); setAt(0); }}>다시 만들기</button>
          <button className="btn n-btn" onClick={onDex}><Icon name="book" /> 도감으로</button>
        </div>
      </main>
    );
  }

  const step = game.steps[at], score = scores[at];
  return (
    <main className="scr two play mini">
      <div className="pane">{head}<MiniScene id={id} art={step.art} sad={answered && score < 60} /></div>
      <div className="pane">
        <h2 className="ask">{at + 1}. {step.title}</h2>
        {!hard && <p className="msg n-msg">{step.desc}</p>}
        <div id="wg">
          {answered ? (
            <>
              <div className="fb n-panel" aria-live="polite"><p className="resh">{score >= 85 ? "아주 좋아요!" : score >= 60 ? "좋아요" : "아쉬워요"}</p><p>{score}점</p></div>
              {step.play.y === "d" && step.why && (
                <p className="why n-msg"><b>정답 · {answerOf(step.play)}</b>{step.why}</p>
              )}
              <div className="push" />
              <button ref={main} className="btn n-go cta" onClick={next}>{at === total - 1 ? "결과 보기" : "다음 단계"}</button>
            </>
          ) : (
            <Round key={at} step={step} hint={hard ? undefined : step.hint} onEnd={(s) => setScores((all) => [...all, s])} />
          )}
        </div>
      </div>
    </main>
  );
}
