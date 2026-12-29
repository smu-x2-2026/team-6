// 결과 공유: 결과 화면에서 친구에게 보낼 글을 만든다. 글과 주소는 data/share.json에 있다.
import data from "../data/share.json" with { type: "json" };
import { gradeOf, isOver, microbe, RULES, type Game } from "./game.ts";

export const SHARE = data;
export interface ShareMessage { title: string; text: string; url: string }

/** 끝난 판의 결과를 한두 줄로 적는다. 아직 끝나지 않은 판은 공유하지 않는다 */
export function shareMessage(g: Game): ShareMessage | null {
  if (!isOver(g)) return null;
  const alive = g.hp > 0;
  const fill = (s: string) =>
    s.replace("{name}", microbe(g.me).name).replace("{grade}", gradeOf(g)).replace("{size}", String(g.size)).replace("{day}", String(Math.min(g.day, RULES.days)));
  return { title: data.title, text: `${fill(alive ? data.win : data.fail)}${g.hard ? data.hard : ""}\n${data.invite}`, url: data.url };
}
/** 공유 기능이 없는 브라우저에서 복사해 줄 글: 글 아래에 주소를 붙인다 */
export const shareCopy = (m: ShareMessage) => `${m.text}\n${m.url}`;
