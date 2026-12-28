// 한 판에서 배운 것, 틀린 선택, 미생물이 쓰이는 곳. 기록을 읽어 계산만 한다. 점수와 등급은 바꾸지 않는다.
import data from "../data/learn.json" with { type: "json" };
import { customMicrobes, drugWhy, MEDIA, microbe, MICROBES, RULES, staleWhy, type Game, type Invasion } from "./game.ts";

const USES = data.uses as Record<string, { text: string; source: string } | undefined>;
/** 실제 미생물이 쓰이는 곳. 사용자가 만든 미생물에는 없다 */
export const usageOf = (id: string): string | null => USES[id]?.text ?? null;

// lib/game.ts가 기록에 남기는 글. 형식이 바뀌면 tests/learn.test.ts가 알려 준다
const HURT = " (내 친구가 다침)";
const CLEARED = " (제거 성공)";
const less = Math.round((1 - RULES.repeatGrowth) * 100);

/** "2일째 Glucose" 같은 밥 기록을 날짜와 이름으로 나눈다. 안 준 날은 이름이 null */
export function fedList(foods: readonly string[]): { day: number; name: string | null }[] {
  return foods.flatMap((line) => {
    const m = /^(\d+)일째 (.+)$/.exec(line);
    return m ? [{ day: Number(m[1]), name: m[2] === "안 줌" ? null : m[2] }] : [];
  });
}
/** 어제와 같은 밥을 준 날 */
export const repeats = (foods: readonly string[]) =>
  fedList(foods).filter((f, i, all) => f.name !== null && i > 0 && all[i - 1].name === f.name && all[i - 1].day === f.day - 1) as { day: number; name: string }[];
/** 내 친구까지 다치게 한 약 */
export const hurts = (events: readonly Invasion[]) =>
  events.flatMap((e) => e.uses.filter((u) => u.endsWith(HURT)).map((u) => ({ day: e.day, bug: e.bug, drug: u.slice(0, -HURT.length) })));
/** 모든 침입자를 약으로 없앴는지 */
export const clearedAll = (events: readonly Invasion[]) =>
  events.length > 0 && events.every((e) => e.uses.some((u) => u.endsWith(CLEARED)));
export const firstTryAll = (events: readonly Invasion[]) =>
  events.length > 0 && events.every((e) => e.uses.length === 1 && e.uses[0].endsWith(CLEARED));

const byName = (name: string) => [...MICROBES, ...customMicrobes()].find((m) => m.name === name);
/** 내 친구는 다치지 않고 침입자만 없애는 약 */
const rightDrugs = (me: string, bug: string) => {
  const mine = microbe(me).killedBy;
  return (byName(bug)?.killedBy ?? []).filter((d) => !mine.includes(d));
};

/** 한 판이 끝났을 때 보여 주는 "알게 된 것" 세 줄: 집, 밥, 약 */
export function learned(g: Pick<Game, "me" | "log">): [string, string, string] {
  const me = microbe(g.me);
  const fed = fedList(g.log.foods);
  const home = `${me.medium} 배지와 ${MEDIA[me.medium].incubator}℃가 ${me.name}의 집이에요.`;
  const again = [...new Set(repeats(g.log.foods).map((f) => f.name))];
  const food = again.length
    ? `${again.join(", ")} 밥을 이어서 줘서 ${less}% 덜 자랐어요.`
    : fed.some((f) => f.name === null)
      ? `배부름이 ${RULES.growFrom}보다 낮으면 자라지 못해요.`
      : `${me.foods[me.foods.length - 1]} 밥이 가장 배불러요.`;
  const hurt = hurts(g.log.events)[0];
  const last = g.log.events[g.log.events.length - 1];
  const right = last ? rightDrugs(g.me, last.bug) : [];
  // 내 친구를 다치게 한 약이 침입자에게도 듣는 약인지에 따라 말이 달라진다
  const drug = hurt
    ? byName(hurt.bug)?.killedBy.includes(hurt.drug)
      ? `${hurt.drug} 약은 내 친구 ${me.name}, 침입자 ${hurt.bug} 모두에게 작용해요.`
      : `${hurt.drug} 약은 침입자 ${hurt.bug}에게는 안 듣고 내 친구 ${me.name}에게만 작용해요.`
    : right.length
      ? `${last.bug} 침입에는 ${right[0]} 약이 맞아요.`
      : "내 친구에게도 작용하는 약은 피해야 해요.";
  return [home, food, drug];
}

export interface Mistake {
  date: string;
  who: string;
  kind: "밥" | "약";
  /** 같은 실수를 한 날. 같은 날 같은 침입에 쓴 약, 같은 판에서 이어 준 같은 밥은 하나로 묶는다 */
  days: number[];
  /** "P. chrysogenum 침입", "Glucose 또 줌" */
  title: string;
  /** 잘못 고른 것 */
  picked: string[];
  /** 약일 때: 침입자만 없애는 약 */
  right: string[];
  why: string[];
}
interface Played { date: string; me: string; foods: string[]; events: Invasion[] }
const unique = <T,>(list: T[]) => [...new Set(list)];
/** 화면 맨 위에 한 번만 보여 주는 규칙 */
export const MISTAKE_RULE = {
  약: `내 친구에게도 작용하는 약을 쓰면 하트 1개와 크기 ${RULES.wrongDrugSizeLoss}을 잃어요.`,
  밥: `어제와 같은 밥을 주면 ${less}% 덜 자라요. ${RULES.repeatCapFrom}번 이어지면 최고 등급이 A예요.`,
};
/** 기록에서 잘못 고른 밥과 약을 이유와 함께 모은다. 새 기록이 앞에 온다 */
export function mistakes(records: readonly Played[]): Mistake[] {
  return records.flatMap((r) => {
    const who = microbe(r.me).name;
    const wrong = hurts(r.events);
    const drugs = r.events.flatMap((e): Mistake[] => {
      const picked = unique(wrong.filter((h) => h.day === e.day && h.bug === e.bug).map((h) => h.drug));
      if (!picked.length) return [];
      return [{
        date: r.date, who, kind: "약", days: [e.day], title: `${e.bug} 침입`, picked,
        right: rightDrugs(r.me, e.bug),
        // 이유가 같은 약은 한 줄로 묶는다
        why: unique(picked.map(drugWhy)).map((why) => `${picked.filter((d) => drugWhy(d) === why).join(", ")}: ${why}`),
      }];
    });
    const again = repeats(r.foods);
    const foods = unique(again.map((f) => f.name)).map((name): Mistake => ({
      date: r.date, who, kind: "밥", days: again.filter((f) => f.name === name).map((f) => f.day),
      title: `${name} 또 줌`, picked: [name], right: [], why: [`${staleWhy(name)} ${less}% 덜 자라요.`],
    }));
    return [...drugs, ...foods];
  });
}
