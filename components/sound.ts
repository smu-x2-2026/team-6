// 효과음을 브라우저에서 바로 만들어 낸다(Web Audio). 소리 파일을 쓰지 않으므로 내려받을 것이 없다.
import type { Sound } from "@/lib/sound";

type Ctx = BaseAudioContext;
const VOLUME = 0.3;
/**
 * 만나기 소리의 크기를 똑같이 맞추는 값. 소리마다 만드는 법이 달라서 그대로 두면 크기가 20dB 가까이 차이 난다.
 * 브라우저에서 소리를 그려 본 뒤, 가장 큰 0.4초 구간의 크기(귀에 들리는 정도를 따지는 A 가중)를 재서 모두 -31dB가 되게 정했다.
 * 집을 때 소리(pick)는 0.2초로 아주 짧아서 같은 방법으로 재면 작게 나온다. 그래서 조금 낮은 -34dB에 맞췄다.
 * 미니게임 소리 여덟 개는 모두 집을 때 소리와 같은 크기다. 짧은 소리끼리는 가장 큰 0.125초 구간으로 재서 -28.7dB(±0.5dB)에 맞췄다.
 * 버튼 소리(click)는 가장 자주 나므로 같은 방법으로 재서 조금 작은 -31dB에 맞췄다.
 * 소리 만드는 법을 고치면 다시 재야 한다(docs/5-spec/spec.md의 '만나기 소리 크기').
 */
