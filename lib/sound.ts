// 어떤 순간에 어떤 효과음을 낼지 정한다. 소리를 실제로 만드는 일은 components/sound.ts가 한다.
import { gradeOf, isOver, type Game } from "./game.ts";
import { miniGrade } from "./minigame.ts";

/**
 * 게임에서 나는 모든 소리. swim부터 hop까지는 '나의 미생물 만나기'에서 미생물을 누를 때, pick은 집어 올릴 때 난다.
 * snip부터 put까지는 미니게임에서 난다(어느 때 어느 소리인지는 lib/minigame.ts). click은 다른 소리가 없는 버튼을 누를 때 난다.
 */
export const SOUNDS = ["feed", "clear", "cheer", "boo", "rattle", "swim", "spore", "snap", "splat", "wave", "bubble", "spray", "gulp", "hop", "pick", "snip", "draw", "whoosh", "up", "down", "right", "wrong", "put", "click"] as const;
export type Sound = (typeof SOUNDS)[number];

/** 배양기 화면이 뜰 때 내는 소리: 배양기가 덜덜 떨리는 소리 */
export const INCUBATE_SOUND: Sound = "rattle";
/** 다른 소리가 없는 버튼을 누를 때 내는 소리. 모든 버튼이 같다 */
export const CLICK_SOUND: Sound = "click";

/** 한 번의 조작으로 게임이 before에서 after로 바뀌었을 때 낼 소리. 밥을 먹었거나 침입자를 없앴을 때만 난다 */
export function soundFor(before: Game, after: Game): Sound | null {
  if (before.bug && !after.bug && !isOver(before)) return "clear";
  if (after.log.foods.length > before.log.foods.length && after.fed) return "feed";
  return null;
}

const cheerOrBoo = (grade: string): Sound => (grade === "S" || grade === "A" ? "cheer" : "boo");
/** 결과 화면에서 낼 소리: A등급 이상은 환호, D등급과 실패는 야유 */
export function resultSound(g: Game): Sound | null {
  return isOver(g) ? cheerOrBoo(gradeOf(g)) : null;
}
/** 미니게임 결과 화면에서 낼 소리: 본게임과 같다. avg는 단계 점수의 평균 */
export const miniResultSound = (avg: number): Sound => cheerOrBoo(miniGrade(avg));
