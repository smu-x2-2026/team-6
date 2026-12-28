"use client";
import { useState, type ReactNode } from "react";
import { describeLook, faceOf, FIRST_LOOK, PARTS, randomLook, type Look, type Mood, type PartKey } from "@/lib/look";
import { LookCanvas } from "../MicrobeSprite";
import QuitButton from "../QuitButton";
import LookScene from "./LookScene";

const MOODS: [Mood, string][] = [["happy", "기쁨"], ["sad", "슬픔"], ["ouch", "아픔"], ["cool", "최고"], ["cry", "울음"]];

function Choice({ on, onClick, children, check = true }: { on: boolean; onClick: () => void; children: ReactNode; check?: boolean }) {
  return (
    <button
      aria-pressed={on} onClick={onClick}
      className={`relative flex min-w-0 flex-col items-center justify-center gap-[3px] border-3 border-solid px-0 pt-[6px] pb-[3px] font-(family-name:--jua) active:translate-y-[3px] ${on ? "border-(--ink) bg-(--agar) shadow-[3px_3px_0_var(--ink)]" : "border-[#8B9A9A] bg-(--white)"}`}
    >
      {on && check && <span className="absolute top-0 right-[3px]" aria-hidden="true">✓</span>}
      {children}
    </button>
  );
}

/** 부품마다 잘 보이는 곳만 크게: [배율, 폭, 높이, 가운데 x, 가운데 y] */
function closeUp(key: PartKey, look: Look): { unit: number; crop: [number, number, number, number] } {
  const [fx, fy] = faceOf(look);
  const [unit, w, h, cx, cy] =
    key === "tail" ? [1, 72, 48, 36, 34] : key === "eye" || key === "mouth" ? [4, 24, 16, fx, fy + 1] : key === "head" ? [3, 32, 24, fx, fy - 9] : [2, 46, 34, 36, 34];
  return { unit, crop: [cx - w / 2, cy - h / 2, w, h] };
}

export default function Assemble({ look, onChange, onNext, onQuit }: { look: Look; onChange: (l: Look) => void; onNext: () => void; onQuit: () => void }) {
  const [part, setPart] = useState<PartKey>("body");
  const [mood, setMood] = useState<Mood>("happy");
  const now = PARTS.find((p) => p.key === part)!;
  const [fx, fy] = faceOf(look);
  const swap = (l: Look) => { setMood("happy"); onChange(l); };
  return (
    <main className="scr two font-(family-name:--jua) [--dot:var(--jua)]">
      <div className="pane max-[799px]:contents">
        <div className="bar2"><h1 className="pt2">미생물 만들기</h1><QuitButton onQuit={onQuit} text="그만두기" confirm="한 번 더 누르면 사라져요" /></div>
        <LookScene look={look} mood={mood} label={`내가 조립한 미생물. ${describeLook(look)}`} />
        <h2 className="ask mb-0 max-[799px]:order-1">표정 미리 보기</h2>
        <div className="grid grid-cols-5 gap-[6px] text-[15px] leading-[18px] max-[799px]:order-1">
          {MOODS.map(([key, name]) => (
            <Choice key={key} on={mood === key} onClick={() => setMood(key)} check={false}>
              <LookCanvas look={look} mood={key} unit={2} crop={[fx - 12, fy - 8, 24, 18]} />{name}
            </Choice>
          ))}
        </div>
        <p className="nd max-[799px]:order-1">표정은 게임 상황에 맞춰 저절로 바뀌어요.</p>
      </div>
      <div className="pane max-[799px]:contents">
        <div className="grid grid-cols-4 gap-x-[6px] gap-y-[3px]">
          {PARTS.map((p) => (
            <button key={p.key} className={`btn min-h-[48px] text-[17px] ${p.key === part ? "n-sel" : "n-btn"}`} aria-pressed={p.key === part} onClick={() => setPart(p.key)}>{p.name}</button>
          ))}
        </div>
        <h2 className="ask mb-0">{now.name} 고르기</h2>
        <div className="grid grid-cols-3 gap-[6px]">
          {now.options.map((name, i) => {
            // 몸과 머리는 다른 장식에 가리지 않게 보여 준다
            const shown: Look = { ...look, [part]: i, ...(part === "body" ? { tail: 0, hair: 0, head: 0 } : part === "head" ? { tail: 0 } : {}) };
            return <Choice key={name} on={look[part] === i} onClick={() => onChange({ ...look, [part]: i })}><LookCanvas look={shown} {...closeUp(part, shown)} />{name}</Choice>;
          })}
        </div>
        <div className="push" />
        <div className="grid2">
          <button className="btn n-btn text-[17px]" onClick={() => swap(randomLook(Math.random))}>아무거나 섞기</button>
          <button className="btn n-btn text-[17px]" onClick={() => swap(FIRST_LOOK)}>처음 모습으로</button>
        </div>
        <button className="btn n-go cta" onClick={onNext}>다음: 이름과 밥 적기</button>
      </div>
    </main>
  );
}
