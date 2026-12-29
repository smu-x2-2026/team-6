// 나의 미생물 만나기의 꾸미기: 장갑, 손가락 모자, 배경을 도트로 그린다. 고를 수 있는 것과 색은 data/decor.json에 있다.
// 화면과 따로 검사할 수 있도록 그림은 숫자 배열(Pic)에만 그린다. 화면에 옮기는 일은 components/meet가 한다.
import data from "../data/decor.json" with { type: "json" };

import { cloud, colorAt, dice, disc, dither, dot, fade, outline, pic, pine, rect, solid, sparkle, type Pic } from "./pixel.ts";
import { SCENES } from "./scenes.ts";
export { colorAt, pic, type Pic };

export const DECOR = data;
/** 사용자가 고른 것: 손 스킨과 배경 */
export interface Decor { hand: string; wall: string }
/** 장면에 그릴 것: 손의 겉모습, 손가락 모자, 배경 */
export interface Outfit { glove: string; hat: string; wall: string }
export type Kind = keyof Decor;
export type View = "wide" | "tall";

interface Colors { base: string; light: string; shade: string; tip: string; line: string; crease: string }
interface Cuff { h: number; color: string; rib: number; ribColor?: string; trim?: string; line?: string; long?: boolean }
interface Glove { id: string; shadow?: string; texture?: string; merge?: boolean; colors?: Colors; cuff?: Cuff; drop?: { base: string; light: string; line: string }; chill?: string }
export interface Item { id: string; name: string; free?: boolean; plain?: boolean; glove?: string; hat?: string; paper?: string; line?: string }
const LISTS: Record<Kind, Item[]> = { hand: data.hands, wall: data.walls };
export const itemsOf = (kind: Kind): Item[] => LISTS[kind];
const find = (kind: Kind, id: unknown) => LISTS[kind].find((x) => x.id === id);

/** 저장된 값을 다시 읽는다. 모르는 값은 처음 값으로 바꾼다 */
export function restoreDecor(saved: unknown): Decor {
  const s = (saved && typeof saved === "object" ? saved : {}) as Record<string, unknown>, d = data.default;
  return { hand: find("hand", s.hand)?.id ?? d.hand, wall: find("wall", s.wall)?.id ?? d.wall };
}
/** 고른 것을 장면에 그릴 것으로 바꾼다 */
export function outfitOf(d: Decor): Outfit {
  const hand = find("hand", d.hand);
  return { glove: hand?.glove ?? "none", hat: hand?.hat ?? "none", wall: d.wall };
}
/** 미생물 발밑 그림자의 색: 장갑을 끼면 장갑 색에 맞춘다 */
export const shadowOf = (glove: string): string => (data.gloves as Glove[]).find((g) => g.id === glove)?.shadow ?? data.hand.shadow;
/** 밝고 잔잔한 배경(모눈종이)인지. 아니면 제목에 흰 이름표를 깐다 */
export const plainWall = (id: string) => find("wall", id)?.plain === true;

/* ---- 잠금: 손은 도감에 등록한 종 수만큼, 배경은 끝낸 도전 과제 수만큼 차례로 열린다 ---- */
/** 지금까지 채운 것: dex는 도감에 등록한 종 수, tasks는 도전 과제를 끝낸 횟수 */
export interface Earned { dex: number; tasks: number }
/** 시연용: 전부 열린 상태 */
export const ALL_OPEN: Earned = { dex: Infinity, tasks: Infinity };
/** 도감 기록과 도전 과제 기록에서 채운 수를 센다. base는 기본 미생물의 id */
export function countEarned(records: readonly { me: string; grade: string }[], base: readonly string[], done: Record<string, string>): Earned {
  return { dex: base.filter((id) => records.some((r) => r.me === id && r.grade !== "실패")).length, tasks: Object.keys(done).length };
}
/** 이것을 열려면 채워야 하는 수. 처음부터 열린 것은 0, 없는 것은 Infinity */
export function needOf(kind: Kind, id: string): number {
  let n = 0;
  for (const x of LISTS[kind]) { if (!x.free) n++; if (x.id === id) return x.free ? 0 : n; }
  return Infinity;
}
const have = (kind: Kind, e: Earned) => (kind === "hand" ? e.dex : e.tasks);
export const isOpen = (kind: Kind, id: string, e: Earned) => needOf(kind, id) <= have(kind, e);
/** 고른 것이 잠겨 있으면(도감을 지웠을 때 등) 처음 것으로 보여 준다. 저장된 값은 그대로 둔다 */
export const usable = (d: Decor, e: Earned): Decor => ({ hand: isOpen("hand", d.hand, e) ? d.hand : data.default.hand, wall: isOpen("wall", d.wall, e) ? d.wall : data.default.wall });
/** 이 수를 채웠을 때 열리는 것의 이름. 없으면 null */
export const openedAt = (kind: Kind, n: number): string | null => LISTS[kind].find((x) => !x.free && needOf(kind, x.id) === n)?.name ?? null;
/** 방금 새로 열린 것의 이름 */
export function newlyOpen(before: Earned, after: Earned): Record<Kind, string[]> {
  const of = (kind: Kind) => LISTS[kind].filter((x) => !isOpen(kind, x.id, before) && isOpen(kind, x.id, after)).map((x) => x.name);
  return { hand: of("hand"), wall: of("wall") };
}

