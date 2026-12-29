// 나의 미생물 만나기: 손에 올릴 친구를 정하는 규칙. 기준값과 글은 data/meet.json에 있다.
import data from "../data/meet.json" with { type: "json" };
import type { Sound } from "./sound.ts";

export const MEET = data;
export const MAX_ON_HAND = data.max;

/** 만날 수 있는 친구: 끝까지 키워 도감에 등록한 기본 미생물(도감 순서)과 내가 만든 미생물 */
export function friends(basic: readonly string[], records: readonly { me: string; grade: string }[], custom: readonly string[], all = false): string[] {
  const won = (id: string) => records.some((r) => r.me === id && r.grade !== "실패");
  return [...basic.filter((id) => all || won(id)), ...custom];
}
/** 처음에는 앞에서부터 여섯 마리를 올려 둔다 */
export const firstPicks = (available: readonly string[]) => available.slice(0, MAX_ON_HAND);
/** 저장된 값을 다시 읽는다. 지금은 만날 수 없는 친구와 겹친 것은 빼고, 저장된 적이 없으면 처음 값을 쓴다 */
export function restorePicks(saved: unknown, available: readonly string[]): string[] {
  if (!Array.isArray(saved)) return firstPicks(available);
  const ok = saved.filter((id, i): id is string => typeof id === "string" && available.includes(id) && saved.indexOf(id) === i);
  return ok.slice(0, MAX_ON_HAND);
}
/** 친구를 올리거나 내린다. 여섯 마리가 다 찼으면 올리지 않고 full로 알려 준다 */
export function toggle(picks: readonly string[], id: string): { picks: string[]; full: boolean } {
  if (picks.includes(id)) return { picks: picks.filter((x) => x !== id), full: false };
  if (picks.length >= MAX_ON_HAND) return { picks: [...picks], full: true };
  return { picks: [...picks, id], full: false };
}
/** 누르면 나오는 한 줄 설명 */
export const lineOf = (id: string): string => (data.lines as Record<string, string>)[id] ?? data.customLine;
/** 누르면 나는 소리. 미생물마다 다르고, 내가 만든 미생물은 폴짝 소리가 난다 */
export const soundOf = (id: string): Sound => ((data.sounds as Record<string, string>)[id] ?? data.customSound) as Sound;
/** 미생물을 집어 올릴 때 나는 소리. 어느 미생물이든 같다. 내려놓을 때는 소리가 없다 */
export const GRAB_SOUND = data.grabSound as Sound;
