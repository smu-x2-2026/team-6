import assert from "node:assert/strict";
import test from "node:test";
import * as G from "../lib/game.ts";
import { SHARE, shareCopy, shareMessage } from "../lib/share.ts";

const start = (hard = false): G.Game => G.finishSmear(G.newGame(hard, () => 0, "ecoli"));

test("결과 공유: 끝난 판만 공유하고, 이름·등급·점수와 게임 주소가 들어간다", () => {
  assert.equal(shareMessage(start()), null); // 아직 끝나지 않은 판
  const won = shareMessage({ ...start(), day: G.RULES.days + 1, size: 490 })!;
  assert.ok(won.text.includes("E. coli") && won.text.includes("S등급") && won.text.includes("490점"));
  assert.ok(!won.text.includes("하드 모드") && !/\{|\}|undefined/.test(won.text));
  assert.equal(won.url, SHARE.url);
  assert.ok(/^https:\/\/[a-z0-9.-]+$/.test(won.url));
  assert.ok(shareCopy(won).endsWith(SHARE.url) && shareCopy(won).startsWith("E. coli"));
});

test("결과 공유: 실패한 판과 하드 모드도 알맞게 적는다", () => {
  const lost = shareMessage({ ...start(true), day: 3, hp: 0, size: 120 })!;
  assert.ok(lost.text.includes("실패") && lost.text.includes("3일째") && lost.text.includes("120점") && lost.text.includes("하드 모드"));
  assert.ok(!lost.text.includes("등급") && !/\{|\}|undefined/.test(lost.text));
  const low = shareMessage({ ...start(), day: G.RULES.days + 1, size: 200 })!;
  assert.ok(low.text.includes("D등급"));
});
