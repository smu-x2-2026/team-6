import type { Look, Mood } from "@/lib/look";
import { LookCanvas } from "../MicrobeSprite";
import { Sprite } from "../Sprite";

export default function LookScene({ look, mood, medium = "NA", label }: { look: Look; mood: Mood; medium?: string; label: string }) {
  return (
    <div className="scene max-[799px]:sticky max-[799px]:top-0 max-[799px]:z-5 max-[799px]:bg-(--paper)">
      <Sprite name="wash-mint" x={168} y={120} />
      <Sprite name={`dish-${medium}`} x={168} y={117} />
      <div className="body"><LookCanvas look={look} mood={mood} unit={3} className="sp" style={{ left: 60, top: 15 }} label={label} /></div>
    </div>
  );
}
