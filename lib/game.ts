// 게임 규칙 계산. 화면과 저장은 다루지 않는다. 숫자는 모두 data/game.json에 있다.
import data from "../data/game.json" with { type: "json" };

export type Medium = "NA" | "YPDA";
export interface Microbe {
  id: string;
  name: string;
  short: string;
  medium: Medium;
  foods: string[]; // 뒤에 있을수록 배부름이 큼
  killedBy: string[];
  wiki: string;
  wash: string;
}
export type Grade = "S" | "A" | "D" | "실패";
export interface Segment {
  text: string;
  small?: boolean;
  warn?: boolean;
}
export type Line = Segment[];
export interface Invasion {
  day: number;
  bug: string;
  uses: string[];
}
export interface Game {
  hard: boolean;
  me: string;
  day: number; // 0은 배지를 고르는 중
  size: number;
  full: number;
  hp: number;
  fed: boolean;
  today: string | null; // 오늘 준 밥
  last: string | null; // 어제 준 밥
  streak: number; // 같은 밥을 이어서 준 날 수
  capped: boolean; // 최고 등급이 A로 제한됨
  flip?: boolean;
  bug: { id: string; name: string } | null;
  sick: number;
  foods: [name: string, value: number][];
  invaders: Record<number, string | undefined>;
  log: { foods: string[]; events: Invasion[] };
  tab: "food" | "drug";
  eat: boolean;
  ouch: boolean;
  msg: Line[];
}
export type Random = () => number;

export const RULES = data.rules;
export const MEDIA = data.media;
export const DRUGS = data.drugs;
export const MICROBES = data.microbes as Microbe[];
const byId = new Map(MICROBES.map((m) => [m.id, m]));
export const isMicrobe = (id: string) => byId.has(id);
export function microbe(id: string): Microbe {
  const m = byId.get(id);
  if (!m) throw new Error(`없는 미생물: ${id}`);
  return m;
}

export function shuffle<T>(list: readonly T[], random: Random): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 내 친구를 다치게 하지 않고 없앨 약이 있는 침입자만 나온다 */
export const invadersOf = (id: string): string[] =>
  MICROBES.filter((b) => b.id !== id && b.killedBy.some((d) => !microbe(id).killedBy.includes(d))).map((b) => b.id);

export const isOver = (g: Game) => g.hp <= 0 || g.day > RULES.days;
export const gradeOf = (g: Game): Grade =>
  g.hp <= 0 ? "실패" : g.size >= RULES.gradeS ? (g.capped ? "A" : "S") : g.size >= RULES.gradeA ? "A" : "D";

// 일반 모드는 한 줄 설명을 붙이고, 하드 모드는 붙이지 않는다
const tip = (text: string): Line => [{ text: `💡 ${text}`, small: true }];
const say = (hard: boolean, base: string, why: string): Line[] => (hard ? [[{ text: base }]] : [[{ text: base }], tip(why)]);
const foodWhy = (name: string) => (data.foodWhy as Record<string, string>)[name] ?? "";
const drugWhy = (name: string) => DRUGS.find((d) => d.name === name)?.why ?? "";
const staleWhy = (name: string | null) => (data.staleWhy as Record<string, string>)[name ?? ""] ?? data.staleWhy._default;

const calm = (g: Game): Game => ({ ...g, eat: false, ouch: false });

export function newGame(hard: boolean, random: Random): Game {
  const me = MICROBES[Math.floor(random() * MICROBES.length)];
  const inv = shuffle(invadersOf(me.id), random);
  const foods = shuffle(me.foods.map((n, i): [string, number] => [n, RULES.foodValues[i]]), random);
  return {
    hard, me: me.id, day: 0, size: RULES.startSize, full: RULES.startFull, hp: RULES.startHearts,
    fed: false, today: null, last: null, streak: 0, capped: false, bug: null, sick: 0, foods,
    invaders: Object.fromEntries(RULES.invasionDays.map((d, i) => [d, inv[i]])),
    log: { foods: [], events: [] }, tab: "food", eat: false, ouch: false,
    msg: [[{ text: `${me.name} 친구를 분양받았어요! 살 집(배지)을 골라 주세요.` }]],
  };
}

export const setTab = (g: Game, tab: Game["tab"]): Game => ({ ...calm(g), tab });
/** 한 번 보여 주는 표정과 움직임을 끝낸다 */
export const settle = calm;

export const wrongMedium = (g: Game): Game => ({
  ...calm(g),
  msg: say(g.hard, "다른 배지를 골라 주세요.", "NA는 세균, YPDA는 진균이 사는 집이에요."),
});

export function finishSmear(g: Game): Game {
  const me = microbe(g.me);
  return { ...calm(g), day: 1, msg: say(g.hard, "편안한 집이에요!", `${me.name}은(는) ${me.medium} 배지에서 잘 자라요.`) };
}

export function feed(g: Game, index: number): Game {
  if (g.fed || g.day < 1 || isOver(g)) return g;
  const [name, value] = g.foods[index];
  return {
    ...calm(g),
    full: Math.min(RULES.maxFull, g.full + value),
    fed: true, eat: true, today: name,
    log: { ...g.log, foods: [...g.log.foods, `${g.day}일째 ${name}`] },
    msg: say(g.hard, `냠냠! ${name} 먹었어요.`, name === g.last ? `어제와 같은 밥이라 ${staleWhy(name)} 덜 자라요.` : foodWhy(name)),
  };
}

