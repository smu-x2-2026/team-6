import assert from "node:assert/strict";
import test from "node:test";
import { FIT, fitScreen } from "../lib/fit.ts";

const PHONES = [[320, 480], [340, 600], [360, 640], [375, 553], [390, 664], [412, 780], [430, 860], [600, 960]];

test("휴대폰 맞춤: 화면은 늘 가운데에 오고 화면보다 넓지 않다", () => {
  for (const [vw, vh] of PHONES) for (const h of [300, 700, 850, 1500]) {
    const f = fitScreen(vw, vh, () => h), wide = f.width * f.scale;
    assert.ok(wide <= vw + 0.01, `${vw}x${vh} 높이 ${h}: 넘친다`);
    assert.ok(Math.abs(f.left * 2 + wide - vw) < 0.01, `${vw}x${vh} 높이 ${h}: 치우쳤다`);
    assert.ok(f.width >= FIT.narrow - 0.01 && f.width <= FIT.max);
  }
});

test("휴대폰 맞춤: 줄여서 들어가는 화면은 한 화면에 들어가는 가장 큰 크기로 한다", () => {
  const f = fitScreen(390, 664, () => 780);
  assert.equal(f.scroll, false);
  assert.ok(780 * f.scale <= 664.5 && 780 * (f.scale + 0.011) > 664.5, String(f.scale));
  const folds = fitScreen(390, 664, (w) => (w >= 424 ? 700 : 900)); // 폭이 넓어지면 줄이 접혀 짧아지는 화면
  assert.ok(folds.width >= 424 && !folds.scroll);
});

test("휴대폰 맞춤: 짧은 화면은 조금만 키우고, 아주 긴 화면은 줄이지 않고 넘겨 본다", () => {
  assert.equal(fitScreen(600, 960, () => 300).scale, FIT.grow);
  const long = fitScreen(390, 664, () => 1500);
  assert.deepEqual([long.scale, long.scroll], [1, true]);
  assert.ok(fitScreen(390, 664, () => 600, 0.8).scale <= 0.8); // 이미 줄여 둔 화면은 다시 커지지 않는다
});
