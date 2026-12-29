"use client";
import { useEffect, useRef } from "react";
import { customMicrobes, DRUGS, MEDIA, MICROBES } from "@/lib/game";
import { Icon, Sprite } from "./Sprite";

/** 연구원 노트: 배지와 약의 작용 */
export default function Note({ onClose }: { onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    close.current?.focus();
    return () => before?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);
  return (
    <div className="ov sheet" role="dialog" aria-modal="true" aria-label="연구원 노트" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="scr note">
        <div className="rings" aria-hidden="true" />
        <div className="bar2"><h1 className="pt"><Icon name="note" /> 연구원 노트</h1><button ref={close} className="btn n-btn sm" onClick={onClose}>닫기</button></div>
        <p className="nh">배지</p>
        {Object.entries(MEDIA).map(([m, info]) => (
          <div key={m} className="med">
            <i className="mp"><Sprite name={`plate-${m}-s`} x={36} y={36} /></i>
            <p><b>{m} 배지</b>{info.for}이 사는 집<br />{MICROBES.filter((k) => k.medium === m).map((k) => k.name).join(", ")}</p>
          </div>
        ))}
        <p className="nh">약이 작용하는 미생물 <small><i className="hit" /> 작용함</small></p>
        <table className="mx">
          <tbody>
            <tr><td />{MICROBES.map((k) => <th key={k.id} scope="col"><Icon name={`${k.id}-dot1`} /><span>{k.short}</span><span className="vh">{k.name}</span></th>)}</tr>
            {DRUGS.map(({ name }) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                {MICROBES.map((k) => {
                  const hit = k.killedBy.includes(name);
                  return <td key={k.id}><i className={hit ? "hit" : "miss"} /><span className="vh">{hit ? "작용함" : "작용 안 함"}</span></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="nk">{MICROBES.map((k) => <span key={k.id}><b>{k.short}</b> {k.name}</span>)}</p>
        {customMicrobes().length > 0 && (
          <>
            <p className="nh">내가 만든 미생물</p>
            {customMicrobes().map((k) => <p key={k.id} className="nd"><b>{k.name}</b> · {k.medium} 배지<br />작용하는 약: {k.killedBy.join(", ")}</p>)}
          </>
        )}
        <p className="nd">같은 밥을 이어서 주면 부산물이 쌓이거나 영양이 치우쳐 30% 덜 자라고 침입이 늘어요. 3번 연속이면 최고 등급은 A예요.</p>
        <p className="nf n-alert"><Icon name="warn" /> 내 친구에게도 작용하는 약을 쓰면 하트 1개와 크기 30을 잃어요.</p>
        <p className="nd">배지는 뒤집어서 배양해요. 뚜껑에 맺힌 물방울이 콜로니에 떨어지지 않아요.</p>
        <p className="nd">게임용 설정이며 실제 실험 방법이 아닙니다.</p>
      </div>
    </div>
  );
}
