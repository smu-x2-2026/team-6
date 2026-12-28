import assert from "node:assert/strict";
import test from "node:test";
import * as G from "../lib/game.ts";
import * as MG from "../lib/minigame.ts";

const base = (over: Partial<G.Game> = {}): G.Game => ({ ...G.finishSmear(G.newGame(true, () => 0)), flip: true, ...over });
const never = () => 0.99;

test("배부름 40이면 자라고 39면 하트를 잃는다", () => {
  const ok = G.nextDay(base({ full: 40 }), never);
  assert.deepEqual([ok.size, ok.hp, ok.full], [50, 3, 0]);
  const low = G.nextDay(base({ full: 39 }), never);
  assert.deepEqual([low.size, low.hp], [10, 2]);
});

test("등급 경계: 450 S, 350 A, 그 아래 D, 하트 0이면 실패", () => {
  const at = (size: number, o: Partial<G.Game> = {}) => G.gradeOf(base({ size, day: 6, ...o }));
  assert.deepEqual([at(450), at(449), at(350), at(349)], ["S", "A", "A", "D"]);
  assert.equal(at(500, { capped: true }), "A");
  assert.equal(at(500, { hp: 0 }), "실패");
});

test("2일째와 4일째에 서로 다른 균이 침입한다", () => {
  let g = base({ full: 100 });
  g = G.nextDay(g, never);
  const first = g.bug?.id;
  assert.ok(first && g.day === 2);
  g = G.nextDay({ ...g, bug: null, full: 100 }, never);
  assert.equal(g.bug, null);
  g = G.nextDay({ ...g, full: 100 }, never);
  assert.ok(g.day === 4 && g.bug && g.bug.id !== first);
});

test("내 친구에게도 듣는 약은 하트 1개와 크기 30을 깎고, 침입자는 남는다", () => {
  const g = base({ size: 100, bug: { id: "pen", name: "P. chrysogenum" }, log: { foods: [], events: [{ day: 2, bug: "P. chrysogenum", uses: [] }] } });
  const hurt = G.giveDrug(g, "Ampicillin");
  assert.deepEqual([hurt.hp, hurt.size, hurt.bug?.id], [2, 70, "pen"]);
  assert.equal(G.giveDrug(g, "Caspofungin").bug, null);
});

test("8종 모두 성공할 수도 실패할 수도 있다", () => {
  G.MICROBES.forEach((m, i) => {
    let first = true;
    const pick = () => (first ? ((first = false), (i + 0.5) / G.MICROBES.length) : 0.4);
    const start = G.finishSmear(G.newGame(false, pick));
    assert.equal(start.me, m.id);
    let good = start, bad = start;
    while (!G.isOver(good)) {
      if (good.bug) good = G.giveDrug(good, G.microbe(good.bug.id).killedBy.find((d) => !m.killedBy.includes(d))!);
      const best = good.foods.map((f, j) => [f[1], j]).sort((a, b) => b[0] - a[0])[(good.day - 1) % 2][1];
      good = G.nextDay(G.feed(good, best), never, true);
    }
    while (!G.isOver(bad)) bad = G.nextDay(bad, never, true);
    assert.equal(G.gradeOf(good), "S", m.name);
    assert.equal(G.gradeOf(bad), "실패", m.name);
  });
});

test("미니게임 점수와 등급", () => {
  assert.deepEqual([85, 84, 60, 59].map(MG.miniGrade), ["S", "A", "A", "D"]);
  assert.deepEqual([MG.dropScore(true, 1), MG.dropScore(false, 0), MG.rubScore(6, 6, 2), MG.keepScore(6, 8)], [75, 0, 90, 100]);
  const pts = MG.tracePoints(MG.tracePath({ y: "t", label: "" }));
  let s: MG.TraceState = { at: 0, off: false, miss: 0 };
  for (const [x, y] of pts) s = MG.traceMove(s, pts, x, y);
  assert.equal(MG.traceScore(s, pts.length), 100);
  assert.equal(MG.traceMove({ at: 0, off: false, miss: 0 }, pts, 200, 20).miss, 1);
});
