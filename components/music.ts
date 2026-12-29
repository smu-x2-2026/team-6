// 배경음을 브라우저에서 바로 만들어 낸다(Web Audio). 악보는 data/music.json, 음의 목록은 lib/music.ts.
// 크기는 처음부터 끝까지 같다. 효과음이 날 때도 줄이지 않고, 대신 효과음보다 작게 깔아 둔다.
import { MUSIC, notesBetween, type Note } from "../lib/music.ts";
import { loadMusicOn, saveMusicOn } from "../lib/storage.ts";
import { device } from "./sound.ts";

type Ctx = BaseAudioContext;
const AHEAD = 0.6; // 이만큼 앞의 음까지 미리 올려 둔다(초)
const EVERY = 200; // 이 간격으로 다음 음을 올린다(ms)

/** 배경음이 지나가는 길: 부드럽게 거른 뒤(into) 정해진 크기(out)로 낸다. 검사할 때는 소리를 내지 않는 장치를 넣는다 */
export function musicBus(c: Ctx): { into: AudioNode; out: GainNode } {
  const into = c.createBiquadFilter(), out = c.createGain();
  into.type = "lowpass";
  into.frequency.value = MUSIC.soften;
  into.Q.value = 0.5;
  out.gain.value = MUSIC.volume;
  into.connect(out).connect(c.destination);
  return { into, out };
}
/** 음 하나를 올린다. 세기(level)는 음의 높이에 맞춰 미리 정해져 있어서 어느 음이든 같은 크기로 들린다 */
export function scheduleNote(c: Ctx, bus: AudioNode, n: Note, start: number) {
  const v = MUSIC.voices[n.voice], at = start + n.at, end = at + n.dur * v.hold;
  const o = c.createOscillator(), g = c.createGain();
  o.type = v.wave as OscillatorType;
  o.frequency.setValueAtTime(n.freq, at);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(n.level, at + 0.012);
  g.gain.setValueAtTime(n.level, Math.max(at + 0.012, end - 0.03));
  g.gain.exponentialRampToValueAtTime(0.0001, end);
  o.connect(g).connect(bus);
  o.start(at);
  o.stop(end + 0.02);
}

let bus: ReturnType<typeof musicBus> | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let startAt = 0, done = 0, wanted = false;

function tick() {
  const c = device();
  if (!c || !bus || c.state !== "running") return;
  const now = c.currentTime - startAt, to = now + AHEAD;
  if (now > done + 1) done = now; // 탭이 오래 쉬었으면 밀린 음은 버린다
  for (const n of notesBetween(done, to)) scheduleNote(c, bus.into, n, startAt);
  done = to;
}
function begin() {
  const c = device();
  if (!c || timer) return;
  try {
    void c.resume().catch(() => {});
    bus = musicBus(c);
    startAt = c.currentTime + 0.05; done = 0;
    timer = setInterval(tick, EVERY);
    tick();
  } catch { /* 소리가 안 나도 게임은 그대로 진행한다 */ }
}
function end() {
  if (timer) { clearInterval(timer); timer = null; }
  const c = device(), b = bus;
  bus = null;
  if (!c || !b) return;
  try { b.out.gain.setTargetAtTime(0, c.currentTime, 0.03); setTimeout(() => b.out.disconnect(), 400); } catch { /* 이미 끊긴 길 */ }
}
const onHide = () => { if (document.hidden) end(); else if (wanted) begin(); };

/** 배경음을 켠다. 브라우저는 사용자가 한 번 누른 뒤에만 소리를 허락하므로, 첫 누름에 부른다. 다른 탭을 보는 동안은 쉰다 */
export function startMusic() {
  if (typeof document === "undefined") return;
  if (!wanted) document.addEventListener("visibilitychange", onHide);
  wanted = true;
  if (!document.hidden) begin();
}
/** 배경음을 끈다 */
export function stopMusic() {
  if (typeof document === "undefined") return;
  wanted = false;
  document.removeEventListener("visibilitychange", onHide);
  end();
}

/* ---- 켜고 끄기: 고른 값은 이 기기(브라우저)에 저장한다 ---- */
const watchers = new Set<() => void>();
export const watchMusic = (f: () => void) => { watchers.add(f); return () => { watchers.delete(f); }; };
export const musicOn = () => loadMusicOn();
/** 사용자가 배경음을 켜거나 끈다 */
export function setMusicOn(on: boolean) {
  saveMusicOn(on);
  if (on) startMusic(); else stopMusic();
  watchers.forEach((f) => f());
}

