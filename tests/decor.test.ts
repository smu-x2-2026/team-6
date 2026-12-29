import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { inflateSync } from "node:zlib";
import { CHALLENGES } from "../lib/challenge.ts";
import { ALL_OPEN, colorAt, countEarned, DECOR, dressHand, drawHat, handFile, isOpen, itemsOf, newlyOpen, openedAt, outfitOf, paintWall, pic, restoreDecor, shadowOf, usable, type Pic } from "../lib/decor.ts";
import { MICROBES, newGame, RULES } from "../lib/game.ts";
import { addRecord, clearRecords, loadEarned, loadRecords } from "../lib/storage.ts";

const ids = (list: { id: string }[]) => list.map((x) => x.id);
const SKIN = DECOR.hand.skin;
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 255];
/** 시험용 손: 가로 화면 크기의 빈 그림에, 팔(세로 띠)과 손(네모)을 살색으로 그리고 바깥선을 두른다 */
function fakeHand(): Pic {
  const p = pic(240, 184);
  const put = (x: number, y: number, c: string) => p.d.set(hex(c), (y * p.w + x) * 4);
  for (let y = 40; y < 184; y++) for (let x = 90; x <= 140; x++) put(x, y, x === 90 || x === 140 ? SKIN.line : SKIN.base);
  for (let y = 40; y < 120; y++) for (let x = 96; x <= 200; x++) put(x, y, y === 40 || x === 200 ? SKIN.line : SKIN.base);
  return p;
}

test("꾸미기: 저장된 값을 다시 읽을 때 모르는 값은 처음 값으로 바꾼다", () => {
  assert.deepEqual(restoreDecor(null), { hand: "bare", wall: "grid" });
  assert.deepEqual(restoreDecor({ hand: "rubber", wall: "night" }), { hand: "rubber", wall: "night" });
  assert.deepEqual(restoreDecor({ hand: "leather", wall: "sea" }), { hand: "bare", wall: "sea" }); // 없앤 스킨
  assert.deepEqual(restoreDecor({ glove: "rubber", hat: 3 }), DECOR.default);
  assert.deepEqual(restoreDecor("엉뚱한 값"), DECOR.default);
});

test("꾸미기: 손 스킨은 맨손까지 9개이고, 저마다 그릴 수 있는 겉모습과 모자를 쓴다", () => {
  assert.deepEqual(ids(DECOR.hands), ["bare", "lab", "santa", "sweat", "rubber", "party", "cold", "work", "mitten"]);
  assert.deepEqual(ids(DECOR.walls).slice(0, 2), ["grid", "pinkgrid"]);
  for (const list of [itemsOf("hand"), itemsOf("wall")]) {
    assert.equal(new Set(ids(list)).size, list.length);
    assert.equal(new Set(list.map((x) => x.name)).size, list.length);
    for (const x of list) assert.ok(x.name.length > 0 && x.name.length <= 7, `${x.id}: 이름이 버튼에 들어가지 않는다`);
  }
  const drawn = itemsOf("hand").map((x) => {
    const look = outfitOf({ hand: x.id, wall: "grid" });
    if (x.glove) assert.ok(ids(DECOR.gloves).includes(x.glove), `${x.id}: 없는 겉모습`);
    if (x.hat) assert.ok(drawHat(x.hat, 20), `${x.id}: 없는 모자`);
    return look.hat + handFile(look.glove, "wide") + Buffer.from(dressHand(fakeHand(), look.glove, "wide").d).toString("base64");
  });
  assert.equal(new Set(drawn).size, 9, "똑같이 보이는 손이 있다");
});

test("잠금: 처음에는 맨손과 두 모눈만 열려 있다", () => {
  const none = { dex: 0, tasks: 0 };
  assert.deepEqual(itemsOf("hand").filter((x) => isOpen("hand", x.id, none)).map((x) => x.id), ["bare"]);
  assert.deepEqual(itemsOf("wall").filter((x) => isOpen("wall", x.id, none)).map((x) => x.id), ["grid", "pinkgrid"]);
});

