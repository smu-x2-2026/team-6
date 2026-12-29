import { gradeOf, isOver, microbe, type Game } from "@/lib/game";
import { Icon, Sprite, UNIT } from "./Sprite";

// 콜로니가 클수록 주변에 작은 콜로니가 늘어남
const DOTS = [[-20, -14, 2], [20, 15, 2], [-17, 17, 1], [19, -16, 1], [-24, 3, 1], [3, 22, 1]];
const BUGS = [[-26, -19], [27, -14], [-25, 13]];
const CX = 168, CY = 117;

export default function Scene({ game: g }: { game: Game }) {
  const me = microbe(g.me), over = isOver(g), win = over && g.hp > 0, grade = gradeOf(g);
  const sad = g.bug || g.full < 20 || g.hp < 2, big = g.size >= 60;
  const mood = win && grade === "S" ? "cool" : over && grade !== "A" ? "cry" : g.ouch ? "ouch" : sad ? "sad" : "happy"; // D 등급과 실패는 우는 모습
  const picture = big ? `${me.id}-${mood}` : `${me.id}-s${mood === "cry" ? "-cry" : mood === "happy" || mood === "cool" ? "" : "-sad"}`;
  return (
    <>
      <div className={`scene ${g.eat ? "eat" : ""}`}>
        <Sprite name={`wash-${g.bug ? "red" : win && grade !== "D" ? "cream" : "mint"}`} x={CX} y={120} />
        <Sprite name={`dish-${g.day ? me.medium : "none"}`} x={CX} y={CY} />
        {g.day > 0 && DOTS.slice(0, Math.min(6, Math.floor(g.size / 70))).map(([x, y, r], i) => <Sprite key={i} name={`${me.id}-dot${r}`} x={CX + x * UNIT} y={CY + y * UNIT} />)}
        {g.bug && BUGS.map(([x, y], i) => <Sprite key={i} name={`${g.bug!.id}-bad`} x={CX + x * UNIT} y={CY + y * UNIT} cls="bug" />)}
        <div className="body"><Sprite name={picture} x={CX} y={CY} label={`${me.name} 친구`} /></div>
        {g.eat && <><Sprite name="crumb" x={CX} y={CY + 6} cls="food" /><Sprite name="heart" x={CX + 54} y={CY - 54} cls="heartup" /></>}
        {win && grade !== "D" && <><Sprite name="spark" x={45} y={48} /><Sprite name="spark" x={291} y={186} /></>}
        {win && <Sprite name={`stamp-${grade}`} x={288} y={48} label={`${grade}등급 도장`} />}
      </div>
      <div className="tags">
        {g.bug && <span className="tag n-tagred"><Icon name="warn" /> 침입 {g.bug.name}</span>}
        <span className="tag n-tag">내 친구 {me.name}</span>
      </div>
    </>
  );
}
