import assert from "node:assert/strict";
import test from "node:test";
import data from "../data/learn.json" with { type: "json" };
import sprites from "../data/sprites.json" with { type: "json" };
import * as C from "../lib/challenge.ts";
import * as G from "../lib/game.ts";
import * as L from "../lib/learn.ts";

const never = () => 0.99;
// E. coli로 5일을 보낸다. foods는 날마다 줄 밥, drugs는 침입 때마다 차례로 쓸 약의 종류
// RIGHT: 침입자만 없애는 약, HURT: 내 친구에게도 작용하는 약, MISS: 둘 다에게 작용하지 않는 약
type Pick = "RIGHT" | "HURT" | "MISS";
function drugFor(g: G.Game, pick: Pick): string {
  const mine = G.microbe(g.me).killedBy, theirs = G.microbe(g.bug!.id).killedBy;
  if (pick === "HURT") return mine[0];
  if (pick === "RIGHT") return theirs.find((d) => !mine.includes(d))!;
  return G.DRUGS.map((d) => d.name).find((d) => !mine.includes(d) && !theirs.includes(d))!;
}
function run(foods: (string | null)[], drugs: Pick[] = ["RIGHT"], hard = false): G.Game {
  let g: G.Game = { ...G.finishSmear(G.newGame(hard, () => 0, "ecoli")), flip: true };
  for (const name of foods) {
    if (name) g = G.feed(g, g.foods.findIndex(([n]) => n === name));
    g = G.nextDay(g, never);
    for (const pick of drugs) if (g.bug) g = G.giveDrug(g, drugFor(g, pick));
  }
  return g;
}
const good = ["Tryptone", "Glucose", "Tryptone", "Glucose", "Tryptone"];