test("잠금: 도감 한 종마다 손이, 도전 과제 하나마다 배경이 하나씩 열린다", () => {
  const open = (kind: "hand" | "wall", n: number) => itemsOf(kind).filter((x) => isOpen(kind, x.id, { dex: kind === "hand" ? n : 0, tasks: kind === "wall" ? n : 0 })).length;
  for (let n = 0; n <= 8; n++) assert.equal(open("hand", n), 1 + n);
  for (let n = 0; n <= itemsOf("wall").length - 2; n++) assert.equal(open("wall", n), 2 + n);
  assert.equal(MICROBES.length, itemsOf("hand").length - 1, "도감을 다 채우면 손이 모두 열려야 한다");
  assert.equal(itemsOf("wall").length, 18);
  assert.equal(CHALLENGES.length, itemsOf("wall").length - 2, "도전 과제를 한 바퀴 다 끝내면 배경이 모두 열려야 한다");
  assert.deepEqual(newlyOpen({ dex: 0, tasks: 0 }, { dex: 1, tasks: 1 }), { hand: ["실험 장갑"], wall: ["맑은 하늘"] });
  assert.deepEqual(newlyOpen({ dex: 1, tasks: 1 }, { dex: 1, tasks: 1 }), { hand: [], wall: [] });
  assert.equal(openedAt("wall", 1), "맑은 하늘");
  assert.equal(openedAt("wall", 0), null);
  assert.equal(openedAt("wall", 999), null);
});

test("잠금: 실패한 판과 내가 만든 미생물, 같은 종을 또 키운 것은 도감 수에 넣지 않는다", () => {
  const base = MICROBES.map((m) => m.id), [a, b] = base;
  const records = [{ me: a, grade: "S" }, { me: a, grade: "D" }, { me: b, grade: "실패" }, { me: "my-1", grade: "S" }];
  assert.deepEqual(countEarned(records, base, { "2026-12-28": "noHurt", "2026-12-29": "noHurt" }), { dex: 1, tasks: 2 });
});

test("잠금: 잠긴 것을 골라 둔 채면 처음 것으로 보여 준다", () => {
  assert.deepEqual(usable({ hand: "mitten", wall: "sky" }, { dex: 7, tasks: 1 }), { hand: "bare", wall: "sky" });
  assert.deepEqual(usable({ hand: "mitten", wall: "sunset" }, ALL_OPEN), { hand: "mitten", wall: "sunset" });
});

test("잠금: 기록이 50판을 넘거나 도감을 지워도 열린 손은 다시 잠기지 않는다", () => {
  const box = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v), removeItem: (k: string) => box.delete(k) };
  try {
    const [a, b] = MICROBES.map((m) => m.id), won = (me: string) => ({ ...newGame(false, Math.random, me), size: 500, day: RULES.days + 1 });
    addRecord(won(a)); addRecord(won(b));
    assert.equal(loadEarned().dex, 2);
    for (let i = 0; i < RULES.recordLimit; i++) addRecord(won(b));
    assert.equal(loadRecords().some((r) => r.me === a), false); // 첫 기록은 밀려났다
    assert.equal(loadEarned().dex, 2);
    clearRecords();
    assert.equal(loadRecords().length, 0);
    assert.equal(loadEarned().dex, 2);
  } finally { delete (globalThis as { localStorage?: unknown }).localStorage; }
});

test("꾸미기: 배경은 화면을 빈틈없이 덮는다(모눈이 비치지 않는다)", () => {
  for (const id of ids(DECOR.walls).filter((x) => x !== "grid"))
    for (const [w, h] of [[240, 210], [125, 271], [120, 240], [266, 240], [69, 39]]) {
      const p = paintWall(id, w, h)!;
      assert.equal(p.w * p.h * 4, p.d.length);
      let empty = 0;
      for (let i = 3; i < p.d.length; i += 4) if (p.d[i] !== 255) empty++;
      assert.equal(empty, 0, `${id} ${w}x${h}: 빈 칸이 있다`);
    }
  assert.equal(paintWall("grid", 240, 210), null); // 모눈종이는 화면의 기본 바탕을 쓴다
  assert.equal(paintWall("없는 배경", 240, 210), null);
});

test("꾸미기: 배경은 볼 때마다 같은 그림이고, 배경끼리는 서로 다르다", () => {
  const walls = ids(DECOR.walls).filter((x) => x !== "grid").map((id) => Buffer.from(paintWall(id, 120, 100)!.d).toString("base64"));
  assert.equal(new Set(walls).size, walls.length);
  assert.deepEqual(paintWall("sea", 120, 100)!.d, paintWall("sea", 120, 100)!.d);
});

