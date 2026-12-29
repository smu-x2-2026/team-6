import assert from "node:assert/strict";
import test from "node:test";
import * as G from "../lib/game.ts";
import { LEVEL, RATTLE_SECONDS, schedule } from "../components/sound.ts";
import * as M from "../lib/meet.ts";
import * as MG from "../lib/minigame.ts";
import { CLICK_SOUND, INCUBATE_SOUND, miniResultSound, resultSound, SOUNDS, soundFor } from "../lib/sound.ts";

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

test("효과음: 미니게임 결과도 본게임처럼 A등급 이상이면 환호, D등급은 야유", () => {
  const { gradeA, gradeS } = MG.MINI_RULES;
  assert.deepEqual([100, gradeS, gradeA, gradeA - 1, 0].map(miniResultSound), ["cheer", "cheer", "cheer", "boo", "boo"]);
});

test("효과음: 버튼 소리는 다른 소리와 겹치지 않는 짧은 소리다", () => {
  const others = [...G.MICROBES.map((m) => M.soundOf(m.id)), M.soundOf("my-1"), M.GRAB_SOUND, INCUBATE_SOUND, MG.PIECE_SOUND, MG.MISS_SOUND];
  assert.ok(!others.includes(CLICK_SOUND));
  const fake = fakeDevice();
  schedule(fake.device, CLICK_SOUND, 0);
  assert.ok(fake.end() > 0.02 && fake.end() <= 0.12, `${fake.end()}초`);
  assert.ok((LEVEL[CLICK_SOUND] ?? 0) > 0.1 && LEVEL[CLICK_SOUND]! <= 4);
});

/** 소리를 내지 않는 가짜 오디오 장치. 소리가 끝나는 시각만 적어 둔다 */
function fakeDevice() {
  let end = 0;
  const seen = (t: number) => { end = Math.max(end, t); };
  const param = () => ({ value: 0, setValueAtTime: (_: number, t: number) => seen(t), exponentialRampToValueAtTime: (_: number, t: number) => seen(t), linearRampToValueAtTime: (_: number, t: number) => seen(t) });
  const node = (more: object = {}) => ({ connect: <T,>(to: T) => to, ...more });
  const device = {
    sampleRate: 44100, currentTime: 0, destination: node(),
    createGain: () => node({ gain: param() }),
    createBiquadFilter: () => node({ type: "", frequency: param(), Q: param() }),
    createOscillator: () => node({ type: "", frequency: param(), start: seen, stop: seen }),
    createBuffer: (_: number, length: number) => ({ getChannelData: () => new Float32Array(length) }),
    createBufferSource: () => node({ buffer: null, start: seen }),
  };
  return { device: device as unknown as BaseAudioContext, end: () => end };
}

test("효과음: 배양기의 덜덜 소리는 배양기 화면(2.5초) 안에 끝난다", () => {
  assert.equal(INCUBATE_SOUND, "rattle");
  const fake = fakeDevice();
  schedule(fake.device, INCUBATE_SOUND, 0);
  assert.ok(fake.end() > 1.5, "덜덜 소리가 너무 짧다");
  assert.ok(fake.end() <= 2.5, "배양기 화면보다 길다");
  assert.ok(RATTLE_SECONDS <= 2.5);
});

test("효과음: 모든 소리가 오류 없이 만들어진다", () => {
  for (const name of SOUNDS) {
    const fake = fakeDevice();
    schedule(fake.device, name, 0);
    assert.ok(fake.end() > 0, name);
  }
});

test("효과음: 만나기 화면에서는 미생물마다 다른 소리가 난다", () => {
  const basic = G.MICROBES.map((m) => m.id);
  const names = basic.map(M.soundOf);
  assert.equal(new Set(names).size, basic.length, "같은 소리를 쓰는 미생물이 있다");
  for (const n of names) assert.ok((SOUNDS as readonly string[]).includes(n), `${n}: 만들 줄 모르는 소리`);
  assert.deepEqual([M.soundOf("smar"), M.soundOf("anig"), M.soundOf("yeast")], ["splat", "spray", "bubble"]); // 철퍽, 스프레이, 보글보글
  assert.equal(M.soundOf("my-1"), "hop"); // 내가 만든 미생물
  assert.ok(!names.includes("hop"));
});

