import assert from "node:assert/strict";
import test from "node:test";
import * as G from "../lib/game.ts";
import { RATTLE_SECONDS, schedule } from "../components/sound.ts";
import { INCUBATE_SOUND, resultSound, soundFor } from "../lib/sound.ts";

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
  for (const name of ["feed", "clear", "cheer", "boo", "rattle"] as const) {
    const fake = fakeDevice();
    schedule(fake.device, name, 0);
    assert.ok(fake.end() > 0, name);
  }
});
