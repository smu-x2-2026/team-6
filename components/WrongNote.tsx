"use client";
import { useState } from "react";
import { RULES } from "@/lib/game";
import { MISTAKE_RULE, mistakes, type Mistake } from "@/lib/learn";
import { loadRecords } from "@/lib/storage";
import Sheet from "./Sheet";

// 이름 중간에서 줄이 바뀌지 않게 하나씩 감싼다
const names = (list: string[]) => list.map((n, i) => <span key={n} className="wn">{n}{i < list.length - 1 ? "," : ""}</span>);
const KINDS: [Mistake["kind"], string][] = [["약", "잘못 고른 약"], ["밥", "잘못 고른 밥"]];

/** 틀린 문제 노트: 기록에서 잘못 고른 밥과 약을 이유와 함께 모아 보여 준다 */
export default function WrongNote({ onClose }: { onClose: () => void }) {
  const [records] = useState(loadRecords);
  const all = mistakes(records);
  return (
    <Sheet title="틀린 문제 노트" icon="note" onClose={onClose}>
      {!records.length && <p className="msg n-msg empty">아직 기록이 없어요. 게임을 마치면 잘못 고른 밥과 약이 여기에 모여요.</p>}
      {records.length > 0 && !all.length && <p className="msg n-msg empty">틀린 문제가 없어요. 밥과 약을 모두 잘 골랐어요!</p>}
      {KINDS.map(([kind, title]) => {
        const list = all.filter((m) => m.kind === kind);
        return list.length > 0 && (
          <section key={kind} className="ws">
            <h2 className="nh">{title} <small>{list.length}개</small></h2>
            <p className="wrule">{MISTAKE_RULE[kind]}</p>
            <ul className="wl">
              {list.map((m, i) => (
                <li key={i} className="wc n-panel">
                  <h3 className="wh"><i className="wd">{m.days.join("·")}일째</i>{m.title}</h3>
                  {kind === "약" && (
                    <dl className="wr">
                      <dt className="bad">쓴 약</dt><dd className="bad">{names(m.picked)}</dd>
                      {m.right.length > 0 && <><dt className="good">맞는 약</dt><dd className="good">{names(m.right)}</dd></>}
                    </dl>
                  )}
                  {m.why.map((line) => <p key={line} className="wy">{line}</p>)}
                  <p className="wm">{m.who} · {m.date}</p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="nd">최근 {RULES.recordLimit}판 기록에서 모아요. 기록을 지우면 함께 지워져요. 게임용 설정이며 실제 실험 방법이 아닙니다.</p>
    </Sheet>
  );
}
