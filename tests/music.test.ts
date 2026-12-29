import assert from "node:assert/strict";
import test from "node:test";
import { musicBus, scheduleNote } from "../components/music.ts";
import { even, heard, LOOP, MUSIC, NOTES, notesBetween, pitch, STEP, type Voice } from "../lib/music.ts";

const VOICES = Object.keys(MUSIC.voices) as Voice[];

test("배경음: 음 이름을 높이로 바꾼다", () => {
  assert.equal(pitch("A4"), 440);
  assert.ok(Math.abs(pitch("C4") - 261.63) < 0.01);
  assert.equal(pitch("A5"), 880);
  assert.throws(() => pitch("H4"));
});

test("배경음: 세 줄 모두 쉬는 곳 없이 한 바퀴를 채운다", () => {
  assert.ok(Math.abs(LOOP - MUSIC.bars.length * MUSIC.stepsPerBar * STEP) < 1e-9);
  for (const v of VOICES) {
    const mine = NOTES.filter((n) => n.voice === v);
    let at = 0;
    for (const n of mine) { assert.ok(Math.abs(n.at - at) < 1e-9, `${v}: ${at}초에 빈 곳이 있다`); at += n.dur; }
    assert.ok(Math.abs(at - LOOP) < 1e-9, `${v}: 한 바퀴를 채우지 못했다`);
  }
});

test("배경음: 어느 높이의 음이든 같은 크기로 들리게 세기를 맞춘다", () => {
  assert.ok(Math.abs(even(1000) - 1) < 1e-9);
  assert.ok(even(130) > even(520), "낮은 음은 더 세게 내야 같은 크기로 들린다");
  for (const v of VOICES) {
    const loud = NOTES.filter((n) => n.voice === v).map((n) => n.level * heard(n.freq));
    assert.ok(Math.max(...loud) - Math.min(...loud) < 1e-9, `${v}: 음마다 들리는 크기가 다르다`);
  }
  // 가락이 가장 잘 들리고, 반주와 낮은 음은 그 아래에 깔린다
  const of = (v: Voice) => MUSIC.voices[v].gain;
  assert.ok(of("lead") > of("arp") && of("arp") > of("bass"));
});

test("배경음: 한 바퀴가 끝나면 처음부터 이어서 돈다", () => {
  assert.equal(notesBetween(0, LOOP).length, NOTES.length);
  assert.equal(notesBetween(LOOP, 2 * LOOP)[0].at, LOOP);
  // 조금씩 끊어서 올려도 빠지거나 겹치는 음이 없다
  let count = 0;
  for (let t = 0; t < 3 * LOOP - 1e-9; t += 0.2) count += notesBetween(t, Math.min(t + 0.2, 3 * LOOP)).length;
  assert.equal(count, 3 * NOTES.length);
  assert.deepEqual(notesBetween(5, 5), []);
});

test("배경음: 효과음보다 작은 크기로, 처음부터 끝까지 같은 크기로 낸다", () => {
  assert.ok(MUSIC.volume > 0 && MUSIC.volume <= 0.05, "효과음(0.3)보다 훨씬 작아야 한다");
  // 소리를 내지 않는 가짜 장치에 올려 본다: 크기를 바꾸는 예약은 음마다의 켜고 끄기뿐이다
  const gains: number[] = [];
  let notes = 0;
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {} });
  const node = (more: object = {}) => ({ connect: <T,>(to: T) => to, ...more });
  const device = {
    currentTime: 0, destination: node(),
    createGain: () => { const g = node({ gain: param() }) as unknown as { gain: { value: number } }; gains.push(0); return g; },
    createBiquadFilter: () => node({ type: "", frequency: param(), Q: param() }),
    createOscillator: () => { notes++; return node({ type: "", frequency: param(), start() {}, stop() {} }); },
  } as unknown as BaseAudioContext;
  const bus = musicBus(device);
  assert.equal(bus.out.gain.value, MUSIC.volume);
  for (const n of notesBetween(0, LOOP)) scheduleNote(device, bus.into, n, 0);
  assert.equal(notes, NOTES.length);
});
