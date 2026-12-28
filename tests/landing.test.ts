import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import sizes from "../data/sprites.json" with { type: "json" };
import { LIMITS } from "../lib/custom.ts";
import { MICROBES } from "../lib/game.ts";
import { LANDING, TABS, fill } from "../lib/landing.ts";

test("소개 글의 숫자 자리는 게임 데이터의 숫자로 바뀐다", () => {
  assert.equal(fill("미생물 {n}종, {max}개까지"), `미생물 ${MICROBES.length}종, ${LIMITS.maxMicrobes}개까지`);
  const all = [...LANDING.intro.points.map((p) => p.text), ...LANDING.guide.steps.map((s) => s.text), ...LANDING.guide.tips];
  for (const text of all) assert.doesNotMatch(fill(text), /[{}]/, text);
});

test("소개 페이지는 탭 3개이고, 미리보기 그림과 아이콘이 모두 있다", () => {
  assert.deepEqual(TABS.map((t) => t.id), ["intro", "preview", "guide"]);
  for (const s of LANDING.shots) assert.ok(existsSync(`public/landing/${s.file}.jpg`), s.file);
  for (const p of LANDING.intro.points) assert.ok(p.icon in sizes, p.icon);
});

test("소개 페이지에 미생물을 직접 추가할 수 있다는 설명과 화면이 있다", () => {
  assert.ok(LANDING.intro.points.some((p) => p.title.includes("직접 추가")));
  assert.ok(LANDING.shots.some((s) => s.file === "maker"));
});