test("쓰이는 곳: 기본 미생물 8종 모두 글과 출처가 있고, 만든 미생물에는 없다", () => {
  for (const m of G.MICROBES) {
    const use = (data.uses as Record<string, { text: string; source: string }>)[m.id];
    assert.ok(use?.text && /^https:\/\//.test(use.source), m.id);
    assert.equal(L.usageOf(m.id), use.text);
  }
  assert.equal(L.usageOf("my-1"), null);
});

test("알게 된 것: 집, 밥, 약을 한 줄씩 알려 준다", () => {
  const g = run(good);
  assert.deepEqual([g.hp, g.day, g.log.events.length], [3, 6, 2]);
  const [home, food, drug] = L.learned(g);
  assert.equal(home, "NA 배지와 37℃가 E. coli의 집이에요.");
  assert.equal(food, "Tryptone 밥이 가장 배불러요.");
  assert.match(drug, /침입에는 (Caspofungin|Amphotericin B|Cycloheximide|Rifampicin|Vancomycin) 약이 맞아요\.$/);
});

test("알게 된 것: 그 판에서 한 실수를 먼저 알려 준다", () => {
  const same = L.learned(run(["Glucose", "Glucose", "Tryptone", "Glucose", "Tryptone"]));
  assert.equal(same[1], "Glucose 밥을 이어서 줘서 30% 덜 자랐어요.");
  const twice = L.learned(run(["Glucose", "Glucose", "Tryptone", "Tryptone", "Tryptone"]));
  assert.equal(twice[1], "Glucose, Tryptone 밥을 이어서 줘서 30% 덜 자랐어요.");
  const skip = L.learned(run(["Tryptone", null, "Tryptone", "Glucose", "Tryptone"]));
  assert.equal(skip[1], "배부름이 40보다 낮으면 자라지 못해요.");
  // 내 친구 E. coli에게 듣는 Ampicillin: 세균 B. subtilis에게도 듣고, 진균 P. chrysogenum에게는 안 듣는다
  const at = (bug: string) => L.learned({ me: "ecoli", log: { foods: [], events: [{ day: 2, bug, uses: ["Ampicillin (내 친구가 다침)"] }] } })[2];
  assert.equal(at("B. subtilis"), "Ampicillin 약은 내 친구 E. coli, 침입자 B. subtilis 모두에게 작용해요.");
  assert.equal(at("P. chrysogenum"), "Ampicillin 약은 침입자 P. chrysogenum에게는 안 듣고 내 친구 E. coli에게만 작용해요.");
  assert.match(L.learned(run(good, ["HURT", "RIGHT"]))[2], /^Ampicillin 약은 .*내 친구 E\. coli/);
});

const played = (g: G.Game) => [{ date: "예시", me: g.me, foods: g.log.foods, events: g.log.events }];

test("틀린 문제: 같은 날 같은 침입에 쓴 약은 하나로 묶고, 맞는 약과 이유를 함께 준다", () => {
  const g = run(good, ["HURT", "HURT", "RIGHT"]);
  const drug = L.mistakes(played(g)).filter((m) => m.kind === "약");
  assert.deepEqual(drug.map((m) => m.days), [[2], [4]]);
  assert.match(drug[0].title, /^.+ 침입$/);
  assert.deepEqual(drug[0].picked, ["Ampicillin"]);
  assert.ok(drug[0].right.length > 0 && !drug[0].right.some((d) => G.microbe("ecoli").killedBy.includes(d)));
  assert.deepEqual(drug[0].why, ["Ampicillin: 세균의 세포벽 합성을 막아요."]);
  const two = L.mistakes([{ date: "예시", me: "ecoli", foods: [], events: [{ day: 2, bug: "B. subtilis", uses: ["Ampicillin (내 친구가 다침)", "Meropenem (내 친구가 다침)", "Rifampicin (제거 성공)"] }] }]);
  assert.equal(two.length, 1);
  assert.deepEqual([two[0].days, two[0].picked, two[0].right], [[2], ["Ampicillin", "Meropenem"], ["Rifampicin", "Vancomycin"]]);
  assert.deepEqual(two[0].why, ["Ampicillin, Meropenem: 세균의 세포벽 합성을 막아요."]);
});

test("틀린 문제: 한 판에서 이어 준 같은 밥은 하나로 묶는다", () => {
  const g = run(["Tryptone", "Tryptone", "Tryptone", "Glucose", "Glucose"]);
  const food = L.mistakes(played(g)).filter((m) => m.kind === "밥");
  assert.deepEqual(food.map((m) => [m.title, m.days, m.picked]), [["Tryptone 또 줌", [2, 3], ["Tryptone"]], ["Glucose 또 줌", [5], ["Glucose"]]]);
  assert.deepEqual(food[1].why, ["산 같은 부산물이 쌓여 30% 덜 자라요."]);
  assert.match(L.MISTAKE_RULE.밥, /30% 덜 자라요\. 3번 이어지면 최고 등급이 A예요\.$/);
  assert.match(L.MISTAKE_RULE.약, /하트 1개와 크기 30을 잃어요\.$/);
});

test("틀린 문제: 잘한 판에는 없고, 하루 거른 뒤 같은 밥은 틀린 것이 아니다", () => {
  assert.deepEqual(L.mistakes(played(run(good))), []);
  assert.deepEqual(L.repeats(["1일째 Glucose", "2일째 안 줌", "3일째 Glucose"]), []);
});

test("도전 과제: 같은 날에는 같고, 다음 날에는 바뀌며, 모든 과제가 돌아가며 나온다", () => {
  const day = (n: number) => new Date(2026, 11, 28 + n, 9);
  assert.equal(C.todays(day(0)).id, C.todays(new Date(2026, 11, 28, 23, 59)).id);
  assert.notEqual(C.todays(day(0)).id, C.todays(day(1)).id);
  assert.equal(new Set(C.CHALLENGES.map((_, i) => C.todays(day(i)).id)).size, C.CHALLENGES.length);
});

test("도전 과제: 달성 조건", () => {
  const clean = run(good), hurt = run(good, ["HURT", "RIGHT"]);
  assert.deepEqual([C.achieved("noHurt", clean), C.achieved("noHurt", hurt)], [true, false]);
  assert.deepEqual([C.achieved("hearts", clean), C.achieved("hearts", hurt)], [true, false]);
  assert.deepEqual([C.achieved("oneShot", clean), C.achieved("oneShot", run(good, ["MISS", "RIGHT"]))], [true, false]);
  assert.deepEqual([C.achieved("variety", clean), C.achieved("variety", run(["Glucose", "Glucose", "Tryptone", "Glucose", "Tryptone"]))], [true, false]);
  assert.deepEqual([C.achieved("hard", clean), C.achieved("hard", run(good, ["RIGHT"], true))], [false, true]);
  assert.equal(C.achieved("gradeA", { ...clean, size: 350 }), true);
  assert.equal(C.achieved("gradeA", { ...clean, size: 349 }), false);
  assert.equal(C.achieved("gradeS", { ...clean, size: 450 }), true);
  assert.equal(C.achieved("gradeS", { ...clean, size: 450, capped: true }), false);
  assert.equal(C.achieved("noHurt", { ...clean, hp: 0 }), false);
  assert.deepEqual([C.achieved("clearAll", clean), C.achieved("clearAll", run(good, ["MISS", "RIGHT"])), C.achieved("clearAll", { ...clean, log: { ...clean.log, events: [{ day: 2, bug: "예시", uses: [] }] } })], [true, true, false]);
  assert.deepEqual([C.achieved("flip", clean), C.achieved("flip", { ...clean, flip: false })], [true, false]);
  assert.deepEqual([C.achieved("bacteria", clean), C.achieved("fungi", clean), C.achieved("fungi", { ...clean, me: "yeast" })], [true, false, true]);
  assert.deepEqual([C.achieved("size", { ...clean, size: 400 }), C.achieved("size", { ...clean, size: 399 })], [true, false]);
  assert.deepEqual([C.achieved("allFoods", clean), C.achieved("allFoods", run(["Tryptone", "Glucose", "Lactose", "Acetate", "Tryptone"]))], [false, true]);
  assert.deepEqual([C.achieved("hardA", { ...clean, size: 350 }), C.achieved("hardA", { ...clean, size: 350, hard: true }), C.achieved("hardA", { ...clean, size: 349, hard: true })], [false, true, false]);
  assert.equal(C.achieved("없는과제", clean), false);
});

test("도전 과제: 모으는 과제는 한 판이 아니라 도감 기록과 만든 미생물 수로 확인한다", () => {
  const clean = run(good);
  const s = (ids: string[]) => ids.map((me) => ({ me, grade: "S" }));
  const all = G.MICROBES.map((m) => m.id);
  const allS = C.CHALLENGES.find((c) => c.id === "allS")!, maker = C.CHALLENGES.find((c) => c.id === "maker")!;
  assert.deepEqual(C.collected(allS, { records: s(all.slice(0, 3)), custom: 0 }), [3, 8]);
  assert.equal(C.achieved("allS", null, { records: s(all.slice(1)), custom: 0 }), false);
  assert.equal(C.achieved("allS", null, { records: [...s(all.slice(1)), { me: all[0], grade: "A" }], custom: 0 }), false);
  assert.equal(C.achieved("allS", clean, { records: s(all), custom: 0 }), true);
  assert.equal(C.achieved("allS", null, { records: s(all), custom: 0 }), true);
  assert.equal(C.achieved("allS", clean), false);
  assert.ok(maker.count && maker.text.includes(String(maker.count)));
  assert.deepEqual(C.collected(maker, { records: [], custom: 2 }), [2, maker.count]);
  assert.deepEqual(C.collected(maker, { records: [], custom: 99 }), [maker.count, maker.count]);
  assert.deepEqual([C.achieved("maker", null, { records: [], custom: maker.count - 1 }), C.achieved("maker", null, { records: [], custom: maker.count })], [false, true]);
  assert.equal(C.collected(C.CHALLENGES.find((c) => c.id === "gradeS")!, { records: s(all), custom: 9 }), null);
  assert.equal(C.achieved("gradeS", null, { records: s(all), custom: 9 }), false); // 한 판으로 확인하는 과제는 끝난 판이 있어야 한다
  // 과제 화면을 열 때: 오늘이 모으는 과제이고 다 모았으면 그 자리에서 달성, 하루에 한 번만
  const day = Array.from({ length: C.CHALLENGES.length }, (_, i) => new Date(2026, 11, 28 + i, 9)).find((d) => C.todays(d).id === "maker")!;
  const first = C.settle({ done: {} }, null, day, { records: [], custom: maker.count });
  assert.equal(first.won?.id, "maker");
  assert.equal(C.settle(first.progress, null, day, { records: [], custom: maker.count }).won, null);
  assert.equal(C.settle({ done: {} }, null, day, { records: [], custom: 0 }).won, null);
});

// 처음에는 10~15개로 정했고, 그 뒤 어려운 과제 2개(allS, maker)를 더 넣기로 해서 16개가 됐다
test("도전 과제: 10개에서 16개 사이이고, 모두 확인 방법과 스티커 그림이 있다", () => {
  assert.ok(C.CHALLENGES.length >= 10 && C.CHALLENGES.length <= 16);
  assert.equal(new Set(C.CHALLENGES.map((c) => c.id)).size, C.CHALLENGES.length);
  assert.equal(new Set(C.CHALLENGES.map((c) => c.sticker.name)).size, C.CHALLENGES.length);
  for (const c of C.CHALLENGES) {
    assert.ok(C.checkable(c.id), c.id);
    const [w, h] = (sprites as unknown as Record<string, [number, number]>)[c.sticker.art] ?? [99, 99];
    assert.ok(w <= 36 && h <= 44, `${c.id}: 스티커 칸(가로 36칸, 세로 44칸)보다 큰 그림`);
  }
});

test("도전 과제: 하루에 스티커 하나만 받고, 이어서 달성한 날을 센다", () => {
  const now = new Date(2026, 11, 28, 9), g = run(good);
  const want = C.todays(now);
  const pass = { ...g, size: 500, hard: true }; // 어떤 과제든 달성하는 판
  const have = { records: G.MICROBES.map((m) => ({ me: m.id, grade: "S" })), custom: 99 }; // 모으는 과제도 달성하도록 다 모은 상태
  const first = C.settle({ done: {} }, pass, now, have);
  assert.equal(first.won?.id, want.id);
  assert.equal(C.settle(first.progress, pass, now, have).won, null);
  assert.equal(C.settle({ done: {} }, { ...g, hp: 0 }, now).won, null);
  const p = { done: { "2026-12-26": "hard", "2026-12-27": "hard", "2026-12-28": "gradeS", "2026-12-20": "hard" } };
  assert.equal(C.streak(p, now), 3);
  assert.equal(C.streak(p, new Date(2026, 11, 29, 9)), 3);
  assert.equal(C.streak(p, new Date(2026, 11, 30, 9)), 0);
  assert.deepEqual(C.stickerCounts(p), { hard: 3, gradeS: 1 });
});

test("도전 과제: 망가진 저장값은 버린다", () => {
  assert.deepEqual(C.restoreProgress(null), { done: {} });
  assert.deepEqual(C.restoreProgress({ done: { "2026-12-28": "hard", 이상한날: "hard", "2026-12-27": "없는과제" } }), { done: { "2026-12-28": "hard" } });
});
