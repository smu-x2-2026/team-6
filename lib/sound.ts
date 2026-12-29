// 어떤 순간에 어떤 효과음을 낼지 정한다. 소리를 실제로 만드는 일은 components/sound.ts가 한다.
import { gradeOf, isOver, type Game } from "./game.ts";

export type Sound = "feed" | "clear" | "cheer" | "boo" | "rattle";

/** 배양기 화면이 뜰 때 내는 소리: 배양기가 덜덜 떨리는 소리 */
export const INCUBATE_SOUND: Sound = "rattle";

/** 한 번의 조작으로 게임이 before에서 after로 바뀌었을 때 낼 소리. 밥을 먹었거나 침입자를 없앴을 때만 난다 */
export function soundFor(before: Game, after: Game): Sound | null {
  if (before.bug && !after.bug && !isOver(before)) return "clear";
  if (after.log.foods.length > before.log.foods.length && after.fed) return "feed";
  return null;
}

/** 결과 화면에서 낼 소리: A등급 이상은 환호, D등급과 실패는 야유 */
export function resultSound(g: Game): Sound | null {
  if (!isOver(g)) return null;
  const grade = gradeOf(g);
  return grade === "S" || grade === "A" ? "cheer" : "boo";
}
