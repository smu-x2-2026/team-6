// 조립한 미생물을 점(픽셀)으로 그리는 계산. 어디에 그릴지는 모르고, 점의 위치와 색만 알려 준다.
export const LOOK_W = 72;
export const LOOK_H = 64;
const DARK = "#22314D", WHITE = "#FFFEF7", RED = "#C4453C", BLUSH = "#E8637C", GOLD = "#F6D36F", BROWN = "#6B4A17";

export type PartKey = "body" | "color" | "eye" | "mouth" | "tail" | "hair" | "head" | "pat";
export type Look = Record<PartKey, number>;
export type Mood = "happy" | "sad" | "ouch" | "cool" | "cry" | "bad";
export type Put = (x: number, y: number, color: string) => void;

interface Color { name: string; base: string; light: string; shade: string; line: string; wash: string }
const COLORS: Color[] = [
  { name: "분홍", base: "#EDABBE", light: "#F9D3DE", shade: "#D57F9B", line: "#6B2A42", wash: "pink" },
  { name: "보라", base: "#B7A3EC", light: "#DACFFA", shade: "#8F76D2", line: "#33216A", wash: "violet" },
  { name: "파랑", base: "#9FB2F0", light: "#CBD6FB", shade: "#7488D6", line: "#26356F", wash: "blue" },
  { name: "초록", base: "#A5DDB8", light: "#D3F3DC", shade: "#6FB98C", line: "#1F5A45", wash: "mint" },
  { name: "노랑", base: "#F5DC8C", light: "#FDF1C4", shade: "#D9B14F", line: "#6B4A17", wash: "cream" },
  { name: "주황", base: "#F4B78A", light: "#FCDCC2", shade: "#D98B57", line: "#6E3518", wash: "peach" },
  { name: "하늘", base: "#A3DCEB", light: "#D3F2F9", shade: "#6BB4CC", line: "#1F4F69", wash: "blue" },
  { name: "회색", base: "#C3C8CE", light: "#E6E9EC", shade: "#959DA8", line: "#343C49", wash: "gray" },
  { name: "빨강", base: "#E98A86", light: "#F8C0BC", shade: "#C75C5C", line: "#64201F", wash: "rose" },
];

/** 점 (x, y)가 선분 a-b에서 r 안에 있는지 */
const near = (x: number, y: number, ax: number, ay: number, bx: number, by: number, r: number) => {
  const l = (bx - ax) ** 2 + (by - ay) ** 2;
  const t = l ? Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)) : 0;
  return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) <= r;
};
const ARC = [-160, -135, -110, -90, -70, -45, -20].map((a) => [36 + 13 * Math.cos((a * Math.PI) / 180), 47 + 15 * Math.sin((a * Math.PI) / 180)]);
interface Body { name: string; inside: (x: number, y: number) => boolean; face: [number, number]; gap: number; core: [number, number] }
const BODIES: Body[] = [
  { name: "막대", inside: (x, y) => near(x, y, 26, 34, 46, 34, 9.3), face: [36, 33], gap: 5, core: [49, 34] },
  { name: "동글", inside: (x, y) => near(x, y, 36, 34, 36, 34, 13.3), face: [36, 33], gap: 5, core: [43, 26] },
  { name: "쌍둥이", inside: (x, y) => near(x, y, 27, 34, 27, 34, 10.4) || near(x, y, 45, 34, 45, 34, 10.4), face: [27, 33], gap: 4, core: [46, 34] },
  { name: "굽은 막대", inside: (x, y) => ARC.slice(1).some((p, i) => near(x, y, ARC[i][0], ARC[i][1], p[0], p[1], 8.3)), face: [36, 32], gap: 4, core: [48, 44] },
  { name: "아기 달린", inside: (x, y) => ((x - 33) / 14) ** 2 + ((y - 36) / 12) ** 2 <= 1 || near(x, y, 47, 25, 47, 25, 6.3), face: [33, 36], gap: 5, core: [46, 26] },
  { name: "포자 머리", inside: (x, y) => near(x, y, 36, 28, 36, 28, 11.4) || near(x, y, 36, 38, 36, 46, 4.2) || near(x, y, 29, 48, 43, 48, 2.6), face: [36, 28], gap: 4, core: [36, 42] },
];
const TAILS = [
  { name: "없음", angles: [], length: 0 }, { name: "하나", angles: [180], length: 12 }, { name: "양쪽", angles: [180, 0], length: 11 },
  { name: "여러 개", angles: [180, 0, 140, 40, -150, -30], length: 9 }, { name: "긴 꼬리", angles: [180], length: 16 }, { name: "다발", angles: [160, 180, 200], length: 12 },
];

