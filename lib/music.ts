// 배경음: 악보(data/music.json)를 '언제 어떤 음을 낼지'의 목록으로 바꾼다. 소리를 실제로 내는 일은 components/music.ts가 한다.
import data from "../data/music.json" with { type: "json" };

export const MUSIC = data;
export type Voice = keyof typeof data.voices;
/** 음 하나. at과 dur은 초, freq는 높이(Hz), level은 세기 */
export interface Note { voice: Voice; at: number; dur: number; freq: number; level: number }

const SEMITONE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 음 이름을 높이로 바꾼다. A4 = 440Hz. 예: C4, F#3 */
export function pitch(name: string): number {
  const m = /^([A-G])(#?)(\d)$/.exec(name);
  if (!m) throw new Error(`모르는 음: ${name}`);
  const n = SEMITONE[m[1]] + (m[2] ? 1 : 0) + (Number(m[3]) + 1) * 12; // 미디 번호
  return 440 * 2 ** ((n - 69) / 12);
}

/** 귀는 낮은 소리를 작게 듣는다. 얼마나 작게 듣는지(A 가중)를 돌려준다. 1000Hz에서 1 */
export function heard(freq: number): number {
  const f = freq * freq;
  return (1.2589 * 12194 ** 2 * f * f) / ((f + 20.6 ** 2) * Math.sqrt((f + 107.7 ** 2) * (f + 737.9 ** 2)) * (f + 12194 ** 2));
}
/** 어느 높이의 음이든 같은 크기로 들리게 하는 세기. 배경음이 커졌다 작아졌다 하지 않게 한다 */
export const even = (freq: number) => heard(1000) / heard(freq);

/** 한 칸의 길이(초) */
export const STEP = 60 / data.bpm / (data.stepsPerBar / 4);
/** 한 바퀴의 길이(초) */
export const LOOP = data.bars.length * data.stepsPerBar * STEP;

/** 한 바퀴의 모든 음. 시작 시각 순서 */
export const NOTES: Note[] = (() => {
  const out: Note[] = [];
  data.bars.forEach((bar, b) => {
    for (const voice of Object.keys(data.voices) as Voice[]) {
      let step = 0;
      for (const token of bar[voice].split(" ")) {
        const [name, len] = token.split("/"), steps = Number(len);
        if (!(steps > 0)) throw new Error(`길이가 없는 음: ${token}`);
        if (name !== "-") { const freq = pitch(name); out.push({ voice, at: (b * data.stepsPerBar + step) * STEP, dur: steps * STEP, freq, level: data.voices[voice].gain * even(freq) }); }
        step += steps;
      }
      if (step !== data.stepsPerBar) throw new Error(`${b + 1}번째 마디의 ${voice}: ${step}칸 (한 마디는 ${data.stepsPerBar}칸)`);
    }
  });
  return out.sort((a, b) => a.at - b.at);
})();

/**
 * 음악이 시작한 지 from초부터 to초 전까지 시작하는 음. 한 바퀴가 끝나면 처음부터 다시 돈다.
 * 돌려주는 at은 음악이 시작한 때부터 센 시각이다.
 */
export function notesBetween(from: number, to: number): Note[] {
  const out: Note[] = [];
  if (!(to > from)) return out;
  for (let lap = Math.max(0, Math.floor(from / LOOP)); lap * LOOP < to; lap++)
    for (const n of NOTES) {
      const at = lap * LOOP + n.at;
      if (at >= from - 1e-9 && at < to - 1e-9) out.push({ ...n, at });
    }
  return out;
}