export const LEVEL: Partial<Record<Sound, number>> = { swim: 1.38, spore: 1.74, snap: 1, splat: 1.7, wave: 1.11, bubble: 2.1, spray: 0.31, gulp: 2.34, hop: 2.75, pick: 2.3, snip: 1.11, draw: 2.27, whoosh: 1.86, up: 2.41, down: 2.64, right: 1.17, wrong: 3.47, put: 3.72, click: 2.09 };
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
function noise(c: Ctx, out: AudioNode, filter: BiquadFilterType, freq: number, q: number, at: number, shape: [number, number][], to?: number) {
  const dur = shape[shape.length - 1][0];
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = buf;
  f.type = filter;
  f.frequency.value = freq;
  if (to) { // 거르는 높이가 freq에서 to로 미끄러진다: '휙' 하고 지나가는 소리
    f.frequency.setValueAtTime(freq, at);
    f.frequency.exponentialRampToValueAtTime(to, at + dur);
  }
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

  /* ---- 나의 미생물 만나기: 누르면 나오는 모션(components/meet/scene.ts)에 시각을 맞춘 소리 ---- */
  // E. coli: 슈웅 헤엄치다가, 빙글 돌고, 반대쪽으로 슈웅
  swim(c, out, t) {
    noise(c, out, "bandpass", 1400, 1.5, t, [[0.05, 0.3], [0.45, 0.22], [0.6, 0]]);
    tone(c, out, "sine", 320, 620, t, 0.55, 0.3);
    for (let i = 0; i < 6; i++) tone(c, out, "square", 700 + (i % 4) * 160, 700 + (i % 4) * 160, t + 0.6 + i * 0.09, 0.06, 0.12);
    noise(c, out, "bandpass", 1400, 1.5, t + 1.15, [[0.05, 0.3], [0.6, 0.2], [0.8, 0]]);
    tone(c, out, "sine", 620, 300, t + 1.15, 0.8, 0.3);
  },
  // B. subtilis: 슈욱 줄어들어 '딱' 단단한 포자가 되고, 반짝, 달각달각 흔들리다 '뿅' 돌아온다
  spore(c, out, t) {
    tone(c, out, "sine", 700, 160, t, 0.4, 0.4);
    tone(c, out, "square", 1500, 900, t + 0.45, 0.05, 0.3);
    noise(c, out, "highpass", 2000, 0.7, t + 0.45, [[0.004, 0.5], [0.05, 0]]);
    [1568, 2093].forEach((f, i) => tone(c, out, "triangle", f, f, t + 0.9 + i * 0.1, 0.25, 0.25));
    for (let i = 0; i < 4; i++) noise(c, out, "bandpass", 900, 3, t + 1.7 + i * 0.12, [[0.004, 0.4], [0.04, 0]]);
    tone(c, out, "sine", 260, 880, t + 2.2, 0.16, 0.45);
  },
  // C. glutamicum: 끼이익 힘을 주다가 '딱!' 꺾이고, 결정이 짤랑짤랑 튄다
  snap(c, out, t) {
    tone(c, out, "triangle", 180, 420, t, 0.58, 0.25);
    noise(c, out, "highpass", 1800, 0.7, t + 0.6, [[0.003, 0.9], [0.05, 0]]);
    tone(c, out, "square", 1300, 260, t + 0.6, 0.06, 0.4);
    [2637, 3136, 3520, 4186].forEach((f, i) => tone(c, out, "triangle", f, f, t + 0.72 + i * 0.09, 0.2, 0.18));
  },
  // S. marcescens: '철퍽' 하고 빨간 색소가 퍼지고, 방울이 톡톡 튄다
  splat(c, out, t) {
    noise(c, out, "bandpass", 2200, 1, t + 0.08, [[0.005, 0.7], [0.07, 0]]);
    tone(c, out, "sine", 170, 55, t + 0.13, 0.22, 0.9);
    noise(c, out, "lowpass", 600, 1, t + 0.13, [[0.01, 0.8], [0.12, 0.3], [0.4, 0]]);
    [[0.36, 820], [0.47, 620], [0.6, 980]].forEach(([d, f]) => tone(c, out, "sine", f, f * 0.5, t + d, 0.07, 0.3));
  },
  // P. chrysogenum: '웅' 움츠렸다가 페니실린이 물결처럼 퍼져 나간다
  wave(c, out, t) {
    tone(c, out, "sine", 220, 160, t, 0.28, 0.4);
    tone(c, out, "sine", 520, 1040, t + 0.3, 0.25, 0.3);
    tone(c, out, "triangle", 1040, 390, t + 0.3, 1.1, 0.28);
    noise(c, out, "bandpass", 900, 0.8, t + 0.3, [[0.08, 0.35], [0.6, 0.15], [1.1, 0]]);
  },
  // S. cerevisiae: 보글보글. 크기가 다른 방울이 이어서 올라온다
  bubble(c, out, t) {
    for (let d = 0.05; d < 1.6; d += 0.07 + Math.random() * 0.09) {
      const f = 260 + Math.random() * 380;
      tone(c, out, "sine", f, f * 2.1, t + d, 0.07, 0.4);
    }
  },
  // A. niger: 스프레이처럼 '치이익' 포자를 뿌린다
  spray(c, out, t) {
    tone(c, out, "square", 2400, 1900, t, 0.03, 0.12);
    noise(c, out, "highpass", 3800, 0.8, t, [[0.03, 0.75], [0.65, 0.6], [0.95, 0]]);
    noise(c, out, "bandpass", 1900, 0.9, t, [[0.03, 0.3], [0.6, 0.2], [0.9, 0]]);
  },
  // K. phaffii: 메탄올 방울이 '똑', 꿀꺽꿀꺽 마시고, 단백질을 '뿅뿅뿅' 내보낸다
  gulp(c, out, t) {
    tone(c, out, "sine", 1500, 600, t + 0.4, 0.08, 0.4);
    [0.52, 0.72, 0.9].forEach((d) => {
      tone(c, out, "sine", 150, 300, t + d, 0.09, 0.7);
      tone(c, out, "sine", 420, 240, t + d + 0.08, 0.06, 0.3);
    });
    [660, 784, 988].forEach((f, i) => tone(c, out, "square", f, f * 1.3, t + 1.2 + i * 0.07, 0.08, 0.2));
  },
  // 내가 만든 미생물: 폴짝폴짝 두 번 뛰고 하트가 '띵'
  hop(c, out, t) {
    [0, 0.6].forEach((d) => {
      tone(c, out, "sine", 280, 640, t + d + 0.05, 0.2, 0.45);
      tone(c, out, "triangle", 1319, 1319, t + d + 0.15, 0.18, 0.2);
      tone(c, out, "sine", 500, 240, t + d + 0.45, 0.08, 0.3);
    });
  },
  // 집어 올릴 때: '쏙' 하고 들린다
  pick(c, out, t) {
    noise(c, out, "bandpass", 1800, 1.5, t, [[0.004, 0.4], [0.03, 0]]);
    tone(c, out, "sine", 300, 820, t + 0.01, 0.1, 0.5);
    tone(c, out, "triangle", 820, 990, t + 0.1, 0.07, 0.25);
  },

  /* ---- 미니게임 ---- */
  // 자르기: 가위 날이 '싹' 스치고 '둑' 닫힌다. 선을 따라가는 동안 이어서 나면 '싹둑싹둑'
  snip(c, out, t) {
    noise(c, out, "bandpass", 2600, 1.2, t, [[0.005, 0.5], [0.06, 0.15], [0.07, 0]], 5200);
    noise(c, out, "highpass", 3000, 0.7, t + 0.075, [[0.003, 0.8], [0.035, 0]]);
    tone(c, out, "square", 1700, 800, t + 0.075, 0.035, 0.25);
  },
  // 선 긋기: 연필이 종이를 '사각' 스친다. 높이가 조금씩 달라서 이어지면 '사각사각'
  draw(c, out, t) {
    noise(c, out, "bandpass", 1500 + Math.random() * 900, 0.9, t, [[0.015, 0.4], [0.06, 0.3], [0.1, 0]]);
  },
  // 문지르기: '휙' 하고 지나간다
  whoosh(c, out, t) {
    noise(c, out, "bandpass", 500, 2, t, [[0.05, 0.7], [0.11, 0.5], [0.18, 0]], 3400);
    tone(c, out, "sine", 380, 980, t, 0.14, 0.12);
  },
  // 방향키 ↑: '띡' 올라간다
  up(c, out, t) {
    tone(c, out, "triangle", 620, 930, t, 0.12, 0.4);
    tone(c, out, "sine", 1240, 1860, t, 0.08, 0.12);
  },
  // 방향키 ↓: '뚝' 내려간다
  down(c, out, t) {
    tone(c, out, "triangle", 620, 400, t, 0.12, 0.4);
    tone(c, out, "sine", 1240, 800, t, 0.08, 0.12);
  },
  // 맞는 조각을 놓았을 때: '딩동'
  right(c, out, t) {
    [784, 1047].forEach((f, i) => {
      tone(c, out, "sine", f, f, t + i * 0.12, i ? 0.26 : 0.12, 0.4);
      tone(c, out, "triangle", f * 2, f * 2, t + i * 0.12, i ? 0.2 : 0.1, 0.1);
    });
  },
  // 틀렸을 때: 낮게 '뿌뿌'
  wrong(c, out, t) {
    [0, 0.1].forEach((d) => tone(c, out, "square", 220, 165, t + d, 0.08, 0.3));
  },
  // 조각을 아무 데나 내려놓았을 때: '톡'
  put(c, out, t) {
    noise(c, out, "lowpass", 900, 1, t, [[0.003, 0.4], [0.03, 0]]);
    tone(c, out, "sine", 420, 200, t, 0.06, 0.5);
  },

  /* ---- 버튼 ---- */
  // 소리가 따로 없는 버튼: 도트 버튼이 '똑' 눌린다
  click(c, out, t) {
    noise(c, out, "bandpass", 2400, 1.2, t, [[0.002, 0.35], [0.014, 0]]);
    tone(c, out, "triangle", 980, 620, t, 0.05, 0.5);
    tone(c, out, "square", 1960, 1240, t, 0.022, 0.08);
  },
};