export const PARTS: { key: PartKey; name: string; options: string[] }[] = [
  { key: "body", name: "몸 모양", options: BODIES.map((b) => b.name) },
  { key: "color", name: "색", options: COLORS.map((c) => c.name) },
  { key: "eye", name: "눈", options: ["또렷", "동글", "웃는", "졸린", "외눈", "감은"] },
  { key: "mouth", name: "입", options: ["미소", "활짝", "고양이", "놀람", "송곳니", "덤덤"] },
  { key: "tail", name: "꼬리", options: TAILS.map((t) => t.name) },
  { key: "hair", name: "털", options: ["없음", "짧은 털", "긴 털"] },
  { key: "head", name: "머리", options: ["없음", "뿔", "더듬이", "왕관", "새싹", "리본"] },
  { key: "pat", name: "무늬", options: ["없음", "작은 점", "큰 점", "줄무늬", "밝은 배", "핵"] },
];
export const FIRST_LOOK: Look = { body: 0, color: 3, eye: 0, mouth: 0, tail: 3, hair: 0, head: 4, pat: 0 };
export const isLook = (v: unknown): v is Look =>
  typeof v === "object" && v !== null &&
  PARTS.every(({ key, options }) => { const n = (v as Look)[key]; return Number.isInteger(n) && n >= 0 && n < options.length; });
export const randomLook = (random: () => number) => Object.fromEntries(PARTS.map((p) => [p.key, Math.floor(random() * p.options.length)])) as Look;
export const describeLook = (look: Look) => PARTS.map((p) => `${p.name} ${p.options[look[p.key]]}`).join(", ");
export const faceOf = (look: Look) => BODIES[look.body].face;
export const washOf = (look: Look) => COLORS[look.color].wash;

/** 접시에 흩어진 작은 콜로니 */
export function drawDot(look: Look, size: number, put: Put) {
  const c = COLORS[look.color], m = (size - 1) / 2;
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const corner = (x === 0 || x === size - 1) && (y === 0 || y === size - 1);
      if (!corner) put(x, y, x === 0 || y === 0 || x === size - 1 || y === size - 1 ? c.line : x < m && y < m ? c.light : c.base);
    }
}