export function giveDrug(g: Game, drug: string): Game {
  if (!g.bug || isOver(g)) return g;
  const me = microbe(g.me);
  const logUse = (result: string) => ({
    ...g.log,
    events: g.log.events.map((e, i, all) => (i === all.length - 1 ? { ...e, uses: [...e.uses, `${drug} (${result})`] } : e)),
  });
  if (me.killedBy.includes(drug))
    return {
      ...calm(g), hp: g.hp - 1, size: Math.max(RULES.minSize, g.size - RULES.wrongDrugSizeLoss), ouch: true,
      log: logUse("내 친구가 다침"), msg: say(g.hard, `앗, 내 ${me.name}까지 다쳤어요!`, drugWhy(drug)),
    };
  if (microbe(g.bug.id).killedBy.includes(drug))
    return {
      ...calm(g), bug: null, sick: 0, tab: "food",
      log: logUse("제거 성공"), msg: say(g.hard, `${g.bug.name} 제거 성공!`, drugWhy(drug)),
    };
  return { ...calm(g), log: logUse("효과 없음"), msg: say(g.hard, `${drug}: 효과가 없어요.`, drugWhy(drug)) };
}

/** 하루 보내기. 첫날에는 배지를 뒤집었는지(flip)를 함께 받는다 */
export function nextDay(before: Game, random: Random, flip = before.flip): Game {
  if (isOver(before) || before.day < 1) return before;
  const g: Game = { ...calm(before), flip, log: { foods: [...before.log.foods], events: [...before.log.events] } };
  const why: Line[] = [];
  const note: Line[] = [];
  if (!g.fed) {
    g.log.foods.push(`${g.day}일째 안 줌`);
    g.streak = 0;
    g.last = null;
  } else {
    g.streak = g.today === g.last ? g.streak + 1 : 1;
    g.last = g.today;
  }
  const same = g.streak >= RULES.repeatFrom;
  if (g.streak >= RULES.repeatCapFrom) g.capped = true;

  if (g.bug) {
    g.hp--;
    why.push(...say(g.hard, "친구가 아파요.", "오염을 그대로 두면 하트를 잃어요."));
  }
  if (g.full < RULES.growFrom) {
    g.hp--;
    why.push(...say(g.hard, "자라지 못했어요.", `배부름이 ${RULES.growFrom}보다 낮으면 자라지 못해요.`));
  } else if (g.day === 1 && g.flip === false) {
    g.size += Math.floor(g.full * RULES.noFlipGrowth * (same ? RULES.repeatGrowth : 1));
    note.push(...say(g.hard, "절반만 자랐어요.", "뚜껑의 물방울이 배지에 떨어져 번졌어요."));
  } else {
    g.size += same ? Math.floor(g.full * RULES.repeatGrowth) : g.full;
    if (g.day === 1 && g.flip && !g.hard) note.push(tip("뒤집어서 물방울이 떨어지지 않았어요."));
  }
  if (same && !g.hard)
    note.push(
      tip(
        g.capped
          ? `같은 밥만 3번: ${staleWhy(g.last)} 성장이 느려지고, 최고 등급은 A예요.`
          : `같은 밥이 이어지면 ${staleWhy(g.last)} 30% 덜 자라요.`,
      ),
    );

  g.full = Math.max(0, g.full - RULES.dailyHunger);
  g.fed = false;
  g.day++;
  let id = g.invaders[g.day];
  if (!id && g.day <= RULES.days && same && (g.streak >= RULES.repeatCapFrom || random() < RULES.repeatInvasionChance))
    id = shuffle(invadersOf(g.me), random)[0];
  if (g.hp > 0 && id && !g.bug) {
    const name = microbe(id).name;
    g.bug = { id, name };
    g.log.events.push({ day: g.day, bug: name, uses: [] });
    why.push([{ text: "", warn: true }, { text: ` 침입자 발견: ${name}!` }]);
  }
  if (g.bug && g.hp > 0 && g.day <= RULES.days) g.tab = "drug";
  g.hp = Math.max(0, g.hp);

  const grown: Segment = { text: "무럭무럭 자랐어요!" };
  g.msg = [...note, ...why];
  if (!g.msg.length) g.msg = [[grown]];
  else if (!g.hard && note.length && g.flip && !why.length)
    g.msg = g.msg.map((l, i, all) => (i === all.length - 1 ? [...l, { text: ` ${grown.text}` }] : l));
  return g;
}

/** 1초마다 부른다. 오염된 동안 10초마다 크기가 줄어든다 */
export function sickTick(g: Game): Game {
  if (!g.bug || isOver(g)) return g.sick ? { ...g, sick: 0 } : g;
  const sick = g.sick + 1;
  if (sick % RULES.sickSeconds || g.size <= RULES.minSize) return { ...g, sick };
  return {
    ...calm(g), sick, ouch: true,
    size: Math.max(RULES.minSize, g.size - RULES.sickSizeLoss),
    msg: [[{ text: `아야! ${g.bug.name} 때문에 콜로니가 작아졌어요. (-${RULES.sickSizeLoss})` }]],
  };
}
