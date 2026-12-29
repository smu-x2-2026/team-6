// 미니게임 계산. 숫자와 문제는 data/minigames.json에 있다.
import data from "../data/minigames.json" with { type: "json" };
import type { Sound } from "./sound.ts";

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

/** 방향키로 지키기의 기록. inside = 초록 칸에 있던 시간, since = 처음 초록 칸에 들어간 뒤로 흐른 시간 */
export interface KeepState { inside: number; since: number; entered: boolean }
export const keepStart = (): KeepState => ({ inside: 0, since: 0, entered: false });
/** 막대가 초록 칸에 걸쳐 있으면 안에 있는 것으로 본다. keepEdge는 화면에 보이는 막대 두께의 절반이다 */
export function keepInside(p: KeepPlay, v: number): boolean {
  const edge = (p.max - p.min) * MINI_RULES.keepEdge;
  return v >= p.lo - edge && v <= p.hi + edge;
}
/** dt초가 지났을 때의 기록. 막대를 초록 칸까지 옮기는 동안은 세지 않고, 처음 들어간 뒤부터 센다 */
export function keepTick(s: KeepState, inside: boolean, dt: number): KeepState {
  const entered = s.entered || inside;
  return { entered, inside: s.inside + (inside ? dt : 0), since: s.since + (entered ? dt : 0) };
}
/** 점수: 들어간 뒤로 초록 칸에 있던 비율. 끝나기 직전에 잠깐 들어간 것으로 만점이 되지 않게 keepMinTime초보다 짧게는 재지 않는다 */
export const keepResult = (s: KeepState) => keepScore(s.inside, s.entered ? Math.max(s.since, MINI_RULES.keepMinTime) : 0);

/* ---- 미니게임에서 어느 때 어느 소리가 나는지. 소리를 만드는 일은 components/sound.ts가 한다 ---- */
/** 선 따라 긋기: 자르는 단계는 '싹둑', 나머지는 연필 긋는 '사각' */
export const traceSound = (p: TracePlay): Sound => (p.dna ? "snip" : "draw");
/** 선을 따라 before번째 점에서 after번째 점까지 나아갔을 때 소리를 낼 차례인지. 몇 점마다 나는지는 rules에 있다 */
export function traceSoundDue(p: TracePlay, before: number, after: number): boolean {
  const every = p.dna ? MINI_RULES.traceSnipEvery : MINI_RULES.traceDrawEvery;
  return Math.floor(after / every) > Math.floor(before / every);
}
/** 끌어다 놓기: 조각을 집을 때 */
export const PIECE_SOUND: Sound = "pick";
/** 끌어다 놓기: 조각을 내려놓을 때. 칸 밖이면 '톡', 칸 안이면 맞았는지에 따라 다르다 */
export const dropSound = (onSlot: boolean, right: boolean): Sound => (!onSlot ? "put" : right ? "right" : "wrong");
/** 화살표 순서대로 문지르기: 맞으면 '휙', 순서가 다르면 틀린 소리 */
export const rubSound = (right: boolean): Sound => (right ? "whoosh" : "wrong");
/** 방향키로 지키기: 올릴 때와 내릴 때 */
export const keepSound = (d: number): Sound => (d > 0 ? "up" : "down");
/** 선에서 벗어났을 때 */
export const MISS_SOUND: Sound = "wrong";
