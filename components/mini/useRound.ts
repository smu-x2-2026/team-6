"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { clampScore } from "@/lib/minigame";

/** 한 단계의 제한 시간. 시간이 끝나거나 finish를 부르면 점수를 한 번만 넘긴다 */
export function useRound(seconds: number, score: () => number, onEnd: (score: number) => void, tick?: (dt: number) => void) {
  const [left, setLeft] = useState(1);
  const ended = useRef(false);
  const latest = useRef({ score, onEnd, tick });
  useEffect(() => { latest.current = { score, onEnd, tick }; });
  const finish = useCallback(() => {
    if (ended.current) return;
    ended.current = true;
    latest.current.onEnd(clampScore(latest.current.score()));
  }, []);
  useEffect(() => {
    ended.current = false;
    const start = performance.now();
    let last = start;
    const timer = setInterval(() => {
      if (ended.current) return;
      const now = performance.now(), dt = (now - last) / 1000, rest = 1 - (now - start) / 1000 / seconds;
      last = now;
      setLeft(Math.max(0, rest));
      latest.current.tick?.(dt);
      if (rest <= 0) finish();
    }, 50);
    return () => clearInterval(timer);
  }, [seconds, finish]);
  return { left, finish, ended };
}
