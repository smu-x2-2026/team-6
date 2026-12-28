"use client";
import { useEffect, useState } from "react";

/** 두 번 눌러야 그만두는 버튼. 3초가 지나면 처음으로 돌아간다 */
export default function QuitButton({ onQuit, text = "첫 화면으로 돌아가기", confirm = "한 번 더 누르면 그만둬요 (기록 안 남음)" }: { onQuit: () => void; text?: string; confirm?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 3000);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button className="btn n-btn sm quit" onPointerDown={(e) => e.stopPropagation()} onClick={() => (armed ? onQuit() : setArmed(true))}>
      {armed ? confirm : text}
    </button>
  );
}
