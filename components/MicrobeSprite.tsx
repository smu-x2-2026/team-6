"use client";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { microbe } from "@/lib/game";
import { drawDot, drawLook, LOOK_H, LOOK_W, type Look, type Mood } from "@/lib/look";
import { snap, Sprite, UNIT } from "./Sprite";

interface CanvasProps { look: Look; mood?: Mood; dot?: number; unit: number; crop?: [x: number, y: number, w: number, h: number]; className?: string; style?: CSSProperties; label?: string }

/** 조립한 미생물 그림. unit은 점 하나의 크기(px), crop은 보여 줄 부분 */
export function LookCanvas({ look, mood = "happy", dot, unit, crop, className, style, label }: CanvasProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [cx, cy, w, h] = dot ? [0, 0, dot, dot] : (crop ?? [0, 0, LOOK_W, LOOK_H]);
  useLayoutEffect(() => {
    const g = ref.current?.getContext("2d");
    if (!g) return;
    g.clearRect(0, 0, w, h);
    const put = (x: number, y: number, c: string) => { g.fillStyle = c; g.fillRect(x - cx, y - cy, 1, 1); };
    if (dot) drawDot(look, dot, put);
    else drawLook(look, mood, put);
  }, [look, mood, dot, cx, cy, w, h]);
  return (
    <canvas
      ref={ref} width={w} height={h} className={className} style={{ width: w * unit, height: h * unit, imageRendering: "pixelated", ...style }}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    />
  );
}

interface Props { id: string; kind: "big" | "small" | "dot1" | "dot2" | "bad"; mood?: Exclude<Mood, "bad">; x: number; y: number; cls?: string; label?: string }

/** 기본 미생물은 그림 파일로, 내가 만든 미생물은 조립한 모습으로 보여 준다 */
export function MicrobeSprite({ id, kind, mood = "happy", x, y, cls = "", label }: Props) {
  const { look } = microbe(id);
  if (!look) {
    const small = mood === "cry" ? "s-cry" : mood === "sad" || mood === "ouch" ? "s-sad" : "s";
    return <Sprite name={`${id}-${kind === "big" ? mood : kind === "small" ? small : kind}`} x={x} y={y} cls={cls} label={label} />;
  }
  if (kind === "dot1" || kind === "dot2") {
    const size = kind === "dot1" ? 4 : 6, half = (size * UNIT) / 2;
    return <LookCanvas look={look} dot={size} unit={UNIT} className={`sp ${cls}`} style={{ left: snap(x - half), top: snap(y - half) }} />;
  }
  const unit = kind === "big" ? UNIT : 2;
  return <LookCanvas look={look} mood={kind === "bad" ? "bad" : mood} unit={unit} className={`sp ${cls}`} style={{ left: x - 36 * unit, top: y - 34 * unit }} label={label} />;
}