test("꾸미기: 장갑을 끼면 손은 장갑 색, 장갑 목 아래의 팔은 살색 그대로다", () => {
  const cuff = DECOR.hand.wide.cuff;
  for (const g of DECOR.gloves) {
    const p = dressHand(fakeHand(), g.id, "wide");
    if (!("cuff" in g) || !g.cuff) continue; // 땀 나는 손, 빨개진 손은 아래에서 따로 본다
    const used = new Set<string>();
    for (let y = 45; y < 115; y++) for (let x = 100; x < 195; x++) used.add(colorAt(p, x, y)!);
    assert.ok(used.has(g.colors.base.toUpperCase()), `${g.id}: 손바닥이 장갑 색이 아니다`);
    assert.ok(!used.has(SKIN.base), `${g.id}: 손에 살색이 남았다`);
    const below = colorAt(p, 115, 183);
    if (g.cuff.long) assert.notEqual(below, SKIN.base, `${g.id}: 긴 장갑은 팔 끝까지 덮는다`);
    else { assert.equal(below, SKIN.base, `${g.id}: 장갑 목 아래는 팔이다`); assert.notEqual(colorAt(p, 115, cuff + 1), SKIN.base); }
    assert.equal(p.d.length, 240 * 184 * 4);
    assert.match(shadowOf(g.id), /^#[0-9A-F]{6}$/i);
  }
  assert.equal(shadowOf("none"), DECOR.hand.shadow);
});

test("꾸미기: 맨손은 그대로이고, 빨개진 손은 팔 끝까지 붉다", () => {
  const seen = (p: Pic) => { const c = new Set<string | null>(); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) c.add(colorAt(p, x, y)); return c; };
  assert.deepEqual(dressHand(fakeHand(), "none", "wide").d, fakeHand().d, "맨손은 그대로");
  const cold = dressHand(fakeHand(), "cold", "wide"), red = seen(cold);
  assert.ok(!red.has(SKIN.base) && red.has("#F7BFB4"));
  assert.equal(colorAt(cold, 115, 183), "#F7BFB4");
});

/** PNG 파일(8비트 RGBA)을 숫자 그림으로 읽는다 */
function readPng(file: string): Pic {
  const f = readFileSync(file), parts: Buffer[] = [];
  assert.deepEqual([f[24], f[25], f[28]], [8, 6, 0], `${file}: 8비트 RGBA여야 한다`);
  for (let i = 8; f.toString("latin1", i + 4, i + 8) !== "IEND"; i += f.readUInt32BE(i) + 12) if (f.toString("latin1", i + 4, i + 8) === "IDAT") parts.push(f.subarray(i + 8, i + 8 + f.readUInt32BE(i)));
  const p = pic(f.readUInt32BE(16), f.readUInt32BE(20)), raw = inflateSync(Buffer.concat(parts)), row = p.w * 4;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < row; x++) {
    const at = y * row + x, a = x > 3 ? p.d[at - 4] : 0, b = y ? p.d[at - row] : 0, c = x > 3 && y ? p.d[at - row - 4] : 0, q = a + b - c;
    const near = Math.abs(q - a) <= Math.abs(q - b) && Math.abs(q - a) <= Math.abs(q - c) ? a : Math.abs(q - b) <= Math.abs(q - c) ? b : c;
    p.d[at] = (raw[y * (row + 1) + 1 + x] + [0, a, b, (a + b) >> 1, near][raw[y * (row + 1)]]) & 255;
  }
  return p;
}
test("꾸미기: 땀 나는 손은 직접 그린 그림을 그대로 쓰고, 손 모양은 맨손과 같다", () => {
  for (const view of ["wide", "tall"] as const) {
    assert.equal(handFile("none", view), `big-${view}.png`);
    assert.equal(handFile("lab", view), `big-${view}.png`);
    assert.equal(handFile("sweat", view), `sweat-${view}.png`);
    const bare = readPng(`public/hand/big-${view}.png`), wet = readPng(`public/hand/sweat-${view}.png`);
    assert.deepEqual([wet.w, wet.h], [bare.w, bare.h]);
    for (let i = 3; i < bare.d.length; i += 4) assert.equal(wet.d[i], bare.d[i], `${view}: 손 모양이 맨손과 다르다`);
    assert.notDeepEqual(wet.d, bare.d, `${view}: 땀방울이 없다`);
    assert.deepEqual(dressHand({ ...wet, d: new Uint8ClampedArray(wet.d) }, "sweat", view).d, wet.d, `${view}: 그림을 고치면 안 된다`);
  }
});