/* ---- 장갑: 큰 손 그림의 살색을 장갑 색으로 바꾸고, 무늬와 장갑 목을 더한다 ---- */
/** 손 그림(p)에 장갑을 끼운다. p를 바로 고친다. 맨손이면 그대로 둔다 */
export function dressHand(p: Pic, gloveId: string, view: View): Pic {
  const G = (data.gloves as Glove[]).find((g) => g.id === gloveId);
  if (!G) return p;
  const V = data.hand[view], skin = data.hand.skin as Colors, C = G.colors ?? skin, cuff = G.cuff;
  const keys = Object.keys(skin) as (keyof Colors)[];
  // 장갑 목이 시작하는 줄과 끝나는 줄. 장갑 목이 없으면(살색만 바뀌는 스킨) 팔 끝까지 칠한다
  const cuffY = !cuff ? p.h : cuff.long ? p.h - cuff.h : V.cuff, end = cuff ? cuffY + cuff.h : p.h;
  const kind = (x: number, y: number): keyof Colors | null => { const c = colorAt(p, x, y); return c === null ? null : (keys.find((k) => skin[k] === c) ?? "base"); };
  // 1. 살색 → 장갑 색
  const kinds: (keyof Colors | null)[] = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) kinds.push(kind(x, y));
  const K = (x: number, y: number) => (x < 0 || y < 0 || x >= p.w || y >= p.h ? null : kinds[y * p.w + x]);
  const paint = () => { for (let y = 0; y < Math.min(end, p.h); y++) for (let x = 0; x < p.w; x++) { const k = K(x, y); if (k) dot(p, x, y, C[k]); } };
  if (G.merge) {
    // 벙어리장갑: 네 손가락 사이를 메워 한 덩어리로 만든다
    const [fx0, fx1] = V.fingers, top: number[] = [];
    for (let x = fx0; x <= fx1; x++) { let y = 0; while (y < p.h && !K(x, y)) y++; top.push(y); }
    const hull: number[] = []; // 볼록하게 감싼 선
    for (let i = 0; i < top.length; i++) {
      while (hull.length >= 2) {
        const a = hull[hull.length - 2], b = hull[hull.length - 1];
        if ((b - a) * (top[i] - top[a]) - (top[b] - top[a]) * (i - a) <= 0) hull.pop(); else break;
      }
      hull.push(i);
    }
    for (let k = 0; k + 1 < hull.length; k++) {
      const a = hull[k], b = hull[k + 1];
      for (let i = a; i <= b; i++) { const y0 = Math.round(top[a] + ((top[b] - top[a]) * (i - a)) / (b - a)); for (let y = y0; y < top[i]; y++) kinds[y * p.w + fx0 + i] = "base"; }
    }
    // 안쪽 선과 그늘을 지우고, 가장자리에만 선과 그늘을 다시 넣는다
    for (let y = 0; y < cuffY; y++) for (let x = 0; x < p.w; x++) if (K(x, y)) kinds[y * p.w + x] = "base";
    for (let y = 0; y < cuffY; y++) for (let x = 0; x < p.w; x++) {
      if (!K(x, y)) continue;
      const edge = !K(x - 1, y) || !K(x + 1, y) || !K(x, y - 1) || (!K(x, y + 1) && y + 1 < p.h);
      const low = !K(x + 2, y) || !K(x + 3, y) || !K(x + 1, y + 2), high = !K(x - 2, y) || !K(x, y - 2);
      kinds[y * p.w + x] = edge ? "line" : low && ((x + y) % 2 === 0 || !K(x + 2, y)) ? "shade" : high ? "light" : "base";
    }
  }
  paint();
  // 2. 무늬
  const base = (x: number, y: number) => K(x, y) === "base" && y < cuffY;
  const [px0, py0, px1, py1] = V.palm;
  if (G.texture === "knit") { for (let y = 0; y < cuffY; y++) for (let x = 0; x < p.w; x++) if (base(x, y) && y % 2 === 0 && (x + y) % 4 === 0) dot(p, x, y, C.shade); }
  if (G.texture === "fuzz") { const r = dice(7); for (let y = 0; y < cuffY; y++) for (let x = 0; x < p.w; x++) { const n = r(); if (base(x, y)) { if (n < 0.07) dot(p, x, y, C.shade); else if (n > 0.95) dot(p, x, y, C.light); } } }
  if (G.texture === "grip") { for (let y = py0; y <= py1; y += 3) for (let x = px0 + ((y - py0) % 2 ? 2 : 0); x <= px1; x += 4) if (base(x, y) && base(x + 2, y) && base(x - 2, y)) dot(p, x, y, C.shade); }
  if (G.texture === "sweat" && G.drop) sweat(p, K, G.drop, V.cuff);
  if (G.texture === "chill" && G.chill) shiver(p, K, G.chill, V.cuff);
  if (!cuff) return p;
  // 3. 장갑 목: 팔을 가로지르는 띠. 팔보다 한 칸씩 넓다
  for (let y = cuffY; y < Math.min(end, p.h); y++) {
    let x0 = 0, x1 = p.w - 1;
    while (x0 < p.w && !K(x0, y)) x0++;
    while (x1 >= 0 && !K(x1, y)) x1--;
    if (x0 > x1) continue;
    const j = y - cuffY, last = j === cuff.h - 1 && !cuff.long, line = cuff.line ?? C.line;
    for (let x = x0 - 1; x <= x1 + 1; x++) {
      const rim = x === x0 - 1 || x === x1 + 1 || j === 0 || last;
      const rib = cuff.rib > 0 && (x - x0) % cuff.rib === cuff.rib - 1;
      dot(p, x, y, rim ? line : cuff.trim && j === cuff.h - 2 ? cuff.trim : rib ? (cuff.ribColor ?? C.shade) : cuff.color);
    }
  }
  return p;
}

