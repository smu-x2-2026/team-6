import sizes from "@/data/sprites.json";

export const UNIT = 3; // 도트 한 칸 = 3px
export const snap = (v: number) => Math.round(v / UNIT) * UNIT;
const SIZE = sizes as unknown as Record<string, [number, number]>;
export const spriteNames = Object.keys(SIZE);
export const spriteSize = (name: string): [number, number] => {
  const [w, h] = SIZE[name];
  return [w * UNIT, h * UNIT];
};
const look = (name: string) => {
  const [width, height] = spriteSize(name);
  return { width, height, backgroundImage: `url(/sprites/${name}.png)` };
};

/** 가운데 좌표(px)를 받아 도트 격자에 맞춰 놓는 그림 */
export function Sprite({ name, x, y, cls = "", label }: { name: string; x: number; y: number; cls?: string; label?: string }) {
  const [w, h] = spriteSize(name);
  return (
    <i
      className={`sp ${cls}`}
      style={{ ...look(name), left: snap(x - w / 2), top: snap(y - h / 2) }}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
    />
  );
}

export const Icon = ({ name }: { name: string }) => <i className="ic" style={look(name)} aria-hidden="true" />;
