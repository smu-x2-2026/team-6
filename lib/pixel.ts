// 도트를 찍는 도구. 그림은 숫자 배열(Pic)에만 그린다. 꾸미기 그림(lib/decor.ts, lib/scenes.ts)이 함께 쓴다.
/** 도트 그림 한 장. d는 한 칸에 네 숫자(빨강, 초록, 파랑, 불투명도) */
export interface Pic { w: number; h: number; d: Uint8ClampedArray }
export const pic = (w: number, h: number): Pic => ({ w, h, d: new Uint8ClampedArray(w * h * 4) });
export const rgb = (hex: string) => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
export function dot(p: Pic, x: number, y: number, hex: string) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= p.w || y >= p.h) return;
  const i = (y * p.w + x) * 4, c = rgb(hex);
  p.d[i] = c[0]; p.d[i + 1] = c[1]; p.d[i + 2] = c[2]; p.d[i + 3] = 255;
}
export const solid = (p: Pic, x: number, y: number) => x >= 0 && y >= 0 && x < p.w && y < p.h && p.d[(y * p.w + x) * 4 + 3] > 0;
/** 그 칸의 색(#RRGGBB). 빈 칸이면 null */
export function colorAt(p: Pic, x: number, y: number): string | null {
  if (!solid(p, x, y)) return null;
  const i = (y * p.w + x) * 4;
  return "#" + [p.d[i], p.d[i + 1], p.d[i + 2]].map((n) => n.toString(16).padStart(2, "0")).join("").toUpperCase();
}
export const dark = (hex: string, k = 0.55) => "#" + rgb(hex).map((n) => Math.round(n * k).toString(16).padStart(2, "0")).join("");
/** 언제나 같은 순서로 나오는 무작위 수(그림이 볼 때마다 달라지지 않게) */
export function dice(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** 체크무늬 점(디더)의 문턱: 0~1 */
export const dither = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
export function rect(p: Pic, x0: number, y0: number, w: number, h: number, c: string) { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) dot(p, x, y, c); }
export function disc(p: Pic, cx: number, cy: number, r: number, c: string, squash = 1) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + ((y - cy) / squash) ** 2 <= r * r) dot(p, x, y, c);
}
/** 빈 칸 가운데 그림과 맞닿은 칸에 바깥선을 두른다. 선 색은 맞닿은 색을 어둡게 한 색 */
export function outline(p: Pic) {
  const add: [number, number, string][] = [];
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    if (solid(p, x, y)) continue;
    const near = [[x, y + 1], [x + 1, y], [x - 1, y], [x, y - 1]].map(([i, j]) => colorAt(p, i, j)).find(Boolean);
    if (near) add.push([x, y, dark(near)]);
  }
  for (const [x, y, c] of add) dot(p, x, y, c);
}

/** 위에서 아래로 색이 바뀌는 바탕. 색이 바뀌는 곳은 체크무늬 점으로 잇는다 */
export function fade(p: Pic, stops: string[], y0 = 0, y1 = p.h) {
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(p.h, y1); y++) {
    const at = Math.min(0.9999, Math.max(0, (y - y0) / Math.max(1, y1 - y0 - 1))) * (stops.length - 1), i = Math.floor(at), f = at - i;
    for (let x = 0; x < p.w; x++) dot(p, x, y, dither(x, y) < f ? stops[i + 1] : stops[i]);
  }
}
/** 뭉게구름: 바닥이 평평하고, 아래쪽에 옅은 그늘 */
export function cloud(p: Pic, cx: number, cy: number, w: number, c: string, shade: string) {
  const n = Math.max(3, Math.round(w / 7)), put: [number, number][] = [];
  for (let k = 0; k < n; k++) {
    const t = n === 1 ? 0.5 : k / (n - 1), r = Math.max(2, (w / 5) * (0.55 + 0.75 * Math.sin(t * Math.PI) * (k % 2 ? 0.8 : 1))), x = cx - w / 2 + r + t * (w - 2 * r);
    for (let y = Math.floor(cy - 2 * r); y <= cy; y++) for (let X = Math.floor(x - r); X <= x + r; X++) if ((X - x) ** 2 + (y - (cy - r * 0.8)) ** 2 <= r * r) put.push([X, y]);
  }
  for (const [x, y] of put) dot(p, x, y, y >= cy - 1 || (y >= cy - 3 && dither(x, y) < 0.5) ? shade : c);
}
/** 반짝이: 십자 모양 */
export function sparkle(p: Pic, x: number, y: number, n: number, c: string) { for (let k = -n; k <= n; k++) { dot(p, x + k, y, c); dot(p, x, y + k, c); } }
/** 작은 나무(침엽수): 세 층으로 쌓는다. snow가 있으면 층마다 왼쪽 위에 눈이 얹힌다 */
export function pine(p: Pic, x: number, base: number, h: number, c: string, snow?: string) {
  const tiers = 3, th = Math.max(2, Math.round(h / 4));
  rect(p, Math.round(x), base - th + 1, Math.max(1, Math.round(h / 9)), th, dark(c, 0.7));
  for (let k = 0; k < tiers; k++) {
    const bottom = base - th - k * th * 0.8, half = (h / 3.2) * (1 - k * 0.24), rows = Math.round(th * 1.35);
    for (let j = 0; j < rows; j++) {
      const hw = Math.round((half * (rows - j)) / rows), y = Math.round(bottom - j);
      for (let i = -hw; i <= hw; i++) dot(p, x + i, y, snow && (j >= rows - 2 || i <= -hw + 1) ? snow : c);
    }
  }
}