type At = (x: number, y: number) => keyof Colors | null;
/** 손 그림에서 가장 위 줄, 그리고 한 줄의 왼쪽 끝과 오른쪽 끝 */
function edges(p: Pic, K: At) {
  let top = 0;
  while (top < p.h && !Array.from({ length: p.w }, (_, x) => K(x, top)).some(Boolean)) top++;
  const span = (y: number): [number, number] | null => { let a = 0, b = p.w - 1; while (a < p.w && !K(a, y)) a++; while (b >= 0 && !K(b, y)) b--; return a <= b ? [a, b] : null; };
  return { top, span };
}
const DROP = ["   e   ", "  eDe  ", "  eDe  ", " eDDDe ", "eDSDDDe", "eDSDDDe", "eDDSDDe", " eDDDe ", "  eee  "];
/** 땀 나는 손: 손 위에만 땀방울이 맺힌다. 손 바깥에는 그리지 않는다 */
function sweat(p: Pic, K: At, c: { base: string; light: string; line: string }, wrist: number) {
  const put = (x0: number, y0: number) => DROP.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== " ") dot(p, x0 + i, y0 + j, ch === "e" ? c.line : ch === "S" ? c.light : c.base); }));
  const r = dice(11), placed: [number, number][] = [], inside = (x: number, y: number) => { const k = K(x, y); return k !== null && k !== "line"; };
  let area = 0;
  for (let y = 0; y < wrist; y++) for (let x = 0; x < p.w; x++) if (K(x, y)) area++;
  const want = Math.max(4, Math.round(area / 1400));
  for (let tries = 0; tries < 900 && placed.length < want; tries++) {
    const x = Math.floor(r() * (p.w - 9)), y = Math.floor(r() * (wrist - 11));
    if (![[0, 0], [6, 0], [0, 8], [6, 8], [-2, 4], [8, 4], [3, -2], [3, 10]].every(([i, j]) => inside(x + i, y + j))) continue;
    if (placed.some(([a, b]) => Math.hypot(a - x, b - y) < 17)) continue;
    placed.push([x, y]); put(x, y);
  }
}
/** 빨개진 손: 손 양옆에 덜덜 떠는 선 */
function shiver(p: Pic, K: At, c: string, wrist: number) {
  const { top, span } = edges(p, K);
  // 두 칸 굵기의 지그재그 한 줄
  const zig = (x: number, y: number) => {
    for (let j = -1; j < 13; j++) for (let i = -1; i < 5; i++) if (K(x + i, y + j)) return; // 손에 겹치면 그리지 않는다
    for (let j = 0; j < 12; j++) rect(p, x + [0, 1, 2, 1][j % 4], y + j, 2, 1, c);
  };
  for (const dy of [14, 40, 70]) {
    const y = top + dy, s = y + 12 < wrist ? span(y + 6) : null;
    if (!s) continue;
    if (s[0] - 9 >= 1) zig(s[0] - 9, y);
    if (s[1] + 9 < p.w) zig(s[1] + 6, y);
  }
}

