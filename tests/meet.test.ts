import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import * as G from "../lib/game.ts";
import * as M from "../lib/meet.ts";

const BASIC = G.MICROBES.map((m) => m.id);

test("만나기: 끝까지 키운 기본 미생물과 내가 만든 미생물만 만날 수 있다", () => {
  const records = [{ me: "yeast", grade: "A" }, { me: "ecoli", grade: "실패" }, { me: "pen", grade: "D" }, { me: "yeast", grade: "S" }];
  assert.deepEqual(M.friends(BASIC, records, ["my-1"]), ["pen", "yeast", "my-1"]); // 도감 순서, 실패한 판은 세지 않는다
  assert.deepEqual(M.friends(BASIC, [], []), []);
  assert.deepEqual(M.friends(BASIC, [], ["my-1"], true), [...BASIC, "my-1"]);
});

test("만나기: 손에는 6마리까지 올리고, 처음에는 앞에서부터 올려 둔다", () => {
  const many = [...BASIC, "my-1", "my-2"];
  assert.equal(M.MAX_ON_HAND, 6);
  assert.deepEqual(M.restorePicks(null, many), many.slice(0, 6));
  assert.deepEqual(M.restorePicks([], many), []); // 일부러 다 내린 것은 그대로 둔다
  assert.deepEqual(M.restorePicks(["my-2", "없는 친구", "ecoli", "my-2", 3], many), ["my-2", "ecoli"]);
  assert.equal(M.restorePicks([...many], many).length, 6);

  const six = many.slice(0, 6);
  assert.deepEqual(M.toggle(six, "my-1"), { picks: six, full: true });
  assert.deepEqual(M.toggle(six, six[2]), { picks: six.filter((x) => x !== six[2]), full: false });
  assert.deepEqual(M.toggle(["ecoli"], "my-1"), { picks: ["ecoli", "my-1"], full: false });
});

test("만나기: 기본 미생물마다 한 줄 설명이 있고, 손 그림과 놓을 자리가 모두 있다", () => {
  for (const id of BASIC) assert.ok(M.lineOf(id) !== M.MEET.customLine && M.lineOf(id).length <= 40, id);
  assert.equal(M.lineOf("my-1"), M.MEET.customLine);
  for (const n of Object.keys(M.MEET.pose)) assert.ok(existsSync(`public/hand/left-${n}.png`), n);
  for (const [name, v] of Object.entries(M.MEET.view)) {
    assert.ok(existsSync(`public/hand/big-${name}.png`) && existsSync(`public/hand/mask-${name}.png`), name);
    assert.ok(v.slots.length >= M.MAX_ON_HAND, name);
    for (const [x, y] of v.slots) assert.ok(x >= 0 && x < v.cw && y >= 0 && y < v.ch, name);
  }
  assert.ok(M.MEET.warning.includes("따라하지 마세요"));
});
