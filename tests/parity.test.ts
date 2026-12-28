// 예전 게임(prototype/colony-pet.html)의 스크립트를 그대로 실행해, 같은 선택을 했을 때 결과가 같은지 비교한다.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import vm from "node:vm";
import * as G from "../lib/game.ts";
import * as MG from "../lib/minigame.ts";

const html = fs.readFileSync(new URL("../prototype/colony-pet.html", import.meta.url), "utf8");
const source = html.slice(html.indexOf("<script>") + 8, html.lastIndexOf("</script>"));

/* eslint-disable @typescript-eslint/no-explicit-any */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function loadOld() {
  const el: any = new Proxy(function () {}, {
    get: (_t, k) => (k === Symbol.toPrimitive ? () => "" : el),
    set: () => true,
    apply: () => el,
  });
  let click: any, tick: any;
  const store: Record<string, string> = {};
  const math = Object.create(Math, { random: { value: () => old.random() } });
  const ctx: any = vm.createContext({
    document: {
      activeElement: null, body: el, createElement: () => el,
      getElementById: (id: string) => (id === "app" ? el : null),
      addEventListener: (type: string, fn: any) => { if (type === "click") click = fn; },
    },
    location: { search: "" }, URLSearchParams, performance, setTimeout() {}, clearInterval() {},
    localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => { store[k] = v; } },
    setInterval: (fn: any) => { tick = fn; }, Math: math,
  });
  vm.runInContext(source + ";globalThis.old={get s(){return s},setMode,start,nextDay,grade,isOver,INV,M,MINI,PLAY,SZ}", ctx);
  const old = {
    ...ctx.old, random: Math.random, store,
    get s() { return ctx.old.s; },
    press: (dataset: any, id = "") => click({ detail: 1, target: { closest: () => ({ dataset, id, hasAttribute: () => false }) } }),
    tick: () => tick(),
  };
  return old;
}
const old = loadOld();

const plain = (v: unknown) => JSON.parse(JSON.stringify(v ?? null));
const oldText = (h: string) => h.replace(/<[^>]*>/g, "").trim();
const newText = (m: G.Line[]) => m.map((l) => l.map((x) => x.text).join("")).join("").trim();

function same(g: G.Game, where: string, message = true) {
  const s = old.s;
  const a = { me: s.me, day: s.day, size: s.size, full: s.full, hp: s.hp, fed: s.fed, streak: s.streak, last: s.last, capped: s.capped, bug: s.bug?.k ?? null, foods: s.foods, log: s.log, over: old.isOver(), grade: old.grade() };
  const b = { me: g.me, day: g.day, size: g.size, full: g.full, hp: g.hp, fed: g.fed, streak: g.streak, last: g.last, capped: g.capped, bug: g.bug?.id ?? null, foods: g.foods, log: g.log, over: G.isOver(g), grade: G.gradeOf(g) };
  assert.deepEqual(plain(b), plain(a), where);
  if (message) assert.equal(newText(g.msg), oldText(s.msg), where);
}

test("표가 예전 게임과 같다", () => {
  for (const m of G.MICROBES) {
    const o = old.M[m.id];
    assert.deepEqual([m.name, m.short, m.medium, m.foods, m.killedBy, m.wiki, m.wash], plain([o.n, o.ab, o.m, o.food, o.kill, o.wiki, o.wash]));
    assert.deepEqual(G.invadersOf(m.id), plain(old.INV[m.id]));
  }
  assert.equal(G.MICROBES.length, Object.keys(old.M).length);
  assert.deepEqual(Object.keys(MG.MINI), Object.keys(old.MINI));
  for (const [k, g] of Object.entries(MG.MINI)) {
    assert.deepEqual(g!.steps.map((s) => s.play), plain(old.PLAY[k]));
    assert.deepEqual(g!.steps.map((s) => [s.title, s.art]), plain(old.MINI[k].steps.map((s: any) => [s.t, s.art])));
  }
});

test("같은 선택 5,000판: 점수, 등급, 하트, 기록, 안내 글이 모두 같다", () => {
  const seen = { grades: new Set<string>(), microbes: new Set<string>(), flip: new Set<boolean>(), capped: 0, sick: 0, hurt: 0, steps: 0 };
  for (let seed = 1; seed <= 5000; seed++) {
    const rng = seeded(seed), hard = seed % 2 === 0;
    old.random = seeded(seed + 1e6);
    const random = seeded(seed + 1e6);
    old.setMode(hard);
    old.start();
    let g = G.newGame(hard, random);
    same(g, `${seed} 시작`);
    old.press({ m: G.microbe(g.me).medium === "NA" ? "YPDA" : "NA" });
    g = G.wrongMedium(g);
    same(g, `${seed} 다른 배지`);
    old.s.day = 1; // 도말은 손동작이라 결과만 맞춘다
    g = G.finishSmear(g);
    const habit = rng(); // 같은 밥을 자주 주는 판과 골고루 주는 판을 섞는다
    const skill = rng(); // 알맞은 약을 고를 확률
    const favorite = Math.floor(rng() * 4);
    while (!G.isOver(g)) {
      const where = `${seed} ${g.day}일째`;
      if (g.bug && rng() < 0.3) for (let i = Math.floor(rng() * 25); i > 0; i--) { old.tick(); g = G.sickTick(g); if (g.ouch) seen.sick++; }
      same(g, where + " 방치", g.size !== G.RULES.startSize || g.day > 1);
      for (let t = 0; t < 3 && g.bug && !G.isOver(g) && rng() < 0.9; t++) {
        const good = G.microbe(g.bug.id).killedBy.filter((d) => !G.microbe(g.me).killedBy.includes(d));
        const drug = rng() < skill ? good[0] : G.DRUGS[Math.floor(rng() * G.DRUGS.length)].name;
        old.press({ d: drug });
        g = G.giveDrug(g, drug);
        if (g.ouch) seen.hurt++;
        same(g, where + " " + drug);
      }
      if (G.isOver(g)) break;
      if (rng() < 0.92) {
        const f = rng() < habit ? favorite : Math.floor(rng() * 4);
        old.press({ f: String(f) });
        g = G.feed(g, f);
        same(g, where + " 밥");
      }
      const flip = g.day === 1 ? rng() < 0.6 : g.flip;
      old.s.flip = flip;
      seen.flip.add(flip!);
      old.nextDay();
      g = G.nextDay(g, random, flip);
      same(g, where + " 다음 날");
      seen.steps++;
    }
    seen.grades.add(G.gradeOf(g));
    seen.microbes.add(g.me);
    if (g.capped) seen.capped++;
    const saved = JSON.parse(old.store.colonyDex)[0];
    assert.deepEqual([saved.me, saved.score, saved.grade, saved.foods, saved.events], plain([g.me, g.size, G.gradeOf(g), g.log.foods, g.log.events]));
  }
  // 비교한 판이 한쪽으로 치우치지 않았는지 확인
  assert.deepEqual([...seen.grades].sort(), ["A", "D", "S", "실패"]);
  assert.equal(seen.microbes.size, 8);
  assert.equal(seen.flip.size, 2);
  assert.ok(seen.capped > 50 && seen.sick > 50 && seen.hurt > 50, JSON.stringify({ ...seen, grades: 0 }));
});