/* ---- 손가락 모자. w = 손가락의 폭. 돌려주는 ax, ay는 손가락 끝의 맨 위 가운데에 맞추는 자리 ----
   손가락에 '씌운' 것처럼 보이게: 테가 손가락을 감싸는 곡선이고, 손가락이 기운 만큼 테도 기울고, 테 아래에 그림자가 진다 */
const TILT = 0.13; // 검지가 기운 정도: 오른쪽으로 한 칸 갈 때 테가 올라가는 높이
export function drawHat(id: string, w: number): { pic: Pic; ax: number; ay: number } | null {
  if (!data.hats.some((h) => h.id === id)) return null;
  const santa = id === "santa", half = w / 2 + 1, bend = Math.max(1.5, w * 0.13);
  const bh = santa ? Math.max(4, Math.round(w * 0.24)) : Math.max(2, Math.round(w * 0.1)); // 테의 두께
  const deep = w * (santa ? 0.62 : 0.54); // 손가락 끝에서 테까지의 깊이
  const p = pic(Math.ceil(w * (santa ? 2.3 : 1.5)) + 6, Math.ceil(w * (santa ? 2.1 : 2.2)) + 6);
  const cx = Math.round(w * 0.65) + 3, yb = Math.round(p.h - 3 - bh - bend - w * 0.1), ay = Math.round(yb - deep);
  /** 테의 가운데 줄: 가운데가 처지고, 손가락이 기운 만큼 기운다 */
  const band = (x: number) => yb + bend * Math.sqrt(Math.max(0, 1 - 0.75 * ((x - cx) / (half + 1)) ** 2)) - (x - cx) * TILT;
  if (santa) {
    const RED = "#E4635F", RED_S = "#C64A50", RED_L = "#F08A82", r1 = Math.max(2, w * 0.13);
    // 손가락을 감싸고 올라가다가 오른쪽으로 접혀 내려오는 천: 점점 작아지는 원을 길을 따라 겹쳐 그린다
    const at = (t: number): [number, number] => {
      const k = [(1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3];
      return [cx + w * (k[1] * -0.12 + k[2] * 0.62 + k[3] * 0.98), yb - w * (k[1] * 1.3 + k[2] * 1.75 + k[3] * 0.62)];
    };
    for (let t = 0; t <= 1; t += 0.5 / w) {
      const [x0, y0] = at(t), r = half * (1 - t) ** 0.85 + r1 * 0.75;
      for (let y = Math.floor(y0 - r); y <= y0 + r; y++) for (let x = Math.floor(x0 - r); x <= x0 + r; x++) {
        const u = (x - x0) / r, v = (y - y0) / r;
        if (u * u + v * v > 1 || y > band(x)) continue;
        const lit = -u * 0.75 - v * 0.65;
        dot(p, x, y, lit < -0.42 ? RED_S : lit > 0.72 ? RED_L : RED);
      }
    }
    // 접힌 주름
    for (const [t, len] of [[0.34, 0.5], [0.5, 0.42]]) { const [x0, y0] = at(t); for (let k = 0; k < w * len * 0.5; k++) dot(p, x0 + k * 0.9 - w * 0.04, y0 + k * 0.7, RED_S); }
    const [ex, ey] = at(1), R = Math.max(2, w * 0.15);
    disc(p, ex, ey + R * 0.6, R, "#FFFEF7");
    for (let a = 0; a < 30; a++) { const q = (a / 30) * 6.283; if (Math.cos(q) + Math.sin(q) > 0.7) dot(p, ex + Math.cos(q) * (R - 0.8), ey + R * 0.6 + Math.sin(q) * (R - 0.8), "#E3DED0"); }
  } else {
    // 고깔: 테와 같은 곡선으로 휜 줄무늬. 손가락 끝의 둥근 모양보다 좁아지지 않는다
    const A = "#F6D36F", B = "#8FD3C0", A_S = "#DDB653", B_S = "#74B9A7", ch = w * 1.45, stripe = Math.max(2, w / 6);
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
      const up = band(x) - y; // 테에서 올라온 높이
      const mid = cx - up * TILT, t = up / ch;
      if (up < 0 || t > 1) continue;
      const tip = (yb - y) / deep, round = tip < 1 ? (w / 2 + 0.5) * Math.sqrt(1 - Math.max(0, tip) ** 2.6) : 0;
      if (Math.abs(x - mid) > Math.max(half * (1 - t) + 0.4, round)) continue;
      const right = x - mid > half * (1 - t) * 0.4;
      dot(p, x, y, Math.floor((up + (x - mid) * 0.5) / stripe + 20) % 2 ? (right ? B_S : B) : right ? A_S : A);
    }
    const R = Math.max(2, w * 0.12);
    disc(p, cx - ch * TILT, yb - ch - R * 0.2, R, "#F59DB0");
    dot(p, cx - ch * TILT - R * 0.4, yb - ch - R * 0.6, "#FFD3E2");
  }
  // 테: 손가락을 감싸는 띠
  const x0 = Math.round(cx - half - (santa ? 1 : 0)), x1 = Math.round(cx + half + (santa ? 1 : 0));
  for (let x = x0; x <= x1; x++) {
    const end = Math.min(x - x0, x1 - x), top = Math.round(band(x) - bh / 2) + (santa && end < 1 ? 1 : 0), low = Math.round(band(x) + bh / 2) - (santa && end < 1 ? 1 : 0);
    const puff = santa && Math.floor((x - x0) / 2) % 2 === 0 && end > 0 ? 1 : 0; // 털이 몽글몽글한 가장자리
    for (let y = top - puff; y < low + (santa ? 1 - puff : 0); y++) dot(p, x, y, santa ? (y >= low - 1 || (x > cx + half * 0.55 && (x + y) % 2 === 0) ? "#E3DED0" : "#FFFEF7") : x > cx + half * 0.45 ? "#E07F96" : "#F59DB0");
  }
  outline(p);
  // 테 아래로 손가락에 지는 그림자. 손가락 안쪽에만 넣는다
  const skin = data.hand.skin;
  for (let x = Math.ceil(cx - w / 2) + 2; x <= cx + w / 2 - 2; x++) {
    let y = Math.round(band(x)); while (y < p.h && solid(p, x, y)) y++;
    dot(p, x, y, skin.crease); dot(p, x, y + 1, (x + y) % 2 ? skin.crease : skin.shade);
  }
  return { pic: p, ax: cx - Math.round(deep * TILT), ay };
}