export function drawLook(look: Look, mood: Mood, out: Put) {
  const { base, light, shade, line } = COLORS[look.color];
  const { inside, face: [fx, fy], gap, core } = BODIES[look.body];
  const p: Put = (x, y, c) => out(Math.round(x), Math.round(y), c);
  const box = (x: number, y: number, w: number, h: number, c: string) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) p(x + i, y + j, c); };
  const dots = (list: number[][], x: number, y: number, c = DARK) => list.forEach(([i, j]) => p(x + i, y + j, c));
  const stamp = (rows: string[], x: number, y: number, colors: Record<string, string>) =>
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (colors[ch]) p(x + i, y + j, colors[ch]); }));
  const top = (x: number) => { for (let y = 0; y < LOOK_H; y++) if (inside(x, y)) return y; return fy; };

  // 꼬리: 몸 가장자리에서 시작해 물결치며 뻗는다
  const tail = TAILS[look.tail];
  tail.angles.forEach((a, n) => {
    const dx = Math.cos((a * Math.PI) / 180), dy = Math.sin((a * Math.PI) / 180);
    let r = 34;
    while (r > 0 && !inside(Math.round(36 + dx * r), Math.round(34 + dy * r))) r--;
    if (r <= 0) return;
    let before: [number, number] | null = null;
    for (let i = 0; i <= tail.length; i++) {
      const wave = i < 2 ? 0 : Math.round(Math.sin(i * 0.95 + n) * 1.7);
      const x = Math.round(36 + dx * (r + i) - dy * wave), y = Math.round(34 + dy * (r + i) + dx * wave);
      if (before) {
        const steps = Math.max(Math.abs(x - before[0]), Math.abs(y - before[1]), 1);
        for (let k = 0; k <= steps; k++) p(before[0] + ((x - before[0]) * k) / steps, before[1] + ((y - before[1]) * k) / steps, line);
      }
      before = [x, y];
    }
  });
  // 털
  if (look.hair)
    for (let x = 0; x < LOOK_W; x += 3)
      for (let y = 1; y < LOOK_H - 1; y++) {
        if (!inside(x, y)) continue;
        for (let i = 1; i <= look.hair * 2; i++) {
          if (!inside(x, y - 1)) p(x, y - i, shade);
          if (!inside(x, y + 1)) p(x, y + i, shade);
        }
      }
  // 몸과 무늬
  for (let y = 0; y < LOOK_H; y++)
    for (let x = 0; x < LOOK_W; x++) {
      if (!inside(x, y)) continue;
      if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) { p(x, y, line); continue; }
      let c = !inside(x - 1, y - 2) || !inside(x - 2, y - 1) ? light : !inside(x + 1, y + 3) || !inside(x + 2, y + 2) ? shade : base;
      const onFace = Math.abs(x - fx) <= gap + 4 && y >= fy - 4 && y <= fy + 7;
      if (c === base) {
        const row = Math.floor(y / 5);
        if (look.pat === 1 && !onFace && (x + row * 3) % 6 < 1 && y % 5 < 1) c = line;
        else if (look.pat === 2 && !onFace && (x + row * 4) % 8 < 3 && y % 5 < 3) c = shade;
        else if (look.pat === 3 && !onFace && (x - fx + 70) % 6 < 2) c = shade;
        else if (look.pat === 4 && ((x - fx) / 9) ** 2 + ((y - fy - 6) / 6) ** 2 <= 1) c = light;
      }
      p(x, y, c);
    }
  if (look.pat === 5)
    for (let y = -2; y <= 2; y++)
      for (let x = -3; x <= 3; x++)
        if ((x / 3.2) ** 2 + (y / 2.4) ** 2 <= 1 && inside(core[0] + x, core[1] + y))
          p(core[0] + x, core[1] + y, Math.abs(x) === 3 || Math.abs(y) === 2 ? line : WHITE);

  // 머리 장식
  const pair = (draw: (x: number, y: number, side: number) => void) => [-1, 1].forEach((s) => draw(fx + s * 5, top(fx + s * 5), s));
  if (look.head === 1) pair((x, y, s) => { box(x - 1, y - 2, 3, 3, line); box(x + (s > 0 ? 0 : -1), y - 4, 2, 2, line); p(x + s, y - 5, line); p(x, y - 1, "#FFF3C2"); p(x, y - 2, "#FFF3C2"); });
  if (look.head === 2) pair((x, y, s) => { p(x, y - 1, line); p(x, y - 2, line); p(x + s, y - 3, line); p(x + s, y - 4, line); box(x + s * 2 - 1, y - 7, 3, 3, line); p(x + s * 2, y - 6, GOLD); });
  if (look.head === 3) stamp(["o...o...o", "oo.oyo.oo", "oyoyyyoyo", "oyyyryyyo", "ooooooooo"], fx - 4, top(fx) - 4, { o: BROWN, y: GOLD, r: RED });
  if (look.head === 4) stamp([".oo...oo.", "oggo.oggo", "ogggoggo.", ".oooooo..", "....o....", "....o...."], fx - 4, top(fx) - 5, { o: "#1F5A45", g: "#6CC48B" });
  if (look.head === 5) stamp([".oo...oo.", "orro.orro", "orrrorrro", "orro.orro", ".oo...oo."], fx - 4, top(fx) - 3, { o: "#64201F", r: BLUSH });

  // 얼굴
  const ey = fy - 1, my = fy + 4, single = look.eye === 4;
  [-1, 1].forEach((s) => { for (let i = 0; i < 2; i++) { const x = fx + s * (gap + 2 + i); if (inside(x + s, fy + 3)) p(x, fy + 3, BLUSH); } });
  if (mood === "cool") {
    box(fx - gap - 3, ey - 2, 2 * gap + 7, 1, DARK);
    [fx - gap, fx + gap].forEach((x) => { box(x - 2, ey - 1, 5, 2, DARK); box(x - 1, ey + 1, 3, 1, DARK); box(x - 1, ey - 1, 2, 1, "#9CE4F5"); });
  } else
    (single && mood !== "cry" && mood !== "bad" ? [fx] : [fx - gap, fx + gap]).forEach((x, i) => {
      const s = i ? 1 : -1;
      if (mood === "ouch") dots([[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], x, ey);
      else if (mood === "cry") { dots([[s, -1], [0, 0], [-s, 0]], x, ey); box(x - 1, ey + 2, 2, 5, "#7FC4EE"); box(x - 1, ey + 2, 1, 3, "#D3F2F9"); }
      else if (mood === "bad") { dots([[s * 2, -2], [s, -1], [0, 0], [-s, 0]], x, ey - 1); box(x - 1, ey, 2, 2, DARK); }
      else if (look.eye === 1) { box(x - 1, ey - 1, 3, 3, DARK); p(x - 1, ey - 1, WHITE); }
      else if (look.eye === 2) dots([[-2, 1], [-1, 0], [0, -1], [1, 0], [2, 1]], x, ey);
      else if (look.eye === 3) { box(x - 1, ey, 4, 1, DARK); box(x, ey + 1, 2, 1, DARK); }
      else if (look.eye === 5) dots([[-2, 0], [-1, 1], [0, 1], [1, 1], [2, 0], [-2, 2], [2, 2]], x, ey - 1);
      else if (single) {
        for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const r = Math.hypot(a, b); if (r <= 3.3) p(x + a, ey - 1 + b, r > 2.5 ? DARK : WHITE); }
        box(x - 1, ey - 2, 3, 3, DARK); p(x - 1, ey - 2, WHITE);
      } else { box(x - 1, ey - 2, 2, 4, DARK); p(x - 1, ey - 2, WHITE); }
    });
  const open = () => { box(fx - 1, my - 1, 3, 4, DARK); box(fx - 2, my, 5, 2, DARK); box(fx - 1, my, 3, 2, RED); };
  if (mood === "cry") open();
  else if (mood === "sad" || mood === "ouch" || mood === "bad") dots([[-2, 1], [-1, 0], [0, 0], [1, 0], [2, 1]], fx, my);
  else if (look.mouth === 0) dots([[-2, 0], [-1, 1], [0, 1], [1, 1], [2, 0]], fx, my);
  else if (look.mouth === 1) { box(fx - 3, my - 1, 7, 1, DARK); box(fx - 2, my, 5, 1, DARK); box(fx - 1, my, 3, 2, RED); dots([[-2, 1], [2, 1], [-1, 2], [0, 2], [1, 2]], fx, my); }
  else if (look.mouth === 2) dots([[-3, 0], [-2, 1], [-1, 1], [0, 0], [1, 1], [2, 1], [3, 0]], fx, my);
  else if (look.mouth === 3) open();
  else if (look.mouth === 4) { box(fx - 3, my, 7, 1, DARK); dots([[-2, 1], [2, 1], [-2, 2], [2, 2]], fx, my, WHITE); }
  else box(fx - 2, my, 5, 1, DARK);
}
