"use client";
import { useEffect, useRef, useState } from "react";
import { MEDIA, RULES, type Medium } from "@/lib/game";
import { MicrobeSprite } from "./MicrobeSprite";
import Pips from "./Pips";
import QuitButton from "./QuitButton";
import { Sprite, spriteSize } from "./Sprite";

/** 다음 날로 넘어갈 때 배양기 화면 */
export function Incubate({ medium, next, onDone }: { medium: Medium; next: number; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2500);
    return () => clearTimeout(t);
  }, [onDone]);
  const [w, h] = spriteSize("incubator-37");
  return (
    <div className="ov dim" role="status">
      <div className="col">
        <p className="dimh">배양기에서<br />하루가 지나는 중</p>
        <div className="incbox" style={{ width: w, height: h }}>
          <Sprite name={`incubator-${MEDIA[medium].incubator}`} x={w / 2} y={h / 2} />
          <Sprite name={`plate-${medium}`} x={w / 2 - 3} y={h / 2 + 12} cls="spin" />
        </div>
        <div className="prog"><Pips total={RULES.days} now={next} /><span className="gv">{next <= RULES.days ? `${next}일째로` : "결과로"}</span></div>
        <p className="dimp">NA 배지는 37℃, YPDA 배지는 30℃.</p>
      </div>
    </div>
  );
}

/** 첫 배양 전: 뒤집어야 뚜껑에 맺힌 물방울이 배지에 떨어지지 않는다 */
export function FlipQuestion({ me, medium, onAnswer, onQuit }: { me: string; medium: Medium; onAnswer: (flip: boolean) => void; onQuit: () => void }) {
  const [step, setStep] = useState<"ask" | "no" | "turning" | "turned">("ask");
  const title = useRef<HTMLParagraphElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    if (step === "ask") return;
    const t = step === "turning" ? setTimeout(() => setStep("turned"), 350) : setTimeout(() => onAnswer(step === "turned"), step === "no" ? 700 : 1050);
    return () => clearTimeout(t);
  }, [step, onAnswer]);
  const [w, h] = spriteSize(`dish-${medium}`);
  return (
    <div className="ov dim" role="dialog" aria-modal="true" aria-labelledby="fq">
      <div className="col">
        {step === "ask" && <QuitButton onQuit={onQuit} />}
        <p className="dimh" id="fq" ref={title} tabIndex={-1}>배지를 뒤집을까요?</p>
        <div className="incbox" style={{ width: w, height: h }}>
          <div id="flipper" className={step === "turning" ? "f1" : step === "turned" ? "f2" : ""}>
            {step === "turned" ? <Sprite name={`dish-${medium}-inv`} x={w / 2} y={h / 2} /> : <><Sprite name={`dish-${medium}`} x={w / 2} y={h / 2} /><MicrobeSprite id={me} kind="small" x={w / 2} y={h / 2} /></>}
          </div>
        </div>
        <p className="dimp" aria-live="polite">{step === "no" ? "그대로 넣었어요." : step === "turned" ? "뒤집어서 넣었어요." : "배양기에 넣기 전에 골라 주세요."}</p>
        <div className="grid2 fbtn">
          <button className="btn n-btn" disabled={step !== "ask"} onClick={() => setStep("turning")}>Yes</button>
          <button className="btn n-btn" disabled={step !== "ask"} onClick={() => setStep("no")}>No</button>
        </div>
      </div>
    </div>
  );
}