/* ---- 배경. 화면 크기가 달라도 맞게 그려지도록 길이는 화면의 짧은 쪽(m)에 맞춘다 ---- */
const WALLS: Record<string, (p: Pic, r: () => number, m: number, wide: boolean) => void> = {
  // 분홍 모눈: 기본 모눈종이와 같은 칸(8도트)에 색만 분홍
  pinkgrid(p) {
    const w = find("wall", "pinkgrid");
    for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) dot(p, x, y, x % 8 === 7 || y % 8 === 7 ? (w?.line ?? "#F7D9E2") : (w?.paper ?? "#FDF2F5"));
  },
  // 맑은 하늘: 뭉게구름과 맨 아래의 풀밭
  sky(p, r, m) {
    fade(p, ["#8EC3EE", "#A8D3F4", "#C5E4F9", "#DDF0FB"]);
    const n = 4 + Math.round(p.w / 50);
    for (let k = 0; k < n; k++) cloud(p, ((k + 0.5 + (r() - 0.5) * 0.7) / n) * p.w, p.h * (0.1 + r() * 0.55), m * (0.2 + r() * 0.22), "#FFFFFF", "#D9ECF8");
    const g = Math.max(3, Math.round(m / 22));
    rect(p, 0, p.h - g, p.w, g, "#A8D88A");
    for (let x = 0; x < p.w; x++) { if (r() < 0.45) dot(p, x, p.h - g - 1, "#A8D88A"); if (r() < 0.3) dot(p, x, p.h - g + 1 + Math.floor(r() * (g - 1)), "#8BC774"); }
  },
  // 언덕: 큰 구름 앞에 겹쳐진 풀 언덕과 작은 나무
  hill(p, r, m) {
    fade(p, ["#9CCBF2", "#B9DCF6", "#D6EDFA"], 0, p.h * 0.7);
    for (let k = 0; k < 5; k++) cloud(p, p.w * (0.08 + k * 0.22 + r() * 0.06), p.h * (0.5 - (k % 2) * 0.07), m * (0.42 + r() * 0.2), "#FFFFFF", "#DCEEFA");
    const far = (x: number) => p.h * 0.6 + Math.sin(x / (m * 0.21) + 1) * m * 0.03, mid = (x: number) => p.h * 0.6 + ((x - p.w * 0.42) / (p.w * 0.62)) ** 2 * p.h * 0.34, front = (x: number) => p.h * 0.86 + Math.sin(x / (m * 0.3)) * m * 0.03;
    for (let x = 0; x < p.w; x++) for (let y = Math.round(far(x)); y < p.h; y++) dot(p, x, y, "#9CCFC0");
    for (let k = 0; k < Math.round(p.w / 26); k++) { const x = Math.round(r() * p.w); pine(p, x, Math.round(far(x)) + 1, m * (0.06 + r() * 0.03), "#6FA898"); }
    for (let x = 0; x < p.w; x++) for (let y = Math.round(mid(x)); y < p.h; y++) dot(p, x, y, y - mid(x) < 2 ? "#CDEBA0" : (x * 7 + y * 13) % 29 === 0 ? "#A9D67E" : "#BFE391");
    for (let k = 0; k < Math.round(p.w / 40) + 1; k++) { const x = Math.round(p.w * (0.2 + r() * 0.5)); pine(p, x, Math.round(mid(x)) + 2, m * (0.08 + r() * 0.04), "#5FA08A"); }
    for (let x = 0; x < p.w; x++) for (let y = Math.round(front(x)); y < p.h; y++) dot(p, x, y, y - front(x) < 2 ? "#B9E08C" : (x * 5 + y * 11) % 23 === 0 ? "#93C56E" : "#A9D67E");
    for (let k = 0; k < p.w / 9; k++) dot(p, r() * p.w, p.h * (0.9 + r() * 0.1), r() < 0.5 ? "#FFFEF7" : "#F6D36F");
  },
  // 밤하늘: 남색에서 분홍으로 바뀌는 하늘, 별, 연보라 구름
  night(p, r, m) {
    fade(p, ["#2B3478", "#3B3C92", "#5A49AE", "#8460C8", "#B585D6", "#E3A6DA", "#F7C6DE"]);
    for (let k = 0; k < (p.w * p.h) / 240; k++) { const x = Math.round(r() * p.w), y = Math.round(r() * p.h * 0.62); if (k % 7 === 0) sparkle(p, x, y, 1, "#FFFFFF"); else dot(p, x, y, r() < 0.3 ? "#FFE9A8" : "#FFFFFF"); }
    for (let k = 0; k < 4; k++) cloud(p, p.w * (0.12 + k * 0.27 + r() * 0.08), p.h * (0.3 + ((k * 2) % 3) * 0.14 + r() * 0.04), m * (0.24 + r() * 0.16), "#E7D6F7", "#C3A9E8");
  },
  // 분홍 반짝이
  pink(p, r, m) {
    fade(p, ["#FDEDF2", "#FBDDE7", "#F9CADA"]);
    for (let k = 0; k < (p.w * p.h) / 520; k++) { const x = Math.round(r() * p.w), y = Math.round(r() * p.h), n = r(); if (n < 0.5) dot(p, x, y, "#FFFFFF"); else sparkle(p, x, y, n < 0.85 ? 1 : Math.max(2, Math.round(m / 55)), "#FFFFFF"); }
  },
  // 무지개: 하늘을 가로지르는 여섯 빛깔 띠와 구름
  rainbow(p, r, m) {
    fade(p, ["#BDEAF9", "#CDF0FB", "#DDF5FC"]);
    const colors = ["#F9A8C8", "#FBC4A0", "#FBE9A0", "#B6E8B0", "#A6D4F6", "#C9B6F0"], t = Math.max(2, Math.round(m / 42));
    const mid = (x: number) => p.h * 0.2 + Math.sin((x / p.w) * Math.PI * 1.25 + 0.5) * p.h * 0.09 + (x / p.w) * p.h * 0.16;
    for (let x = 0; x < p.w; x++) colors.forEach((c, k) => rect(p, x, Math.round(mid(x)) + (k - 3) * t, 1, t, c));
    for (let k = 0; k < p.w / 14; k++) { const x = Math.round(r() * p.w); dot(p, x, Math.round(mid(x) + (r() - 0.5) * 5 * t), "#FFFFFF"); }
    cloud(p, p.w * 0.04, mid(0) + 4 * t, m * 0.34, "#FFFFFF", "#DDEFF9");
    cloud(p, p.w * 0.97, mid(p.w) + 4 * t, m * 0.38, "#FFFFFF", "#DDEFF9");
    for (let k = 0; k < 4; k++) cloud(p, p.w * (0.1 + k * 0.28 + r() * 0.08), p.h * (0.62 + (k % 2) * 0.2 + r() * 0.06), m * (0.22 + r() * 0.2), "#FFFFFF", "#DDEFF9");
    for (let k = 0; k < (p.w * p.h) / 1800; k++) sparkle(p, Math.round(r() * p.w), Math.round(r() * p.h), 1, "#FFFFFF");
  },
  // 바닷속: 물결 줄, 공기방울, 해초와 산호, 작은 물고기 떼
  sea(p, r, m, wide) {
    fade(p, ["#A5E9F2", "#86D6EF", "#6CBDEB", "#5E9FE2", "#6A8BDC"]);
    for (let k = 0; k < (p.w * p.h) / 520; k++) { const y = Math.round(r() * p.h), x = Math.round(r() * p.w), len = Math.round(m * (0.04 + r() * 0.1)); rect(p, x, y, len, 1, y < p.h * 0.55 ? "#C5F1F8" : "#7FB4EC"); }
    for (let k = 0; k < 5 + p.w / 40; k++) {
      const x = r() * p.w, y = p.h * (0.1 + r() * 0.75), R = Math.max(2, Math.round(m * (0.015 + r() * 0.02))), n = Math.ceil(R * 7);
      for (let a = 0; a < n; a++) dot(p, x + Math.cos((a / n) * 6.283) * R, y + Math.sin((a / n) * 6.283) * R, "#E9FBFD");
      dot(p, x - R * 0.4, y - R * 0.4, "#FFFFFF");
    }
    const fx = p.w * (wide ? 0.16 : 0.78), fy = p.h * (wide ? 0.2 : 0.14);
    for (let k = 0; k < 6; k++) { const x = Math.round(fx + (k % 3) * m * 0.07 + r() * 3), y = Math.round(fy + Math.floor(k / 3) * m * 0.05 + r() * 3); rect(p, x, y, 4, 2, "#F7B56E"); dot(p, x - 1, y - 1, "#F7B56E"); dot(p, x - 1, y + 2, "#F7B56E"); dot(p, x + 3, y, "#7A5230"); }
    const weed = (x0: number, h: number, c: string, ph: number) => { for (let j = 0; j < h; j++) rect(p, Math.round(x0 + Math.sin(j / (m * 0.035) + ph) * m * 0.018), p.h - 1 - j, j > h - 3 ? 1 : Math.max(2, Math.round(m / 60)), 1, c); };
    for (const side of [0, 1]) for (let k = 0; k < 5; k++) weed(side ? p.w - 2 - k * m * 0.045 - r() * 3 : 1 + k * m * 0.045 + r() * 3, m * (0.14 + r() * 0.2), k % 2 ? "#3C8F7E" : "#4FAE93", r() * 6);
    for (const [bx, c] of [[p.w * 0.2, "#F29BB0"], [p.w * 0.82, "#C9A0EE"]] as [number, string][]) for (let k = -2; k <= 2; k++) { const h = Math.round(m * (0.07 - Math.abs(k) * 0.015)); rect(p, Math.round(bx + k * 3), p.h - h, 2, h, c); dot(p, bx + k * 3 + (k < 0 ? -1 : 2), p.h - h + 1, c); }
  },
  // 눈 오는 숲: 눈밭, 눈 얹힌 나무, 눈사람
  snow(p, r, m, wide) {
    fade(p, ["#BFCBD2", "#D2DBDF", "#E4EAEB"], 0, p.h * 0.7);
    const ground = (x: number) => p.h * 0.62 + Math.sin(x / (m * 0.25) + 2) * m * 0.02;
    for (let k = 0; k < p.w / 9; k++) { const x = Math.round(r() * p.w); pine(p, x, Math.round(ground(x)) + 1, m * (0.1 + r() * 0.06), "#A7BBB6"); }
    for (let x = 0; x < p.w; x++) for (let y = Math.round(ground(x)); y < p.h; y++) dot(p, x, y, y - ground(x) < 1 ? "#FFFFFF" : (x * 3 + y * 7) % 31 === 0 || (y > p.h * 0.85 && dither(x, y) < 0.25) ? "#DCE5E6" : "#F5F8F7");
    for (const [at, size] of [[0.04, 0.3], [wide ? 0.27 : 0.2, 0.2], [0.93, 0.32], [0.78, 0.22]]) { const x = Math.round(p.w * at); pine(p, x, Math.round(ground(x) + m * 0.1 * (size > 0.25 ? 1 : 0.4)), m * size, "#5E8577", "#FFFFFF"); }
    // 눈사람
    const sx = Math.round(p.w * (wide ? 0.15 : 0.84)), sy = Math.round(ground(sx) + m * 0.07), R = Math.max(3, Math.round(m * 0.035));
    disc(p, sx, sy - R, R + 1, "#FFFFFF"); disc(p, sx, sy - 2 * R - R * 0.9, R * 0.8, "#FFFFFF");
    for (let a = 0; a < 40; a++) { const t = (a / 40) * 6.283; if (Math.cos(t) > 0.2 || Math.sin(t) > 0.5) dot(p, sx + Math.cos(t) * (R + 1), sy - R + Math.sin(t) * (R + 1), "#C9D5D8"); }
    const hy = Math.round(sy - 2 * R - R * 0.9);
    rect(p, sx - Math.round(R * 0.8), hy - Math.round(R * 0.8) - 1, Math.round(R * 1.6) + 1, 1, "#3F4A57"); rect(p, sx - Math.round(R * 0.5), hy - Math.round(R * 0.8) - 1 - Math.max(2, Math.round(R * 0.6)), Math.round(R) + 1, Math.max(2, Math.round(R * 0.6)), "#3F4A57");
    dot(p, sx - 1, hy - 1, "#3F4A57"); dot(p, sx + 1, hy - 1, "#3F4A57"); dot(p, sx, hy, "#F0974E"); dot(p, sx + 1, hy, "#F0974E");
    rect(p, sx - Math.round(R * 0.7), hy + Math.round(R * 0.7), Math.round(R * 1.4) + 1, 1, "#E4635F"); dot(p, sx + Math.round(R * 0.7), hy + Math.round(R * 0.7) + 1, "#E4635F");
    for (let k = 0; k < (p.w * p.h) / 260; k++) { const x = Math.round(r() * p.w), y = Math.round(r() * p.h); if (k % 9 === 0) sparkle(p, x, y, 1, "#FFFFFF"); else dot(p, x, y, "#FFFFFF"); }
  },
  // 노을: 수평선으로 지는 해와 물에 비친 빛
  sunset(p, r, m, wide) {
    const hz = Math.round(p.h * 0.58), sx = p.w * (wide ? 0.22 : 0.8), R = Math.max(5, m * 0.11);
    fade(p, ["#F09A7C", "#F4AC82", "#F8C28C", "#FBD79C", "#FDE6B0"], 0, hz);
    for (let k = 0; k < 3; k++) cloud(p, p.w * (0.25 + k * 0.3 + r() * 0.1), p.h * (0.12 + k * 0.1), m * (0.3 + r() * 0.15), "#FAD0A8", "#F3B090");
    for (let y = Math.floor(hz - 2 * R); y < hz; y++) for (let x = Math.floor(sx - R - 3); x <= sx + R + 3; x++) { const d = Math.hypot(x - sx, y - (hz - R * 0.55)); if (d <= R) dot(p, x, y, "#FFF6D6"); else if (d <= R + 2 && dither(x, y) < 0.5) dot(p, x, y, "#FEEBBE"); }
    fade(p, ["#EE9A80", "#DD8A88", "#C17A90", "#9C6C94"], hz, p.h);
    for (const [cx, w, h] of [[p.w * (wide ? 0.72 : 0.2), p.w * 0.5, m * 0.09], [p.w * (wide ? 0.02 : 1), p.w * 0.3, m * 0.06]]) for (let x = Math.floor(cx - w / 2); x <= cx + w / 2; x++) { const t = (x - cx) / (w / 2), top = hz - Math.round(h * (1 - t * t)); rect(p, x, top, 1, hz - top, "#A8708C"); }
    for (let y = hz + 1; y < p.h; y += 2) { const wid = R * (0.5 + r() * 1.3) * (1 - ((y - hz) / (p.h - hz)) * 0.5); rect(p, Math.round(sx - wid + (r() - 0.5) * 4), y, Math.round(wid * 2), 1, y - hz < m * 0.12 ? "#FFF0C8" : "#FBD3A6"); }
    for (let k = 0; k < p.w / 12; k++) rect(p, Math.round(r() * p.w), hz + 2 + Math.round(r() * (p.h - hz - 3)), Math.round(m * (0.03 + r() * 0.05)), 1, r() < 0.5 ? "#F4AE90" : "#8C6090");
    for (let k = 0; k < 3; k++) { const x = Math.round(p.w * (wide ? 0.42 : 0.18) + k * m * 0.07), y = Math.round(p.h * 0.2 + (k % 2) * m * 0.04); for (const [i, j] of [[-2, -1], [-1, 0], [0, 1], [1, 0], [2, -1]]) dot(p, x + i, y + j, "#9A5E80"); }
  },
};
/** 배경 한 장을 그린다. 초록 모눈(grid)은 화면의 기본 바탕을 그대로 쓰므로 null */
export function paintWall(id: string, w: number, h: number): Pic | null {
  const draw = WALLS[id] ?? SCENES[id];
  if (!draw || w < 1 || h < 1) return null;
  const p = pic(w, h);
  draw(p, dice(id.length * 97 + id.charCodeAt(0)), Math.min(w, h), w > h * 0.9);
  return p;
}
