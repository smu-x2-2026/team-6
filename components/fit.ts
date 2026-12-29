import type { CSSProperties } from "react";

const SMALLEST = 14; // 이보다 작으면 읽기 어려워서 줄을 바꾼다

/** 직접 적은 긴 이름이 버튼 밖으로 나가지 않게 글자를 줄이고, 그래도 길면 여러 줄로 보여 준다 */
export function fit(text: string, size: number, width: number): CSSProperties | undefined {
  const units = [...text].reduce((n, c) => n + (c.charCodeAt(0) > 0x2e7f ? 1 : 0.62), 0);
  const fontSize = Math.floor(width / units);
  if (fontSize >= size) return undefined;
  return fontSize >= SMALLEST ? { fontSize } : { fontSize: SMALLEST, lineHeight: "17px", whiteSpace: "normal" };
}
