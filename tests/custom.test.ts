import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import * as C from "../lib/custom.ts";
import * as G from "../lib/game.ts";
import { drawLook, FIRST_LOOK, LOOK_H, LOOK_W, PARTS, type Look, type Mood } from "../lib/look.ts";

const draft = (o: Partial<C.Draft> = {}): C.Draft => ({ ...C.emptyDraft(), name: "말랑이", medium: "NA", foods: ["물", "Glucose", "사탕", "케이크"], killedBy: ["Meropenem", "반짝약"], ...o });
afterEach(() => G.setCustomMicrobes([]));

test("잘못 적으면 어디가 문제인지 알려 준다", () => {
  const field = (o: Partial<C.Draft>, others: G.Microbe[] = []) => C.findProblem(draft(o), others)?.field;
  assert.equal(field({}), undefined);
  assert.equal(field({ name: "  " }), "name");
  assert.equal(field({ name: "e. COLI" }), "name");
  assert.equal(field({ name: "가".repeat(11) }), "name");
  assert.equal(field({}, [C.build(draft(), "my-1")]), "name");
  assert.equal(field({ id: "my-1" }, [C.build(draft(), "my-1")]), undefined, "자기 이름은 그대로 쓸 수 있다");
  assert.equal(field({ medium: null }), "medium");
  assert.equal(field({ foods: ["물", "", "사탕", "케이크"] }), "food1");
  assert.equal(field({ foods: ["물", "사탕", " 물 ", "케이크"] }), "food2");
  assert.equal(field({ killedBy: [] }), "drugs");
  assert.equal(field({ killedBy: G.DRUGS.map((d) => d.name) }), "drugs", "침입자에게 쓸 약이 없으면 안 된다");
  assert.equal(field({ killedBy: ["가", "나", "다", "라"] }), "drugs");
});

test("깨진 저장 값은 건너뛰고 정상인 것만 읽는다", () => {
  const good = C.build(draft(), "my-1");
  const saved = JSON.parse(JSON.stringify([good, null, 3, { ...good }, { ...good, id: "my-2", name: "둘", look: { body: 99 } }, { ...good, id: "ecoli", name: "셋" }, { ...good, id: "my-4", name: "넷", foods: "밥" }]));
  assert.deepEqual(C.restoreCustom(saved), [good]);
  assert.deepEqual([C.restoreCustom("x"), C.restoreCustom(null)], [[], []]);
});

test("한 기기에 15개, 밥 이름은 20자까지", () => {
  const many = Array.from({ length: 16 }, (_, i) => C.build(draft({ name: `예시${i}` }), `my-${i}`));
  assert.equal(C.restoreCustom(many).length, 15);
  const food = (n: number) => C.findProblem(draft({ foods: ["물", "가".repeat(n), "사탕", "케이크"] }), []);
  assert.equal(food(20), null);
  assert.equal(food(21)?.field, "food1");
});

test("내 미생물이 분양되고 침입자로도 나오며, 적은 밥과 약이 쓰인다", () => {
  const mine = C.build(draft(), "my-1");
  G.setCustomMicrobes([mine]);
  const g = G.newGame(false, () => 0.999);
  assert.equal(g.me, "my-1");
  assert.deepEqual([...g.foods].sort((a, b) => a[1] - b[1]), [["물", 20], ["Glucose", 30], ["사탕", 40], ["케이크", 50]]);
  assert.ok(G.drugsIn(g).includes("반짝약"));
  assert.ok(G.invadersOf("ecoli").includes("my-1"));
  assert.ok(!G.drugsIn({ ...G.newGame(false, () => 0, "ecoli"), invaders: {} }).includes("반짝약"));

  const sick: G.Game = { ...G.finishSmear(G.newGame(false, () => 0, "ecoli")), size: 100, bug: { id: "my-1", name: mine.name }, log: { foods: [], events: [{ day: 2, bug: mine.name, uses: [] }] } };
  assert.equal(G.giveDrug(sick, "반짝약").bug, null);
  assert.equal(G.giveDrug(sick, "Meropenem").hp, 2, "E. coli도 다치는 약");
});

test("약 조합이 달라도 내 미생물로 S등급과 실패가 모두 나온다", () => {
  const names = [...G.DRUGS.map((d) => d.name), "반짝약"];
  let played = 0;
  for (let bits = 1; bits < 2 ** names.length; bits++) {
    const d = draft({ killedBy: names.filter((_, i) => bits & (1 << i)) });
    if (C.findProblem(d, [])) continue;
    G.setCustomMicrobes([C.build(d, "my-1")]);
    let good = G.finishSmear(G.newGame(false, Math.random, "my-1")), bad = good, invasions = 0;
    while (!G.isOver(good)) {
      if (good.bug) {
        invasions++;
        const cure = G.drugsIn(good).find((x) => G.microbe(good.bug!.id).killedBy.includes(x) && !G.microbe("my-1").killedBy.includes(x));
        assert.ok(cure, "침입자를 없앨 약이 항상 있다");
        good = G.giveDrug(good, cure);
      }
      const best = good.foods.map((f, j) => [f[1], j]).sort((a, b) => b[0] - a[0])[(good.day - 1) % 2][1];
      good = G.nextDay(G.feed(good, best), Math.random, true);
    }
    while (!G.isOver(bad)) bad = G.nextDay(bad, Math.random, true);
    assert.deepEqual([G.gradeOf(good), G.gradeOf(bad), invasions], ["S", "실패", 2]);
    played++;
  }
  assert.ok(played > 100, String(played));
});

test("부품을 어떻게 골라도 그림이 칸 밖으로 나가지 않는다", () => {
  const moods: Mood[] = ["happy", "sad", "ouch", "cool", "cry", "bad"];
  const check = (look: Look, mood: Mood) => {
    let n = 0;
    drawLook(look, mood, (x, y, c) => { n++; assert.ok(x >= 0 && y >= 0 && x < LOOK_W && y < LOOK_H && /^#/.test(c), `${JSON.stringify(look)} ${mood} ${x},${y}`); });
    assert.ok(n > 300);
  };
  for (let body = 0; body < 6; body++)
    for (const { key, options } of PARTS.slice(1))
      for (const other of [0, 2])
        options.forEach((_, i) => moods.forEach((m) => check({ ...FIRST_LOOK, hair: other, head: other + 1, body, [key]: i }, m)));
});
