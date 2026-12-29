import type { ReactNode } from "react";

export default function RoundFrame({ left, how, children }: { left: number; how: string; children: ReactNode }) {
  return (
    <>
      <div className="track thin" role="img" aria-label="남은 시간"><i className="fill time" style={{ width: `${left * 100}%` }} /></div>
      <p className="hint"><b>{how}</b></p>
      <div>{children}</div>
    </>
  );
}

/** 판(300×200) 안에서의 위치 */
export const padPoint = (e: { clientX: number; clientY: number }, el: Element): [number, number] => {
  const r = el.getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * 300, ((e.clientY - r.top) / r.height) * 200];
};
export const capture = (el: Element, id: number) => {
  try { el.setPointerCapture(id); } catch { /* 지원하지 않는 기기 */ }
};
