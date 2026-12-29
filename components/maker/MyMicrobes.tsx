"use client";
import { useState } from "react";
import { LIMITS } from "@/lib/custom";
import type { Microbe } from "@/lib/game";
import { fit } from "../fit";
import { LookCanvas } from "../MicrobeSprite";
import { Icon } from "../Sprite";

interface Props { list: Microbe[]; notice: string; onHome: () => void; onPlay: (id: string) => void; onNew: () => void; onEdit: (m: Microbe) => void; onDelete: (m: Microbe) => void }

export default function MyMicrobes({ list, notice, onHome, onPlay, onNew, onEdit, onDelete }: Props) {
  const [sure, setSure] = useState("");
  const full = list.length >= LIMITS.maxMicrobes;
  return (
    <main className="scr two font-(family-name:--jua) [--dot:var(--jua)]">
      <div className="pane">
        <div className="bar2">
          <button className="btn n-btn sq" onClick={onHome} aria-label="처음 화면으로"><Icon name="back" /></button>
          <h1 className="pt2">내가 만든 미생물</h1><span className="cnt">{list.length} / {LIMITS.maxMicrobes}</span>
        </div>
        <p className="msg n-msg" aria-live="polite">{notice || "만든 미생물은 무작위로 분양되고, 침입자로도 나타나요."}</p>
        <button className={`btn cta ${full ? "n-off" : "n-go"}`} disabled={full} onClick={onNew}>{full ? "더 만들려면 하나를 지워 주세요" : "새로 만들기"}</button>
        <p className="nd">이 기기의 브라우저에만 저장돼요. 브라우저 기록을 지우면 함께 사라져요.</p>
      </div>
      <div className="pane">
        {!list.length && <p className="msg n-msg">아직 만든 미생물이 없어요.</p>}
        {list.map((m) => (
          <section key={m.id} className="n-panel">
            <div className="flex items-center gap-[9px]">
              <LookCanvas look={m.look!} unit={2} crop={[6, 8, 60, 48]} className="shrink-0" label={m.name} />
              <div className="min-w-0"><h2 className="dn" style={fit(m.name, 17, 160)}>{m.name}</h2><p className="nd leading-[21px]">{m.medium} 배지<br />밥: {m.foods.join(", ")}<br />약: {m.killedBy.join(", ")}</p></div>
            </div>
            <div className="mt-[3px] grid grid-cols-[2fr_1fr_1fr] gap-[3px]">
              <button className="btn n-btn min-h-[45px] text-[16px]" onClick={() => onPlay(m.id)}>바로 키워 보기</button>
              <button className="btn n-btn min-h-[45px] text-[16px]" aria-label={`${m.name} 고치기`} onClick={() => onEdit(m)}>고치기</button>
              <button className="btn n-btn warnt min-h-[45px] text-[16px]" aria-label={`${m.name} ${sure === m.id ? "정말 지우기" : "지우기"}`} onClick={() => { if (sure === m.id) { setSure(""); onDelete(m); } else setSure(m.id); }}>{sure === m.id ? "정말?" : "지우기"}</button>
            </div>
            {sure === m.id && <p className="hint warnt">한 번 더 누르면 지워져요. 되돌릴 수 없고 도감에서도 사라져요.</p>}
          </section>
        ))}
      </div>
    </main>
  );
}
