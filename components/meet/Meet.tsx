"use client";
import { useEffect, useRef, useState } from "react";
import sizes from "@/data/sprites.json";
import { ALL_OPEN, DECOR, outfitOf, plainWall, usable, type Decor } from "@/lib/decor";
import { customMicrobes, MICROBES, microbe } from "@/lib/game";
import { friends, lineOf, MAX_ON_HAND, MEET, restorePicks, toggle } from "@/lib/meet";
import { loadDecor, loadEarned, loadHand, loadRecords, saveDecor, saveHand } from "@/lib/storage";
import { fit } from "../fit";
import { MicrobeSprite } from "../MicrobeSprite";
import { Icon } from "../Sprite";
import Decorate from "./Decorate";
import { lookImages, startScene, type Friend } from "./scene";

const SIZE = sizes as unknown as Record<string, [number, number]>;

/** 장면에 올릴 그림을 준비한다. 기본 미생물은 그림 파일, 내가 만든 미생물은 조립한 모습 */
function toFriend(id: string): Friend {
  const m = microbe(id);
  if (m.look) return { id, name: m.name, custom: true, unit: 2, ...lookImages(m.look) };
  const [w, h] = SIZE[`${id}-s`];
  return { id, name: m.name, custom: false, unit: 3, a: `/sprites/${id}-s.png`, b: `/sprites/${id}-s-sad.png`, w, h };
}

/** 나의 미생물 만나기: 등록한 미생물과 내가 만든 미생물을 손 위에 올려 쓰다듬는다 */
export default function Meet({ onDex }: { onDex: () => void }) {
  // 주소 끝에 ?unlock 을 붙이면 기본 미생물이 모두 나오고 꾸미기도 모두 열림 (시연용)
  const [demo] = useState(() => new URLSearchParams(window.location.search).has("unlock"));
  const [all] = useState(() => friends(MICROBES.map((m) => m.id), loadRecords(), customMicrobes().map((m) => m.id), demo));
  const [earned] = useState(() => (demo ? ALL_OPEN : loadEarned()));
  const [picks, setPicks] = useState(() => restorePicks(loadHand(), all));
  const [picking, setPicking] = useState(false);
  const [saved, setDecor] = useState<Decor>(loadDecor);
  const decor = usable(saved, earned); // 잠긴 것을 골라 둔 채면 처음 것으로 보여 준다
  const { glove, hat: cap, wall: paper } = outfitOf(decor);
  const [decorating, setDecorating] = useState(false);
  const [tip, setTip] = useState("");
  const [said, setSaid] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  const scene = useRef<HTMLDivElement>(null), fist = useRef<HTMLImageElement>(null);
  const wall = useRef<HTMLCanvasElement>(null), big = useRef<HTMLCanvasElement>(null), hat = useRef<HTMLCanvasElement>(null);
  const floor = useRef<HTMLCanvasElement>(null), arm = useRef<HTMLCanvasElement>(null), air = useRef<HTMLCanvasElement>(null);
  const choose = useRef<HTMLButtonElement>(null), dress = useRef<HTMLButtonElement>(null), back = useRef<"choose" | "dress" | null>(null);

  useEffect(() => {
    if (picking || decorating) return;
    if (back.current) { (back.current === "dress" ? dress : choose).current?.focus({ preventScroll: true }); back.current = null; }
    return startScene(
      { scene: scene.current!, wall: wall.current!, big: big.current!, hat: hat.current!, fist: fist.current!, floor: floor.current!, arm: arm.current!, air: air.current! },
      picks.map(toFriend),
      { glove, hat: cap, wall: paper },
      { onSay: setSaid, onReady: () => setState("ready"), onFail: () => setState("failed") },
    );
  }, [picking, decorating, picks, glove, cap, paper]);

  const pick = (id: string) => {
    const next = toggle(picks, id);
    setTip(next.full ? `${MAX_ON_HAND}마리가 다 찼어요. 올린 친구를 먼저 한 마리 내려 주세요.` : "");
    if (next.full) return;
    setPicks(next.picks);
    saveHand(next.picks);
  };

  if (decorating)
    return <Decorate decor={decor} earned={earned} onChange={(d) => { setDecor(d); saveDecor(d); }} onDone={() => { back.current = "dress"; setSaid(null); setState("loading"); setDecorating(false); }} />;

  if (picking) {
    const full = picks.length >= MAX_ON_HAND;
    return (
      <main className="scr meetpick">
        <div className="bar2">
          <h1 className="pt">손에 올릴 친구</h1>
          <span className="cnt n-msg mcount">{picks.length} / {MAX_ON_HAND}</span>
        </div>
        <p className="nd" aria-live="polite">{tip || `손에는 ${MAX_ON_HAND}마리까지 올릴 수 있어요. 올릴 친구를 눌러 골라요.`}</p>
        <div className="mtiles">
          {all.map((id) => {
            const m = microbe(id), yes = picks.includes(id), off = full && !yes;
            return (
              <button key={id} className={`btn mtile ${yes ? "n-sel" : "n-btn"}${off ? " off" : ""}`} aria-pressed={yes} aria-disabled={off || undefined} onClick={() => pick(id)}>
                <i className="mart"><MicrobeSprite id={id} kind="small" x={69} y={60} /></i>
                <span style={fit(m.name, 15, 132)}>{yes ? "✓ " : ""}{m.name}</span>
              </button>
            );
          })}
        </div>
        <div className="push" />
        <button className="btn n-go cta mdone" onClick={() => { back.current = "choose"; setSaid(null); setState("loading"); setPicking(false); }}>다 골랐어요</button>
      </main>
    );
  }

  const name = said && picks.includes(said) ? microbe(said).name : null;
  const idle = state === "failed" ? MEET.say.failed : state === "loading" ? MEET.say.loading : !all.length ? MEET.say.noFriends : !picks.length ? MEET.say.noPicks : MEET.say.idle;
  return (
    <main className={`scr meet${plainWall(paper) ? "" : " walled"}`}>
      <div className="bar2 mbar">
        <button className="btn n-btn sq" onClick={onDex} aria-label="도감으로"><Icon name="back" /></button>
        <h1 className="pt">나의 미생물</h1>
      </div>
      <div className="mscn" ref={scene}>
        <canvas ref={wall} className="mwall" hidden />
        <canvas ref={big} className="mbig" />
        <canvas ref={hat} className="mhat" hidden />
        <canvas ref={floor} className="mfloor" />
        <canvas ref={arm} className="marm" />
        {/* eslint-disable-next-line @next/next/no-img-element -- 도트 그림은 확대·축소 없이 그대로 보여 준다 */}
        <img ref={fist} className="mfist" alt="" />
        <canvas ref={air} className="mair" />
      </div>
      <div className="mside">
        <p className="msay n-msg" aria-live="polite">{name ? <><b>{name}</b>{lineOf(said!)}</> : idle}</p>
        <div className={all.length > 0 ? "grid2" : undefined}>
          {all.length > 0 && <button ref={choose} className="btn n-btn" aria-label="손에 올릴 친구 고르기" onClick={() => { setTip(""); setPicking(true); }}>친구 고르기</button>}
          <button ref={dress} className="btn n-btn mdress" onClick={() => setDecorating(true)}>{DECOR.text.button}</button>
        </div>
        <p className="mwarn">{MEET.warning}</p>
      </div>
    </main>
  );
}
