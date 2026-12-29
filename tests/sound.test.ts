import assert from "node:assert/strict";
import test from "node:test";
import * as G from "../lib/game.ts";
import { resultSound, soundFor } from "../lib/sound.ts";

const never = () => 0.99;
const start = (): G.Game => ({ ...G.finishSmear(G.newGame(false, () => 0, "ecoli")), flip: true });

test("효과음: 밥을 먹었을 때만 냠냠 소리가 난다", () => {
  const g = start();
  const fed = G.feed(g, 0);
  assert.equal(soundFor(g, fed), "feed");
  assert.equal(soundFor(fed, G.feed(fed, 1)), null); // 하루 한 번이라 두 번째는 먹지 않는다
  assert.equal(soundFor(g, G.setTab(g, "drug")), null);
  assert.equal(soundFor(fed, G.nextDay(fed, never)), null);
});

test("효과음: 침입자를 없앴을 때만 제거 소리가 난다", () => {
  const sick = G.nextDay(G.feed(start(), 0), never);
  assert.ok(sick.bug);
  const mine = G.microbe(sick.me).killedBy, theirs = G.microbe(sick.bug.id).killedBy;
  const right = theirs.find((d) => !mine.includes(d))!;
  const miss = G.DRUGS.map((d) => d.name).find((d) => !mine.includes(d) && !theirs.includes(d))!;
  assert.equal(soundFor(sick, G.giveDrug(sick, right)), "clear");
  assert.equal(soundFor(sick, G.giveDrug(sick, mine[0])), null);
  assert.equal(soundFor(sick, G.giveDrug(sick, miss)), null);
});

test("효과음: 결과 화면은 A등급 이상이면 환호, D등급과 실패는 야유", () => {
  const end = { ...start(), day: G.RULES.days + 1 };
  const at = (size: number, over: Partial<G.Game> = {}) => resultSound({ ...end, size, ...over });
  assert.deepEqual([at(450), at(350), at(349), at(500, { hp: 0 })], ["cheer", "cheer", "boo", "boo"]);
  assert.equal(resultSound(start()), null); // 아직 끝나지 않은 판
});
