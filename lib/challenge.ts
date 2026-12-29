// 하루에 하나씩 바뀌는 도전 과제. 보상은 스티커이고, 점수와 등급은 바꾸지 않는다.
import data from "../data/learn.json" with { type: "json" };
import { gradeOf, microbe, RULES, type Game, type Medium } from "./game.ts";
import { clearedAll, fedList, firstTryAll, hurts, repeats } from "./learn.ts";

export interface Challenge {
  id: string;
  text: string;
  /** 이 배지에서 사는 친구로 해야 하는 과제 */
  medium?: Medium;
  /** 이 크기를 넘겨야 하는 과제 */
  size?: number;
  sticker: { name: string; art: string };
}
/** 날짜("2026-12-28") → 그날 달성한 도전 과제 id */
export interface Progress {
  done: Record<string, string>;
}
export const CHALLENGES = data.challenges as Challenge[];

const pad = (n: number) => String(n).padStart(2, "0");
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayNumber = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
/** 오늘의 도전 과제. 같은 날에는 언제나 같고, 날마다 차례로 바뀐다 */
export const todays = (now: Date): Challenge => CHALLENGES[dayNumber(now) % CHALLENGES.length];

const fed = (g: Game) => fedList(g.log.foods).flatMap((f) => (f.name === null ? [] : [f.name]));
const CHECKS: Record<string, (g: Game, lived: boolean, c: Challenge) => boolean> = {
  noHurt: (g, lived) => lived && hurts(g.log.events).length === 0,
  variety: (g, lived) => lived && repeats(g.log.foods).length === 0 && fed(g).length === g.log.foods.length,
  allFoods: (g, lived) => lived && new Set(fed(g)).size >= microbe(g.me).foods.length,
  gradeA: (g) => ["S", "A"].includes(gradeOf(g)),
  gradeS: (g) => gradeOf(g) === "S",
  size: (g, lived, c) => lived && g.size >= (c.size ?? Infinity),
  hearts: (g, lived) => lived && g.hp === RULES.startHearts,
  oneShot: (g, lived) => lived && firstTryAll(g.log.events),
  clearAll: (g, lived) => lived && clearedAll(g.log.events),
  flip: (g, lived) => lived && g.flip === true,
  bacteria: (g, lived, c) => lived && microbe(g.me).medium === c.medium,
  fungi: (g, lived, c) => lived && microbe(g.me).medium === c.medium,
  hard: (g, lived) => lived && g.hard,
  hardA: (g) => g.hard && ["S", "A"].includes(gradeOf(g)),
};
/** 달성했는지 확인할 수 있는 과제인지 (data/learn.json에 과제를 넣고 확인 방법을 빠뜨리지 않게) */
export const checkable = (id: string) => id in CHECKS;
/** 끝난 판이 도전 과제를 달성했는지 */
export function achieved(id: string, g: Game): boolean {
  const c = CHALLENGES.find((x) => x.id === id);
  return c ? (CHECKS[id]?.(g, g.hp > 0 && g.day > RULES.days, c) ?? false) : false;
}

/** 한 판이 끝났을 때: 오늘 과제를 처음 달성했으면 기록하고 그 과제를 돌려준다 */
export function settle(p: Progress, g: Game, now: Date): { progress: Progress; won: Challenge | null } {
  const today = todays(now), key = dayKey(now);
  if (p.done[key] || !achieved(today.id, g)) return { progress: p, won: null };
  return { progress: { done: { ...p.done, [key]: today.id } }, won: today };
}
/** 스티커마다 모은 개수 */
export const stickerCounts = (p: Progress): Record<string, number> =>
  Object.values(p.done).reduce<Record<string, number>>((n, id) => ({ ...n, [id]: (n[id] ?? 0) + 1 }), {});
/** 오늘(아직이면 어제)까지 이어서 달성한 날 수 */
export function streak(p: Progress, now: Date): number {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!p.done[dayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  for (; p.done[dayKey(d)]; d.setDate(d.getDate() - 1)) n++;
  return n;
}
/** 저장된 값이 망가졌어도 쓸 수 있는 것만 살린다 */
export function restoreProgress(saved: unknown): Progress {
  const done = (saved as Progress | null)?.done;
  if (!done || typeof done !== "object") return { done: {} };
  const ok = Object.entries(done).filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && CHALLENGES.some((c) => c.id === v));
  return { done: Object.fromEntries(ok) };
}
