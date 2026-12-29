"use client";
import { useEffect, useRef, useState } from "react";
import { DECOR, isOpen, itemsOf, outfitOf, needOf, paintWall, pic, type Decor, type Earned, type Kind, type Pic } from "@/lib/decor";
import { glovedHand, hatOn, show, stamp } from "./paint";

const KINDS: Kind[] = ["hand", "wall"];
/** 그림의 한 부분만 잘라 낸다 */
function crop(from: Pic, x: number, y: number, w: number, h: number): Pic {
  const out = pic(w, h);
  stamp(out, from, -x, -y);
  return out;
}
/** 미리보기 한 칸에 들어갈 그림. 손은 세로 화면용 큰 손의 손가락 쪽을 잘라서 보여 준다 */
async function preview(kind: Kind, id: string): Promise<Pic | null> {
  if (kind === "wall") return paintWall(id, 69, 39);
  const look = outfitOf({ hand: id, wall: "" }), hand = await glovedHand("tall", look.glove), hat = hatOn("tall", look.hat);
  if (!hat) return crop(hand, 36, look.glove === "sweat" ? 44 : 22, 69, 39); // 땀방울은 손가락 아래쪽에 있어서 조금 내려 자른다
  stamp(hand, hat.pic, hat.x, hat.y);
  return crop(hand, 52, 2, 69, 39);
}
function Swatch({ kind, id }: { kind: Kind; id: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    void preview(kind, id).then((p) => { if (alive && p && ref.current) show(ref.current, p); }).catch(() => { /* 그림을 못 읽으면 이름만 보인다 */ });
    return () => { alive = false; };
  }, [kind, id]);
  return <canvas ref={ref} className={`dsw${kind === "wall" && id === "grid" ? " dgrid" : ""}`} aria-hidden="true" />;
}
const fill = (text: string, values: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));

/** 꾸미기: 큰 손의 스킨과 배경을 고른다. 고르는 즉시 저장된다. 잠긴 것은 도감과 도전 과제를 채우면 열린다 */
export default function Decorate({ decor, earned, onChange, onDone }: { decor: Decor; earned: Earned; onChange: (d: Decor) => void; onDone: () => void }) {
  const T = DECOR.text;
  const [tip, setTip] = useState("");
  return (
    <main className="scr meetpick">
      <div className="bar2">
        <h1 className="pt">{T.title}</h1>
      </div>
      <p className={tip ? "dtip n-msg" : "dtip nd"} aria-live="polite">{tip || T.guide}</p>
      {KINDS.map((kind) => {
        const items = itemsOf(kind), have = kind === "hand" ? earned.dex : earned.tasks;
        const open = items.filter((x) => isOpen(kind, x.id, earned)).length;
        return (
          <section key={kind} className="dgroup" aria-label={T[kind]}>
            <div className="dtop">
              <h2 className="dh">{T[kind]}</h2>
              <span className="cnt">{open} / {items.length}</span>
            </div>
            {open < items.length && <p className="dhint">{kind === "hand" ? T.handHint : T.wallHint}</p>}
            <div className="mtiles">
              {items.map(({ id, name }) => {
                const yes = decor[kind] === id, need = needOf(kind, id);
                if (!isOpen(kind, id, earned)) {
                  const why = fill(kind === "hand" ? T.handTip : T.wallTip, { name, n: need, have: Math.min(have, need) });
                  return (
                    <button key={id} className="btn dtile n-btn off" aria-disabled="true" aria-label={`${T.locked}. ${why}`} onClick={() => setTip(why)}>
                      <Swatch kind={kind} id={id} />
                      <span>{T.locked} · {fill(kind === "hand" ? T.handNeed : T.wallNeed, { n: need })}</span>
                    </button>
                  );
                }
                return (
                  <button key={id} className={`btn dtile ${yes ? "n-sel" : "n-btn"}`} aria-pressed={yes} onClick={() => { setTip(""); onChange({ ...decor, [kind]: id }); }}>
                    <Swatch kind={kind} id={id} />
                    <span>{yes ? "✓ " : ""}{name}</span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
      <div className="push" />
      <button className="btn n-go cta mdone" onClick={onDone}>{T.done}</button>
    </main>
  );
}