/** 주어진 오디오 장치(c)에 소리 하나를 올린다. 검사할 때는 소리를 내지 않는 장치를 넣는다 */
export function schedule(c: Ctx, name: Sound, at = c.currentTime): GainNode {
  const master = c.createGain();
  master.gain.value = VOLUME * (LEVEL[name] ?? 1);
  master.connect(c.destination);
  RECIPES[name](c, master, at + 0.02);
  return master;
}

let ctx: AudioContext | null = null;
/** 소리를 내는 장치. 효과음과 배경음이 함께 쓴다 */
export function device(): AudioContext | null {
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
const SILENT = () => {};
let played = 0;
/** 지금까지 소리를 낸 횟수. 버튼 소리가 다른 소리와 겹치지 않게 할 때 본다 */
export const playCount = () => played;
/** 소리를 낸다. 돌려주는 함수를 부르면 그 소리만 바로 줄여서 끈다 */
export function play(name: Sound): () => void {
  played++;
  const c = device();
  if (!c) return SILENT;
  try {
    void c.resume().catch(() => {});
    const master = schedule(c, name);
    return () => { try { master.gain.setTargetAtTime(0, c.currentTime, 0.02); } catch { /* 이미 끝난 소리 */ } };
  } catch {
    return SILENT; // 소리가 안 나도 게임은 그대로 진행한다
  }
}
