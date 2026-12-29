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

test("방향키로 지키기: 막대가 초록 칸에 걸쳐 있으면 안으로 센다", () => {
  const p: MG.KeepPlay = { y: "k", min: 20, max: 60, lo: 40, hi: 44, u: "℃", v: 28, drift: -4 };
  const edge = (p.max - p.min) * MG.MINI_RULES.keepEdge; // 화면의 막대 두께의 절반
  assert.ok(edge > 1 && edge < 2);
  assert.deepEqual([40, 44, 42, 40 - edge + 0.01, 44 + edge - 0.01].map((v) => MG.keepInside(p, v)), [true, true, true, true, true]);
  assert.deepEqual([40 - edge - 0.01, 44 + edge + 0.01, 28].map((v) => MG.keepInside(p, v)), [false, false, false]);
});

test("방향키로 지키기: 초록 칸까지 가는 시간은 세지 않고, 들어간 뒤부터 센다", () => {
  const play = (...parts: [inside: boolean, seconds: number][]) => {
    let s = MG.keepStart();
    for (const [inside, seconds] of parts) for (let i = 0; i < seconds * 20; i++) s = MG.keepTick(s, inside, 0.05);
    return MG.clampScore(MG.keepResult(s));
  };
  assert.equal(play([false, 8]), 0); // 한 번도 못 들어감
  assert.equal(play([false, 3], [true, 5]), 100); // 3초 걸려 들어가서 끝까지 지킴. 예전에는 5/8초라 83점이었다
  assert.equal(play([false, 3], [true, 4], [false, 1]), 100); // 들어간 뒤 5초 중 4초(80%). 기준 75%를 넘으면 만점
  assert.equal(play([false, 3], [true, 2.5], [false, 2.5]), 67); // 들어간 뒤 절반만 지킴
  assert.equal(play([true, 2], [false, 6]), 33); // 들어간 뒤에 벗어난 시간은 그대로 센다
  assert.equal(play([false, 7], [true, 1]), 67); // 끝나기 직전에 잠깐 들어간 것은 만점이 아니다(최소 2초로 잰다)
  assert.equal(MG.MINI_RULES.keepMinTime, 2);
});

