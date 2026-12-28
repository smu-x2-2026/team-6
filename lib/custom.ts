// 사용자가 만든 미생물의 입력을 확인하고 게임에서 쓰는 모양으로 바꾼다.
import data from "../data/game.json" with { type: "json" };
import { DRUGS, invadersFor, MICROBES, type Medium, type Microbe } from "./game.ts";
import { FIRST_LOOK, isLook, washOf, type Look } from "./look.ts";

export const LIMITS = data.custom;
export const KNOWN_FOODS = Object.keys(data.foodWhy);

export interface Draft {
  id?: string; // 고치는 중이면 원래 번호
  look: Look;
  name: string;
  medium: Medium | null;
  foods: string[]; // 배부름이 작은 순서로 4개
  killedBy: string[];
}
export type Field = "name" | "medium" | "drugs" | `food${number}`;
export type Problem = { field: Field; text: string };

export const emptyDraft = (): Draft => ({ look: FIRST_LOOK, name: "", medium: null, foods: ["", "", "", ""], killedBy: [] });
export const toDraft = (m: Microbe): Draft => ({ id: m.id, look: m.look ?? FIRST_LOOK, name: m.name, medium: m.medium, foods: [...m.foods], killedBy: [...m.killedBy] });

export const tidy = (s: string) => s.trim().replace(/\s+/g, " ");
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const length = (s: string) => [...s].length;
/** 기본 약과 이름이 같으면 기본 약의 표기로 맞춘다 */
export const drugName = (s: string) => DRUGS.find((d) => same(d.name, tidy(s)))?.name ?? tidy(s);
export const ownDrugs = (list: string[]) => list.filter((d) => !DRUGS.some((b) => b.name === d));

export function findProblem(d: Draft, others: readonly Microbe[]): Problem | null {
  const name = tidy(d.name), foods = d.foods.map(tidy);
  if (!name) return { field: "name", text: "이름을 적어 주세요." };
  if (length(name) > LIMITS.nameLength) return { field: "name", text: `이름은 ${LIMITS.nameLength}자까지 적을 수 있어요.` };
  if ([...MICROBES, ...others].some((m) => m.id !== d.id && same(m.name, name))) return { field: "name", text: "이미 있는 이름이에요. 다른 이름을 적어 주세요." };
  if (!d.medium) return { field: "medium", text: "살 집(배지)을 골라 주세요." };
  if (foods.length !== 4) return { field: "food0", text: "밥 4개를 모두 적어 주세요." };
  for (const [i, food] of foods.entries()) {
    const field: Field = `food${i}`;
    if (!food) return { field, text: "밥 4개를 모두 적어 주세요." };
    if (length(food) > LIMITS.foodLength) return { field, text: `밥 이름은 ${LIMITS.foodLength}자까지 적을 수 있어요.` };
    if (foods.findIndex((f) => same(f, food)) !== i) return { field, text: "같은 밥이 두 번 있어요. 서로 다른 밥을 적어 주세요." };
  }
  if (!d.killedBy.length) return { field: "drugs", text: "작용하는 약을 1개 이상 골라 주세요. 그래야 침입했을 때 없앨 수 있어요." };
  if (ownDrugs(d.killedBy).length > LIMITS.maxOwnDrugs) return { field: "drugs", text: `직접 적는 약은 ${LIMITS.maxOwnDrugs}개까지예요.` };
  if (d.killedBy.some((x) => !tidy(x) || length(x) > LIMITS.drugLength)) return { field: "drugs", text: `약 이름은 ${LIMITS.drugLength}자까지 적을 수 있어요.` };
  // 내 친구를 다치게 하지 않고 침입자를 없앨 약이 남아 있어야 한 판을 할 수 있다
  if (invadersFor(build(d, ""), MICROBES).length < LIMITS.minInvaders)
    return { field: "drugs", text: "약을 너무 많이 골랐어요. 침입자에게 쓸 약이 남도록 몇 개를 빼 주세요." };
  return null;
}

export const build = (d: Draft, id: string): Microbe => ({
  id: d.id ?? id, name: tidy(d.name), short: "", medium: d.medium ?? "NA", foods: d.foods.map(tidy),
  killedBy: [...new Set(d.killedBy.map(drugName))], wiki: "", wash: washOf(d.look), look: d.look,
});

const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === "string");
/** 저장된 값을 다시 읽는다. 깨진 것은 게임이 멈추지 않도록 건너뛴다 */
export function restoreCustom(saved: unknown): Microbe[] {
  const list: Microbe[] = [];
  for (const m of Array.isArray(saved) ? saved : []) {
    if (list.length >= LIMITS.maxMicrobes) break;
    if (typeof m !== "object" || m === null || typeof m.id !== "string" || !m.id.startsWith("my-") || typeof m.name !== "string") continue;
    if (!["NA", "YPDA"].includes(m.medium) || !strings(m.foods) || !strings(m.killedBy) || !isLook(m.look) || list.some((x) => x.id === m.id)) continue;
    const draft = toDraft(m as Microbe);
    if (!findProblem(draft, list)) list.push(build(draft, m.id));
  }
  return list;
}
