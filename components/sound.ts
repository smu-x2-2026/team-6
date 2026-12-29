// 효과음을 브라우저에서 바로 만들어 낸다(Web Audio). 소리 파일을 쓰지 않으므로 내려받을 것이 없다.
import type { Sound } from "@/lib/sound";

type Ctx = BaseAudioContext;
const VOLUME = 0.3;
/** 덜덜 소리의 길이(초). 배양기 화면(2.5초)보다 조금 짧게 끝난다 */
export const RATTLE_SECONDS = 2.3;

/** 한 음: 주파수 from에서 to로 미끄러지며 dur초 동안 난다 */
function tone(c: Ctx, out: AudioNode, type: OscillatorType, from: number, to: number, at: number, dur: number, vol: number) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.02, dur / 4));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(out);
  o.start(at);
  o.stop(at + dur + 0.02);
}

/** 쉬익 하는 소리(잡음)를 걸러서 낸다. shape는 [시각, 크기]의 목록 */
function noise(c: Ctx, out: AudioNode, filter: BiquadFilterType, freq: number, q: number, at: number, shape: [number, number][]) {
  const dur = shape[shape.length - 1][0];
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf;
  f.type = filter;
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(0.0001, at);
  for (const [t, v] of shape) g.gain.linearRampToValueAtTime(Math.max(v, 0.0001), at + t);
  src.connect(f).connect(g).connect(out);
  src.start(at);
}

const RECIPES: Record<Sound, (c: Ctx, out: AudioNode, t: number) => void> = {
  // 냠냠: 통통 두 번 씹고 '띵'
  feed(c, out, t) {
    tone(c, out, "sine", 420, 210, t, 0.09, 0.9);
    tone(c, out, "sine", 440, 220, t + 0.14, 0.09, 0.9);
    tone(c, out, "square", 880, 880, t + 0.3, 0.12, 0.25);
    tone(c, out, "square", 1175, 1175, t + 0.38, 0.16, 0.25);
  },
  // 침입자 제거: '치익' 쏘고 올라가는 세 음
  clear(c, out, t) {
    tone(c, out, "sawtooth", 1400, 180, t, 0.2, 0.35);
    noise(c, out, "highpass", 2500, 0.7, t, [[0.01, 0.5], [0.2, 0]]);
    [659, 784, 1047].forEach((f, i) => tone(c, out, "square", f, f, t + 0.24 + i * 0.09, i === 2 ? 0.28 : 0.09, 0.3));
  },
  // 환호: 팡파르 + 와아 하는 사람들 소리 + 박수 + 휘파람
  cheer(c, out, t) {
    [523, 659, 784, 1047].forEach((f, i) => {
      tone(c, out, "square", f, f, t + i * 0.11, i === 3 ? 0.5 : 0.1, 0.28);
      tone(c, out, "triangle", f / 2, f / 2, t + i * 0.11, i === 3 ? 0.5 : 0.1, 0.3);
    });
    noise(c, out, "bandpass", 1300, 0.6, t + 0.3, [[0.35, 0.9], [1.3, 0.75], [2.3, 0]]);
    noise(c, out, "bandpass", 2800, 0.8, t + 0.35, [[0.4, 0.45], [1.2, 0.35], [2.1, 0]]);
    for (let i = 0; i < 22; i++) noise(c, out, "highpass", 1500, 0.7, t + 0.45 + i * 0.075 + (i % 3) * 0.012, [[0.004, 0.55], [0.03, 0]]);
    tone(c, out, "sine", 1700, 2600, t + 0.8, 0.22, 0.16);
    tone(c, out, "sine", 2000, 2900, t + 1.25, 0.2, 0.14);
  },
  // 야유: 낮게 깔리며 내려가는 '우우'
  boo(c, out, t) {
    const dark = c.createBiquadFilter();
    dark.type = "lowpass";
    dark.frequency.value = 520;
    dark.Q.value = 3;
    dark.connect(out);
    [[196, 0], [175, 0.05], [147, 0.1], [220, 0.16], [165, 0.22]].forEach(([f, d]) => {
      const o = c.createOscillator(), g = c.createGain(), wob = c.createOscillator(), depth = c.createGain();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(f, t + d);
      o.frequency.exponentialRampToValueAtTime(f * 0.72, t + d + 1.5);
      wob.frequency.value = 5 + d * 6;
      depth.gain.value = 4;
      wob.connect(depth).connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.3, t + d + 0.18);
      g.gain.setValueAtTime(0.3, t + d + 0.9);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.6);
      o.connect(g).connect(dark);
      o.start(t + d);
      wob.start(t + d);
      o.stop(t + d + 1.65);
      wob.stop(t + d + 1.65);
    });
    noise(c, out, "bandpass", 320, 1.2, t, [[0.2, 0.35], [1.0, 0.3], [1.8, 0]]);
  },
  // 배양기: 낮게 웅웅거리면서 '덜덜덜' 떨리는 소리
  rattle(c, out, t) {
    const dur = RATTLE_SECONDS, rate = 11; // 1초에 11번 떨린다
    const body = c.createGain(); // 전체 크기: 금방 커졌다가 끝에서 잦아든다
    body.gain.setValueAtTime(0.0001, t);
    body.gain.exponentialRampToValueAtTime(1, t + 0.15);
    body.gain.setValueAtTime(1, t + dur - 0.4);
    body.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    body.connect(out);
    const low = c.createBiquadFilter(), shake = c.createGain();
    low.type = "lowpass";
    low.frequency.value = 420;
    low.Q.value = 1;
    shake.gain.value = 0.5;
    const wob = c.createOscillator(), depth = c.createGain(); // 떨림: 웅웅 소리의 크기가 빠르게 오르내린다
    wob.type = "square";
    wob.frequency.value = rate;
    depth.gain.value = 0.42;
    wob.connect(depth).connect(shake.gain);
    low.connect(shake).connect(body);
    const hums: [number, OscillatorType, number][] = [[72, "sawtooth", 0.6], [109, "triangle", 0.4]];
    const oscs = hums.map(([f, type, vol]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.value = vol;
      o.connect(g).connect(low);
      return o;
    });
    [wob, ...oscs].forEach((o) => { o.start(t); o.stop(t + dur + 0.02); });
    // 떨릴 때마다 안에서 '덜' 하고 부딪히는 소리
    for (let i = 0; i < Math.floor((dur - 0.1) * rate); i++) noise(c, body, "bandpass", 650 + (i % 3) * 170, 2.5, t + i / rate + (i % 2) * 0.012, [[0.004, 0.55], [0.04, 0]]);
  },
};

/** 주어진 오디오 장치(c)에 소리 하나를 올린다. 검사할 때는 소리를 내지 않는 장치를 넣는다 */
export function schedule(c: Ctx, name: Sound, at = c.currentTime) {
  const master = c.createGain();
  master.gain.value = VOLUME;
  master.connect(c.destination);
  RECIPES[name](c, master, at + 0.02);
}

let ctx: AudioContext | null = null;
function device(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Make = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Make) return null; // 소리를 못 내는 브라우저에서는 조용히 넘어간다
  ctx ??= new Make();
  return ctx;
}
/** 브라우저는 사용자가 한 번 누른 뒤에만 소리를 허락한다. 첫 누름에 불러 둔다 */
export function unlock() {
  void device()?.resume().catch(() => {});
}
export function play(name: Sound) {
  const c = device();
  if (!c) return;
  try {
    void c.resume().catch(() => {});
    schedule(c, name);
  } catch {
    // 소리가 안 나도 게임은 그대로 진행한다
  }
}
