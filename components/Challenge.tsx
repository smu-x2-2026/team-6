"use client";
import { useState } from "react";
import { CHALLENGES, dayKey, stickerCounts, streak, todays } from "@/lib/challenge";
import { customMicrobes, MICROBES } from "@/lib/game";
import { loadChallenge } from "@/lib/storage";
import { Icon, Sprite, spriteSize } from "./Sprite";

/** 배지가 정해진 과제는 그 배지에서 사는 친구 가운데 하나를 분양받는다. 정해지지 않았으면 아무나 */
function friendFor(medium?: string): string | undefined {
  const fit = [...MICROBES, ...customMicrobes()].filter((m) => m.medium === medium);
  return fit.length ? fit[Math.floor(Math.random() * fit.length)].id : undefined;
}

/** 도전 과제: 오늘의 과제 하나와 지금까지 모은 스티커 */
export default function Challenge({ onHome, onStart }: { onHome: () => void; onStart: (hard: boolean, id?: string) => void }) {
  const [now] = useState(() => new Date());
  const [progress] = useState(loadChallenge);
  const today = todays(now), done = Boolean(progress.done[dayKey(now)]);
  const counts = stickerCounts(progress);
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const hard = today.id.startsWith("hard");
  const go = () => onStart(hard, friendFor(today.medium));
  // 그림 키가 비슷한 스티커끼리 한 줄에 오도록 큰 것부터 놓는다. 줄마다 빈 곳이 줄어든다
  const board = [...CHALLENGES].sort((a, b) => spriteSize(b.sticker.art)[1] - spriteSize(a.sticker.art)[1]);
  const art = (name: string, label?: string) => {
    const h = spriteSize(name)[1];
    return <i className="sta" style={{ height: h }}><Sprite name={name} x={54} y={h / 2} label={label} /></i>;
  };
  return (
    <main className="scr chs">
      <div className="bar2">
        <button className="btn n-btn sq" onClick={onHome} aria-label="처음 화면으로"><Icon name="back" /></button>
        <h1 className="pt"><Icon name="spark" /> 도전 과제</h1>
      </div>
      <div className="chtop">
        <section className="pane ch n-panel">
          <h2 className="ask">오늘의 도전 <small>{now.getMonth() + 1}월 {now.getDate()}일</small></h2>
          <p className="cht">{today.text}</p>
          <div className="chr">
            {art(today.sticker.art)}
            <p>보상<b>{today.sticker.name} 스티커</b><span className={`gr ${done ? "s" : "d"}`}>{done ? "달성!" : "도전 중"}</span></p>
          </div>
        </section>
        <div className="pane">
          <p className="nd">한 판을 끝내면 자동으로 확인해요. 스티커는 하루에 1개 받아요. 점수와 등급은 그대로예요.</p>
          <div className="push" />
          {done
            ? <p className="msg n-msg empty">오늘의 도전을 마쳤어요. 내일 새 과제가 나와요.</p>
            : <button className={`btn cta ${hard ? "n-blue" : "n-go"}`} onClick={go}>{hard ? "하드 모드로 도전하기" : "도전하러 가기"}</button>}
        </div>
      </div>
      <div className="bar2">
        <h2 className="ask mb-0">스티커 판</h2>
        <span className="cnt">{total}개 · 이어서 {streak(progress, now)}일</span>
      </div>
      {!total && <p className="msg n-msg empty">아직 스티커가 없어요. 오늘의 도전을 달성하면 여기에 붙어요.</p>}
      <ul className="stk">
        {board.map((c) => {
          const n = counts[c.id] ?? 0;
          return (
            <li key={c.id} className={n ? "" : "none"}>
              {art(c.sticker.art, n ? undefined : "아직 받지 못한 스티커")}
              <b>{c.sticker.name}</b>
              <span>{n ? `${n}개` : "아직"}</span>
            </li>
          );
        })}
      </ul>
      <p className="nd">스티커는 이 기기에만 저장돼요.</p>
    </main>
  );
}
