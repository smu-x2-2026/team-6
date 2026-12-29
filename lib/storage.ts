// 기록은 이 컴퓨터의 브라우저(localStorage)에만 저장한다.
import { restoreProgress, settle, type Challenge, type Collected, type Progress } from "./challenge.ts";
import { restoreCustom } from "./custom.ts";
import { countEarned, restoreDecor, type Decor, type Earned } from "./decor.ts";
import { gradeOf, isMicrobe, MICROBES, RULES, type Game, type Invasion, type Microbe } from "./game.ts";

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
/** 도감 기록을 지워도 이미 열린 꾸미기는 그대로 둔다 */
export function clearRecords() {
  keepDexCount(loadRecords());
  return save("colonyDex", []);
}
export function addRecord(g: Game, now = new Date()) {
  const date = `${now.getMonth() + 1}/${now.getDate()} ${now.getHours()}:${String(now.getMinutes()).padStart(2, "0")}`;
  const record: GameRecord = {
    date, me: g.me, hard: g.hard, foods: g.log.foods, events: g.log.events, flip: g.flip, score: g.size, grade: gradeOf(g),
  };
  const all = [record, ...allRecords()];
  keepDexCount(all.filter((r) => isMicrobe(r.me)));
  save("colonyDex", all.slice(0, RULES.recordLimit));
}

export const loadMiniBest = () => load<Record<string, number>>("colonyMini", {});
export function saveMiniBest(id: string, score: number) {
  const best = loadMiniBest();
  if (best[id] === undefined || score > best[id]) save("colonyMini", { ...best, [id]: score });
}

export const loadCustom = (): Microbe[] => restoreCustom(load<unknown>("colonyMicrobes", []));
export const saveCustom = (list: Microbe[]) => save("colonyMicrobes", list);

export const loadChallenge = (): Progress => restoreProgress(load<unknown>("colonyChallenge", null));
/** 한 판이 끝났을 때 부른다. 오늘의 도전 과제를 처음 달성했으면 저장하고 그 과제를 돌려준다 */
export function finishChallenge(g: Game, now = new Date()): Challenge | null {
  const { progress, won } = settle(loadChallenge(), g, now, loadCollected());
  if (won) save("colonyChallenge", progress);
  return won;
}
/** 지금까지 모은 것: 도감 기록과 내가 만든 미생물 수 */
export const loadCollected = (): Collected => ({ records: loadRecords(), custom: loadCustom().length });
/** 도전 과제 화면을 열 때 부른다. 모으는 과제는 이미 다 모았으면 그 자리에서 달성으로 저장한다 */
export function openChallenge(now = new Date()): Progress {
  const { progress, won } = settle(loadChallenge(), null, now, loadCollected());
  if (won) save("colonyChallenge", progress);
  return progress;
}

/** 손에 올린 친구(나의 미생물 만나기). 저장된 적이 없으면 null */
export const loadHand = () => load<unknown>("colonyHand", null);
export const saveHand = (ids: string[]) => save("colonyHand", ids);

/** 배경음을 켤지. 끈 적이 없으면 켠다 */
export const loadMusicOn = () => load<string>("colonyMusic", "on") !== "off";
export const saveMusicOn = (on: boolean) => save("colonyMusic", on ? "on" : "off");

/** 나의 미생물 만나기의 꾸미기(손 스킨, 배경) */
export const loadDecor = (): Decor => restoreDecor(load<unknown>("colonyDecor", null));
export const saveDecor = (d: Decor) => save("colonyDecor", d);
const earnedFrom = (records: GameRecord[]): Earned => countEarned(records, MICROBES.map((m) => m.id), loadChallenge().done);
/** 도감에 가장 많이 등록했던 종 수. 기록은 최근 것만 남으므로, 열린 꾸미기가 다시 잠기지 않게 따로 적어 둔다 */
const loadDexCount = () => { const n = load<unknown>("colonyOpened", 0); return typeof n === "number" && n > 0 ? Math.min(n, MICROBES.length) : 0; };
function keepDexCount(records: GameRecord[]) {
  const n = earnedFrom(records).dex;
  if (n > loadDexCount()) save("colonyOpened", n);
}
/** 꾸미기를 여는 데 쓰는 수: 도감에 등록한 기본 미생물 종 수, 도전 과제를 끝낸 횟수 */
export function loadEarned(): Earned {
  const now = earnedFrom(loadRecords());
  return { ...now, dex: Math.max(now.dex, loadDexCount()) };
}
