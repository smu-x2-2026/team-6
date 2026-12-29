// 기록은 이 컴퓨터의 브라우저(localStorage)에만 저장한다.
import { restoreCustom } from "./custom.ts";
import { gradeOf, isMicrobe, RULES, type Game, type Invasion, type Microbe } from "./game.ts";

export interface GameRecord {
  date: string;
  me: string;
  hard?: boolean;
  foods: string[];
  events: Invasion[];
  flip?: boolean;
  score: number;
  grade: string;
}

function load<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T) || fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false; // 저장 공간을 쓸 수 없어도 게임은 계속한다
  }
}

const allRecords = () => load<GameRecord[]>("colonyDex", []);
export const loadRecords = () => allRecords().filter((r) => isMicrobe(r.me));
export const clearRecords = () => save("colonyDex", []);
export function addRecord(g: Game, now = new Date()) {
  const date = `${now.getMonth() + 1}/${now.getDate()} ${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`;
  const record: GameRecord = {
    date, me: g.me, hard: g.hard, foods: g.log.foods, events: g.log.events, flip: g.flip, score: g.size, grade: gradeOf(g),
  };
  save("colonyDex", [record, ...allRecords()].slice(0, RULES.recordLimit));
}

export const loadMiniBest = () => load<Record<string, number>>("colonyMini", {});
export function saveMiniBest(id: string, score: number) {
  const best = loadMiniBest();
  if (best[id] === undefined || score > best[id]) save("colonyMini", { ...best, [id]: score });
}

export const loadCustom = (): Microbe[] => restoreCustom(load<unknown>("colonyMicrobes", []));
export const saveCustom = (list: Microbe[]) => save("colonyMicrobes", list);
