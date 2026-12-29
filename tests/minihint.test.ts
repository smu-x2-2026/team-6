import assert from "node:assert/strict";
import test from "node:test";
import { answerOf, MINI } from "../lib/minigame.ts";

test("미니게임 고르기 문제: 모두 뜻풀이와 정답 설명이 있고, 뜻풀이가 정답을 알려 주지 않는다", () => {
  let count = 0;
  for (const [id, game] of Object.entries(MINI)) {
    for (const step of game!.steps) {
      const where = `${id} ${step.title}`;
      if (step.play.y !== "d") {
        assert.equal(step.hint ?? step.why, undefined, `${where}: 고르기 문제가 아닌데 설명이 있음`);
        continue;
      }
      count++;
      assert.ok(step.hint && step.why, `${where}: 설명이 없음`);
      assert.ok(step.hint.length <= 50, `${where}: 뜻풀이는 시간 안에 읽게 50자 이내`);
      assert.ok(step.why.length <= 80, `${where}: 정답 설명은 80자 이내`);
      assert.equal(step.hint.includes(answerOf(step.play)), false, `${where}: 뜻풀이에 정답이 들어 있음`);
    }
  }
  assert.equal(count, 5);
});
