// 하루에 하나씩 바뀌는 도전 과제. 보상은 스티커이고, 점수와 등급은 바꾸지 않는다.
import data from "../data/learn.json" with { type: "json" };
import { gradeOf, microbe, MICROBES, RULES, type Game, type Medium } from "./game.ts";
import { clearedAll, fedList, firstTryAll, hurts, repeats } from "./learn.ts";

export interface Challenge {
  id: string;
  text: string;
  /** 이 배지에서 사는 친구로 해야 하는 과제 */
  medium?: Medium;
  /** 이 크기를 넘겨야 하는 과제 */
  size?: number;
  /** 한 판이 아니라 모은 것으로 확인하는 과제: gradeS는 도감 기록, custom은 내가 만든 미생물 */
  collect?: "gradeS" | "custom";
  /** 모아야 하는 개수 (collect가 custom일 때) */
  count?: number;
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
/** 지금까지 모은 것: 도감 기록과 내가 만든 미생물 수 */
export interface Collected {
  records: readonly { me: string; grade: string }[];
  custom: number;
}
const NOTHING: Collected = { records: [], custom: 0 };
/** 모으는 과제가 얼마나 진행됐는지 [지금, 목표]. 모으는 과제가 아니면 null */
export function collected(c: Challenge, have: Collected): [number, number] | null {
  if (c.collect === "gradeS")
    return [MICROBES.filter((m) => have.records.some((r) => r.me === m.id && r.grade === "S")).length, MICROBES.length];
  if (c.collect === "custom") return [Math.min(have.custom, c.count ?? 0), c.count ?? 0];
  return null;
}
const full = (c: Challenge, have: Collected) => {
  const at = collected(c, have);
  return at !== null && at[1] > 0 && at[0] >= at[1];
};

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
export const checkable = (id: string) => id in CHECKS || Boolean(CHALLENGES.find((c) => c.id === id)?.collect);
/** 도전 과제를 달성했는지. 한 판으로 확인하는 과제는 끝난 판(g)을, 모으는 과제는 모은 것(have)을 본다 */
export function achieved(id: string, g: Game | null, have: Collected = NOTHING): boolean {
  const c = CHALLENGES.find((x) => x.id === id);
  if (!c) return false;
  if (c.collect) return full(c, have);
  return g ? (CHECKS[id]?.(g, g.hp > 0 && g.day > RULES.days, c) ?? false) : false;
}

/** 한 판이 끝났을 때(g), 또는 도전 과제 화면을 열었을 때(g 없이): 오늘 과제를 처음 달성했으면 기록하고 그 과제를 돌려준다 */
export function settle(p: Progress, g: Game | null, now: Date, have: Collected = NOTHING): { progress: Progress; won: Challenge | null } {
  const today = todays(now), key = dayKey(now);
  if (p.done[key] || !achieved(today.id, g, have)) return { progress: p, won: null };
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
