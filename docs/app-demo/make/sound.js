// 게임의 배경음과 효과음을 게임 코드 그대로 그려서 docs/promo/make/out/에 저장한다. 순서와 시각은 render.py times가 정한다.
// 쓰는 법: promo 서버(docs/promo/make/serve.mjs)를 켜고 브라우저 콘솔에서 (await import("/docs/app-demo/make/sound.js")).sound()
import { musicBus, scheduleNote } from "/components/music.ts";
import { schedule } from "/components/sound.ts";
import { notesBetween } from "/lib/music.ts";
const RATE = 48000, LAG = 0.02; // 게임의 schedule은 0.02초 뒤에 소리를 낸다
export async function sound() {
  const { total, sounds } = await (await fetch("/docs/app-demo/make/out/times.json")).json();
  const tape = () => new OfflineAudioContext(1, Math.ceil(total * RATE), RATE);
  const save = async (name, c) => (await fetch(`/save/audio/${name}.f32`, { method: "POST", body: (await c.startRendering()).getChannelData(0) })).status;
  const m = tape(), { into } = musicBus(m), e = tape();
  for (const n of notesBetween(0, total - 0.6)) scheduleNote(m, into, n, 0);
  for (const [at, name] of sounds) schedule(e, name, Math.max(0, at - LAG));
  return [total, await save("app-music", m), await save("app-effects", e)].join(" ");
}
