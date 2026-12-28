"use client";
import { useState } from "react";
import { customMicrobes, MICROBES, microbe } from "@/lib/game";
import { mistakes } from "@/lib/learn";
import { MINI } from "@/lib/minigame";
import { clearRecords, loadMiniBest, loadRecords } from "@/lib/storage";
import { fit } from "./fit";
import { MicrobeSprite } from "./MicrobeSprite";
import { Icon, Sprite } from "./Sprite";

const GRADE_CLASS: Record<string, string> = { S: "s", A: "a", D: "d", B: "d" };

export default function Dex({ onHome, onMini, onWrong, onMeet }: { onHome: () => void; onMini: (id: string) => void; onWrong: () => void; onMeet: () => void }) {
  const [records, setRecords] = useState(loadRecords);
  const [best] = useState(loadMiniBest);
  const [sure, setSure] = useState(false);
  // 주소 끝에 ?unlock 을 붙이면 미니게임이 모두 열림 (시연용)
  const [unlock] = useState(() => new URLSearchParams(window.location.search).has("unlock"));
  const wins = (id: string) => records.filter((r) => r.me === id && r.grade !== "실패");
  const clear = () => {
    if (sure) {
      clearRecords();
      setRecords([]);
    }
    setSure(!sure);
  };

  return (
    <main className="scr two">
      <div className="pane">
        <div className="bar2">
          <button className="btn n-btn sq" onClick={onHome} aria-label="처음 화면으로"><Icon name="back" /></button>
          <h1 className="pt"><Icon name="book" /> 도감</h1>
          <span className="cnt">{MICROBES.filter((m) => wins(m.id).length).length} / {MICROBES.length} 등록</span>
        </div>
        <div className="grid2">
          {MICROBES.map((m) => {
            const win = wins(m.id);
            const game = MINI[m.id];
            const none = win.length ? "" : " none";
            const body = win.length ? (
              <>
                <span className="dn">{m.name}</span>
                <i className="da"><Sprite name={`blots-${m.wash}`} x={69} y={66} /><Sprite name={`${m.id}-s`} x={69} y={66} label={m.name} /></i>
                <span className="df">최고 {Math.max(...win.map((r) => r.score))}점</span>
              </>
            ) : (
              <>
                <span className="dn">? ? ?</span>
                <i className="da"><Sprite name={`${m.id}-sil`} x={69} y={66} label="아직 등록하지 않은 미생물" /></i>
                <span className="df">미등록</span>
              </>
            );
            return game && (win.length || unlock) ? (
              <button key={m.id} className={`dex n-btn${none}`} onClick={() => onMini(m.id)}>
                {body}
                <span className="dm">{game.name}{best[m.id] !== undefined ? ` ${best[m.id]}점` : ""}</span>
              </button>
            ) : (
              <div key={m.id} className={`dex n-panel${none}`}>
                {body}
                {game && <span className="dm off">등록하면 미니게임</span>}
              </div>
            );
          })}
        </div>
        {customMicrobes().length > 0 && (
          <>
            <h2 className="ask mb-0">내가 만든 미생물</h2>
            <div className="grid2">
              {customMicrobes().map((m) => {
                const win = wins(m.id);
                return (
                  <div key={m.id} className="dex n-panel">
                    <span className="dn" style={fit(m.name, 17, 135)}>{m.name}</span>
                    <i className="da overflow-hidden"><Sprite name={`blots-${m.wash}`} x={69} y={66} /><MicrobeSprite id={m.id} kind="small" x={69} y={66} label={m.name} /></i>
                    <span className="df">{win.length ? `최고 ${Math.max(...win.map((r) => r.score))}점` : "아직 성공 전"}</span>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
      <div className="pane">
        <button className="btn n-go cta" onClick={onMeet}>나의 미생물 만나기</button>
        <button className="btn n-btn" onClick={onWrong}><Icon name="note" /> 틀린 문제 노트 <small className="bn">{mistakes(records).length}개</small></button>
        <div className="bar2">
          <h2 className="ask mb-0">기록 <small>최근 50판</small></h2>
          {records.length > 0 && <button className="btn n-btn sm warnt" onClick={clear}>{sure ? "한 번 더 누르면 지워져요" : "기록 지우기"}</button>}
        </div>
        {records.map((r, i) => (
          <details key={i} className="rec n-panel">
            <summary className="rh">
              <b>{microbe(r.me).name}{r.hard ? " (하드)" : ""}</b>
              <span>{r.score}점</span>
              <i className={`gr ${GRADE_CLASS[r.grade] ?? "f"}`}>{r.grade === "B" ? "D" : r.grade}</i>
              <small>{r.date}</small>
            </summary>
            <dl>
              <dt>배지</dt><dd>{microbe(r.me).medium}</dd>
              <dt>뒤집기</dt><dd>{r.flip === undefined ? "기록 없음" : r.flip ? "뒤집어서 배양" : "뒤집지 않음"}</dd>
              <dt>밥</dt><dd>{r.foods.join(", ") || "없음"}</dd>
              <dt>침입</dt>
              <dd>
                {r.events.length ? r.events.map((e, j) => <div key={j}>{e.day}일째 {e.bug}: {e.uses.join(", ") || "약 사용 안 함"}</div>) : "없음"}
              </dd>
            </dl>
          </details>
        ))}
        {!records.length && <p className="msg n-msg empty">아직 기록이 없어요. 게임을 마치면 여기에 남아요.</p>}
      </div>
    </main>
  );
}
