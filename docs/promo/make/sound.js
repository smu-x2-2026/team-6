// 게임의 배경음과 효과음을 게임 코드 그대로 그려서 make/out/에 저장한다. 크기를 맞추고 섞는 일은 mix.py가 한다.
import { musicBus, scheduleNote } from "/components/music.ts";
import { schedule } from "/components/sound.ts";
import { even, MUSIC, notesBetween, pitch } from "/lib/music.ts";
import { LENGTH, MUSIC_END, SCENES, SLOW } from "./plan.js";

const RATE = 48000, CLOSE = MUSIC_END * SLOW, LAG = 0.02; // 게임의 schedule은 0.02초 뒤에 소리를 낸다
const tape = () => new OfflineAudioContext(1, LENGTH * RATE, RATE);
const save = async (name, c) => (await fetch(`/save/audio/${name}.f32`, { method: "POST", body: (await c.startRendering()).getChannelData(0) })).status;

export async function sound() {
  let seed = 7; const was = Math.random; Math.random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; // 다시 만들어도 같은 소리
  try {
    const m = tape(), { into } = musicBus(m);
    for (const n of notesBetween(0, MUSIC_END)) scheduleNote(m, into, { ...n, at: n.at * SLOW, dur: n.dur * SLOW }, 0); // 음의 높이는 그대로 두고 빠르기만 늦춘다
    for (const [voice, name] of [["bass", "C3"], ["arp", "E4"], ["arp", "G4"], ["lead", "C5"]]) { // 첫 화음으로 끝맺고 여운을 남긴다
      const o = m.createOscillator(), g = m.createGain(), f = pitch(name), v = MUSIC.voices[voice].gain * even(f);
      o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, CLOSE); g.gain.exponentialRampToValueAtTime(v, CLOSE + 0.012); g.gain.exponentialRampToValueAtTime(v * 0.003, LENGTH - 0.02); g.gain.linearRampToValueAtTime(0, LENGTH);
      o.connect(g).connect(into); o.start(CLOSE);
    }
    const e = tape();
    for (const s of SCENES) for (const [at, name] of s.sound) schedule(e, name, Math.max(0, (s.from + at) * SLOW - LAG));
    return [await save("music", m), await save("effects", e)].join(" ");
  } finally { Math.random = was; }
}
window.promoSound = sound;