test("효과음: 만나기 소리는 가장 긴 모션(2.8초) 안에 끝난다", () => {
  for (const id of [...G.MICROBES.map((m) => m.id), "my-1"]) {
    const fake = fakeDevice();
    schedule(fake.device, M.soundOf(id), 0);
    assert.ok(fake.end() > 0.3 && fake.end() <= 2.8, `${id}: ${fake.end()}초`);
  }
});

test("효과음: 만나기 소리는 모두 크기 맞춤 값이 있고, 집을 때 소리는 따로 있다", () => {
  const meet = [...G.MICROBES.map((m) => M.soundOf(m.id)), M.soundOf("my-1"), M.GRAB_SOUND];
  for (const n of meet) assert.ok((LEVEL[n] ?? 0) > 0.1 && LEVEL[n]! <= 3, `${n}: 크기 맞춤 값이 없거나 범위를 벗어났다`);
  assert.equal(M.GRAB_SOUND, "pick");
  assert.equal(meet.filter((n) => n === M.GRAB_SOUND).length, 1); // 누를 때 소리와 겹치지 않는다
  const fake = fakeDevice();
  schedule(fake.device, M.GRAB_SOUND, 0);
  assert.ok(fake.end() > 0.05 && fake.end() <= 0.3, "집을 때 소리는 짧아야 한다");
});

test("효과음: 미니게임은 형식마다 알맞은 소리가 난다", () => {
  const plays = Object.values(MG.MINI).flatMap((g) => g!.steps.map((s) => s.play));
  const cut = plays.find((p): p is MG.TracePlay => p.y === "t" && !!p.dna)!, lines = plays.filter((p): p is MG.TracePlay => p.y === "t" && !p.dna);
  assert.equal(MG.traceSound(cut), "snip"); // 플라스미드 자르기는 싹둑
  assert.ok(lines.length > 0 && lines.every((p) => MG.traceSound(p) === "draw"));
  assert.deepEqual([MG.dropSound(true, true), MG.dropSound(true, false), MG.dropSound(false, false)], ["right", "wrong", "put"]);
  assert.equal(MG.PIECE_SOUND, "pick");
  assert.deepEqual([MG.rubSound(true), MG.rubSound(false)], ["whoosh", "wrong"]);
  assert.deepEqual([MG.keepSound(1), MG.keepSound(-1)], ["up", "down"]);
  assert.notEqual(MG.keepSound(1), MG.keepSound(-1));
});

test("효과음: 선을 따라 몇 점 나아갈 때마다 한 번씩 난다", () => {
  const cut: MG.TracePlay = { y: "t", label: "", dna: 1 }, line: MG.TracePlay = { y: "t", label: "" };
  const count = (p: MG.TracePlay, n: number) => Array.from({ length: n }, (_, i) => MG.traceSoundDue(p, i, i + 1)).filter(Boolean).length;
  const points = (p: MG.TracePlay) => MG.tracePoints(MG.tracePath(p)).length - 1;
  assert.equal(MG.traceSoundDue(cut, 3, 3), false); // 멈춰 있으면 나지 않는다
  assert.equal(MG.traceSoundDue(cut, 5, 13), true); // 한 번에 여러 점을 지나도 한 번만
  assert.ok(count(cut, points(cut)) >= 6 && count(cut, points(cut)) <= 12, "싹둑은 한 번 자르는 동안 6~12번");
  assert.ok(count(line, points(line)) > count(cut, points(cut)), "사각은 더 촘촘하게");
});

test("효과음: 미니게임 소리는 짧고 크기 맞춤 값이 있다", () => {
  for (const n of ["snip", "draw", "whoosh", "up", "down", "right", "wrong", "put"] as const) {
    const fake = fakeDevice();
    schedule(fake.device, n, 0);
    assert.ok(fake.end() > 0.03 && fake.end() <= 0.45, `${n}: ${fake.end()}초`);
    assert.ok((LEVEL[n] ?? 0) > 0.1 && LEVEL[n]! <= 4, `${n}: 크기 맞춤 값`);
  }
});