test("꾸미기: 고르는 칸의 그림에 모자와 땀방울이 잘리지 않고 들어온다", () => {
  const [x0, y0, w, h] = DECOR.hand.tall.preview, [cx, top, width] = DECOR.hand.tall.finger;
  for (const { hat } of DECOR.hands.map((x) => outfitOf({ hand: x.id, wall: "grid" }))) {
    const made = drawHat(hat, width);
    if (!made) continue;
    const left = Math.round(cx - made.ax), up = Math.round(top - made.ay);
    for (let y = 0; y < made.pic.h; y++) for (let x = 0; x < made.pic.w; x++)
      if (made.pic.d[(y * made.pic.w + x) * 4 + 3]) assert.ok(x + left >= x0 && x + left < x0 + w && y + up >= y0 && y + up < y0 + h, `${hat}: 모자가 잘린다`);
  }
  const bare = readPng("public/hand/big-tall.png"), wet = readPng("public/hand/sweat-tall.png");
  const wetAt = (x: number, y: number) => colorAt(bare, x, y) !== colorAt(wet, x, y);
  let drops = 0;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (wetAt(x, y)) drops++;
  assert.ok(drops > 0, "땀방울이 보이지 않는다");
  for (let x = x0; x < x0 + w; x++) assert.ok(!(wetAt(x, y0 + h - 1) && wetAt(x, y0 + h)), "땀방울이 아래에서 잘린다");
});
test("꾸미기: 벙어리장갑은 손가락 사이를 메워 한 덩어리로 만든다", () => {
  // 손가락 두 개 사이에 빈 틈이 있는 손
  const p = fakeHand();
  for (let y = 0; y < 60; y++) for (let x = 120; x <= 150; x++) p.d.fill(0, (y * p.w + x) * 4, (y * p.w + x) * 4 + 4);
  assert.equal(colorAt(p, 135, 50), null);
  const m = dressHand(p, "mitten", "wide");
  assert.notEqual(colorAt(m, 135, 50), null, "틈이 메워지지 않았다");
});

test("꾸미기: 모자는 손가락 끝을 빈틈없이 감싸고, 테 아래에 그림자가 진다", () => {
  assert.equal(drawHat("none", 20), null);
  assert.equal(drawHat("beanie", 20), null); // 없앤 모자
  for (const id of ids(DECOR.hats))
    for (const w of [DECOR.hand.wide.finger[2], DECOR.hand.tall.finger[2]]) {
      const { pic: hat, ax, ay } = drawHat(id, w)!;
      // 손가락 끝에서 폭의 40%까지: 둥근 손가락 모양이 모자 밖으로 나오지 않는다
      for (let j = 0; j < w * 0.4; j++) {
        const half = (w / 2) * Math.sqrt(1 - (1 - (j + 0.5) / (w * 0.6)) ** 2) - 1;
        for (let i = -Math.floor(half); i <= half; i++) assert.notEqual(colorAt(hat, ax + i, ay + j), null, `${id} ${w}: 손가락이 (${i}, ${j})에서 보인다`);
      }
      let shadow = 0;
      for (let y = ay; y < hat.h; y++) for (let x = 0; x < hat.w; x++) if (colorAt(hat, x, y) === SKIN.crease) shadow++;
      assert.ok(shadow >= w * 0.5, `${id} ${w}: 테 아래 그림자가 없다`);
      // 그림이 캔버스 가장자리에서 잘리지 않는다
      for (let x = 0; x < hat.w; x++) assert.equal(colorAt(hat, x, 0), null, `${id} ${w}: 위가 잘렸다`);
      for (let y = 0; y < hat.h; y++) { assert.equal(colorAt(hat, 0, y), null, `${id} ${w}: 왼쪽이 잘렸다`); assert.equal(colorAt(hat, hat.w - 1, y), null, `${id} ${w}: 오른쪽이 잘렸다`); }
    }
});
