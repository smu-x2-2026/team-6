// 미니게임 계산. 숫자와 문제는 data/minigames.json에 있다.
import data from "../data/minigames.json" with { type: "json" };

export type Art = [name: string, x: number, y: number, cls?: string];
export type Arrow = "↑" | "↓" | "←" | "→";
export interface TracePlay { y: "t"; label: string; dna?: number; round?: number }
export interface DropPlay { y: "d"; q: string; opt: string[] } // opt의 첫 번째가 정답
export interface RubPlay { y: "r"; seq: [name: string, arrow: Arrow][]; n: number }
export interface KeepPlay { y: "k"; min: number; max: number; lo: number; hi: number; u: string; v: number; drift: number; name?: string }
export type Play = TracePlay | DropPlay | RubPlay | KeepPlay;
/** hint: 고르기 문제를 풀기 전에 보여 주는 뜻풀이, why: 푼 뒤에 보여 주는 정답 설명 */
export interface MiniStep { title: string; desc: string; hint?: string; why?: string; art: Art[]; play: Play }
export interface MiniGameData { name: string; made: string; product: string; tail: string; steps: MiniStep[] }

export const MINI_RULES = data.rules;
export const MINI = data.games as unknown as Record<string, MiniGameData | undefined>;

export const clampScore = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
export const average = (scores: number[]) => Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
export const miniGrade = (avg: number) => (avg >= MINI_RULES.gradeS ? "S" : avg >= MINI_RULES.gradeA ? "A" : "D");

export type Point = [number, number];
export const tracePath = (p: TracePlay): Point[] =>
  p.round
    ? [[150, 30], [225, 60], [240, 120], [180, 170], [110, 165], [62, 115], [80, 55], [150, 30]]
    : [[60, 40], [60, 100], [240, 100], [240, 165]];

/** 길을 약 6칸 간격의 점으로 나눈다 */
export function tracePoints(path: Point[]): Point[] {
  const pts: Point[] = [];
  path.slice(1).forEach((b, i) => {
    const a = path[i];
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6);
    for (let j = 0; j < n; j++) pts.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  });
  pts.push(path[path.length - 1]);
  return pts;
}

export interface TraceState { at: number; off: boolean; miss: number }
export function traceMove(s: TraceState, pts: Point[], x: number, y: number): TraceState {
  let best = 99;
  let bi = s.at;
  for (let i = s.at; i < Math.min(pts.length, s.at + MINI_RULES.traceLook); i++) {
    const d = Math.hypot(pts[i][0] - x, pts[i][1] - y);
    if (d < best) { best = d; bi = i; }
  }
  if (best < MINI_RULES.traceHit) return { ...s, at: bi, off: false };
  const d = Math.hypot(pts[s.at][0] - x, pts[s.at][1] - y);
  return d > MINI_RULES.traceOut && !s.off ? { ...s, off: true, miss: s.miss + 1 } : s;
}

export const traceScore = (s: TraceState, total: number) => (s.at / (total - 1)) * 100 - s.miss * MINI_RULES.traceMiss;
/** 고르기 문제의 정답 */
export const answerOf = (p: DropPlay) => p.opt[0];
export const dropScore = (ok: boolean, wrong: number) => (ok ? 100 - wrong * MINI_RULES.dropWrong : 0);
export const rubScore = (n: number, total: number, bad: number) => (n / total) * 100 - bad * MINI_RULES.rubWrong;
export const keepScore = (inside: number, all: number) => (all ? (inside / all / MINI_RULES.keepTarget) * 100 : 0);
