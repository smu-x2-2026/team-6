// 꾸미기의 배경 가운데 장소가 있는 그림 8장: 바닷가, 벚꽃, 노란 햇살, 실험실, 교실, 심해, 화장실, 쓰레기장.
// 큰 손과 말풍선이 가운데와 아래쪽을 가리므로, 눈에 띄는 물건은 왼쪽과 위쪽에 둔다. 길이는 화면의 짧은 쪽(m)에 맞춘다.
import { cloud, disc, dither, dot, fade, outline, pic, rect, sparkle, type Pic } from "./pixel.ts";

type Scene = (p: Pic, r: () => number, m: number, wide: boolean) => void;
const TAU = Math.PI * 2;

/* ---- 물건을 그리는 도구 ---- */
/** 기준 크기(짧은 쪽 210칸)의 길이를 지금 화면에 맞춘다. 한 칸보다 작아지지 않는다 */
const scale = (m: number) => (n: number) => Math.max(1, Math.round((n * m) / 210));
/** 물건 하나를 따로 그려 바깥선을 두른 다음 (x, y)에 놓는다 */
function put(p: Pic, x: number, y: number, w: number, h: number, draw: (o: Pic) => void) {
  const o = pic(Math.max(1, Math.round(w)) + 2, Math.max(1, Math.round(h)) + 2);
  draw(o);
  outline(o);
  x = Math.round(x) - 1; y = Math.round(y) - 1;
  for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) {
    const a = (j * o.w + i) * 4, X = x + i, Y = y + j;
    if (o.d[a + 3] && X >= 0 && Y >= 0 && X < p.w && Y < p.h) p.d.set(o.d.subarray(a, a + 4), (Y * p.w + X) * 4);
  }
}
function line(p: Pic, x0: number, y0: number, x1: number, y1: number, c: string, t = 1) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let k = 0; k <= n; k++) rect(p, Math.round(x0 + ((x1 - x0) * k) / n - (t - 1) / 2), Math.round(y0 + ((y1 - y0) * k) / n - (t - 1) / 2), t, t, c);
}
function ring(p: Pic, x: number, y: number, R: number, c: string, squash = 1) {
  const n = Math.ceil(R * 8);
  for (let a = 0; a < n; a++) dot(p, x + Math.cos((a / n) * TAU) * R, y + Math.sin((a / n) * TAU) * R * squash, c);
}
/** 다섯 잎 꽃 */
function flower(p: Pic, x: number, y: number, s: number, petal: string, center: string) {
  if (s < 1.5) { sparkle(p, Math.round(x), Math.round(y), 1, petal); dot(p, x, y, center); return; }
  for (let k = 0; k < 5; k++) disc(p, x + Math.cos((k / 5) * TAU - 1.57) * s, y + Math.sin((k / 5) * TAU - 1.57) * s, s * 0.72, petal);
  disc(p, x, y, Math.max(0.6, s * 0.45), center);
}
/** 별: 다섯 꼭짓점 */
function star(p: Pic, x: number, y: number, R: number, c: string) {
  for (let j = Math.floor(-R); j <= R; j++) for (let i = Math.floor(-R); i <= R; i++) {
    const a = Math.atan2(i, -j), q = Math.abs(((a / TAU) * 5 + 10.5) % 1 - 0.5) * 2;
    if (Math.hypot(i, j) <= R * (0.45 + 0.6 * (1 - q) ** 1.2)) dot(p, x + i, y + j, c);
  }
}
/** 아래가 둥근 통: 유리병이나 비커 */
function jar(o: Pic, x: number, y: number, w: number, h: number, glass: string, liquid: string, level: number) {
  rect(o, x, y, w, h, glass);
  rect(o, x, y + Math.round(h * (1 - level)), w, h - Math.round(h * (1 - level)), liquid);
  if (w > 3) rect(o, x + 1, y + 1, 1, h - 2, "#FFFFFF");
}

export const SCENES: Record<string, Scene> = {
  // 바닷가: 위에서 내려다본 물가. 물결 거품, 파라솔, 불가사리와 조개
  beach(p, r, m, wide) {
    const q = scale(m), at = p.h * (wide ? 0.5 : 0.55);
    const shore = (x: number) => at + (x / p.w - 0.5) * m * 0.2 + Math.sin(x / (m * 0.15)) * m * 0.028 + Math.sin(x / (m * 0.37) + 1) * m * 0.03;
    const zones: [number, string][] = [[-0.62, "#6DB2D8"], [-0.42, "#7FC6DC"], [-0.25, "#9BD8DF"], [-0.1, "#BCE7E4"], [0, "#D7F0E8"], [0.055, "#E8CBAF"], [9, "#F8E5CC"]];
    for (let x = 0; x < p.w; x++) for (let y = 0; y < p.h; y++) {
      const d = (y - shore(x)) / m + (y < shore(x) ? (dither(x, y) - 0.5) * 0.07 : (dither(x, y) - 0.5) * 0.02);
      dot(p, x, y, y - shore(x) < 0 && d >= 0 ? "#D7F0E8" : zones.find(([to]) => d < to)![1]);
      if (y > shore(x) + m * 0.06) { const n = (x * 7 + y * 13) % 37; if (n === 0) dot(p, x, y, "#EBCFAE"); else if (n === 9 && y % 2) dot(p, x, y, "#FFF4E2"); }
    }
    for (let k = 0; k < (p.w * p.h) / 260; k++) { const x = Math.round(r() * p.w), y = Math.round(r() * (shore(x) - m * 0.12)); rect(p, x, y, q(4 + r() * 12), 1, r() < 0.55 ? "#C7ECEC" : "#5E9FCB"); }
    for (const [off, t, seed, keep] of [[0, 3, 0, 1], [-0.1, 2, 2, 0.9], [-0.21, 2, 4, 0.8], [-0.35, 1, 1, 0.65]]) for (let x = 0; x < p.w; x++) {
      const wave = Math.sin(x / (m * 0.05) + seed) * m * 0.008 + Math.sin(x / (m * 0.11) + seed * 2) * m * 0.012;
      if (keep < 1 && Math.sin(x / (m * 0.07) + seed * 3) > keep * 1.3 - 0.5) continue;
      rect(p, x, Math.round(shore(x) + off * m + (off ? wave : 0)), 1, q(t), "#FFFFFF");
    }
    // 파라솔(위에서 본 모습)
    const R = q(26), ux = p.w * (wide ? 0.1 : 0.06), uy = p.h * (wide ? 0.78 : 0.7);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R && dither(Math.round(ux + i), Math.round(uy + j)) < 0.6) dot(p, ux + i + q(5), uy + j + q(5), "#DDBE9C");
    put(p, ux - R, uy - R, 2 * R + 1, 2 * R + 1, (o) => {
      for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j); if (d > R) continue; const w = Math.floor((Math.atan2(j, i) / TAU + 1) * 10) % 2; dot(o, R + 1 + i, R + 1 + j, w ? (i + j > R * 0.6 ? "#E58A84" : "#F2A09A") : i + j > R * 0.6 ? "#EFE6D6" : "#FFFEF7"); }
      disc(o, R + 1, R + 1, Math.max(1, R * 0.1), "#F6D36F");
    });
    const s = q(9);
    put(p, p.w * (wide ? 0.29 : 0.2), p.h * (wide ? 0.72 : 0.62), 2 * s + 2, 2 * s + 2, (o) => { star(o, s + 1, s + 1, s, "#F4B183"); for (let k = 0; k < 5; k++) dot(o, s + 1 + Math.sin((k / 5) * TAU) * s * 0.45, s + 1 - Math.cos((k / 5) * TAU) * s * 0.45, "#FFE1C4"); });
    for (const [fx, fy, c, l] of [[wide ? 0.26 : 0.86, wide ? 0.9 : 0.72, "#F7C6CF", "#E59AAA"], [wide ? 0.2 : 0.92, wide ? 0.61 : 0.63, "#E2D3F0", "#BFA6DA"]] as [number, number, string, string][]) {
      const h = q(8);
      put(p, p.w * fx, p.h * fy, 2 * h + 1, h * 1.7, (o) => { for (let j = 0; j < h * 1.5; j++) { const hw = j < h ? Math.sqrt(1 - (1 - j / h) ** 2) * h : h * (1 - (j - h) / h) * 0.9; for (let i = -Math.round(hw); i <= hw; i++) dot(o, h + 1 + i, 1 + j, Math.abs(Math.round((i / Math.max(1, hw)) * 6)) % 3 === 2 ? l : c); } });
    }
  },

  // 벚꽃: 하늘로 뻗은 가지와 꽃송이, 날리는 꽃잎
  cherry(p, r, m, wide) {
    const q = scale(m);
    fade(p, ["#86C5F1", "#9FD2F5", "#BCE1F8", "#D9EFFA", "#F6EEF6"]);
    for (let k = 0; k < 3; k++) cloud(p, p.w * (0.2 + k * 0.32), p.h * (0.42 + (k % 2) * 0.14), m * 0.3, "#F3FAFE", "#D8EBF7");
    /** 꽃송이 한 덩이: 작은 동그라미 여러 개를 겹쳐 몽실몽실하게 */
    const puff = (x: number, y: number, s: number, far: boolean) => {
      const c = far ? ["#E9ADC4", "#F4C6D6", "#FADCE6"] : ["#F0A9C1", "#F9CBDA", "#FEE8EF"], parts: [number, number, number][] = [];
      for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + r(); parts.push([x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.5, s * (0.42 + r() * 0.2)]); }
      parts.push([x, y, s * 0.6]);
      for (const [i, j, R] of parts) disc(p, i + R * 0.2, j + R * 0.35, R, c[0]);
      for (const [i, j, R] of parts) disc(p, i, j, R, c[1]);
      for (const [i, j, R] of parts) disc(p, i - R * 0.25, j - R * 0.3, R * 0.6, c[2]);
      for (let n = 0; n < s * 0.8; n++) { const a = r() * TAU, d = r() * s * 0.9; dot(p, x + Math.cos(a) * d, y + Math.sin(a) * d, r() < 0.6 ? "#FFFFFF" : "#E888A6"); }
      if (s > m * 0.022) flower(p, x + (r() - 0.5) * s, y + (r() - 0.5) * s, m * 0.011, "#FFFAFC", "#F0A53F");
    };
    // 가지: [시작 x, 시작 y, 방향, 길이, 굵기]. 잔가지 끝마다 꽃이 핀다
    const blooms: [number, number, number][] = [];
    const twig = (x: number, y: number, a: number, len: number, t: number, deep: number) => {
      const n = 6;
      for (let k = 1; k <= n; k++) {
        a += (r() - 0.5) * 0.4;
        const X = x + Math.cos(a) * (len / n), Y = y + Math.sin(a) * (len / n), T = Math.max(1, Math.round(t * (1 - k / (n * 1.6))));
        line(p, x, y, X, Y, "#8F5F68", T); if (T > 2) line(p, x, y - T / 2 + 1, X, Y - T / 2 + 1, "#B98990");
        x = X; y = Y;
        if (deep > 0 && k > 1) twig(x, y, a + (k % 2 ? 0.95 : -0.95), len * (0.32 + r() * 0.12), t * 0.45, deep - 1);
        if (deep === 0 && k % 2 === 0) blooms.push([x, y, m * (0.018 + r() * 0.018)]);
      }
      blooms.push([x, y, m * (0.026 + r() * 0.014)]);
    };
    twig(-2, p.h * (wide ? 0.42 : 0.33), -0.5, m * (wide ? 0.56 : 0.62), q(8), 1);
    twig(p.w + 2, p.h * (wide ? 0.06 : 0.09), Math.PI - 0.12, m * (wide ? 0.62 : 0.62), q(6), 1);
    twig(p.w + 2, p.h * (wide ? 0.6 : 0.5), Math.PI + 0.6, m * 0.2, q(4), 1);
    for (const [x, y, s] of blooms) puff(x, y, s, false);
    // 아래쪽에 이어지는 벚나무 숲
    const base = p.h * (wide ? 0.86 : 0.8);
    for (let y = base, row = 0; y < p.h + m * 0.08; y += m * 0.055, row++) for (let k = 0; k <= 11; k++) puff(((k + (row % 2) * 0.5) / 11) * p.w + (r() - 0.5) * m * 0.03, y + (r() - 0.5) * m * 0.035, m * (0.055 + r() * 0.02), row < 1);
    for (let k = 0; k < (p.w * p.h) / 900; k++) { const x = Math.round(r() * p.w), y = Math.round(r() * p.h), c = r() < 0.5 ? "#FFFFFF" : "#F9C2D4"; dot(p, x, y, c); dot(p, x + 1, y + (k % 2), c); if (k % 3 === 0 && m > 80) dot(p, x, y + 1, "#F3A5BF"); }
  },

  // 노란 햇살: 창으로 든 햇빛, 꽃 덩굴과 매달린 장식
  sunny(p, r, m, wide) {
    const q = scale(m);
    fade(p, ["#FDF3CB", "#FCECB4", "#FAE3A0", "#F8DA92"]);
    // 창문 모양의 햇빛: 비스듬한 네모 칸
    const lx = p.w * (wide ? 0.1 : 0.02), ly = p.h * 0.34, pw = m * 0.17, ph = m * (wide ? 0.2 : 0.3);
    for (let c = 0; c < 2; c++) for (let j = 0; j < 3; j++) for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
      const X = Math.round(lx + c * (pw + q(6)) + x + (j * (ph + q(6)) + y) * 0.22), Y = Math.round(ly + j * (ph + q(6)) + y - x * 0.18);
      const edge = Math.min(x, y, pw - 1 - x, ph - 1 - y);
      if (edge > 2 || dither(X, Y) < 0.55) dot(p, X, Y, "#FFFAE0");
    }
    for (const [x, y, w] of [[0.1, 0.62, 0.3], [0.95, 0.5, 0.3], [0.3, 0.86, 0.36], [0.02, 0.94, 0.34], [0.85, 0.78, 0.3]]) cloud(p, p.w * x, p.h * y, m * w, "#FFFDF3", "#F8E2B8");
    // 매달린 장식
    const n = wide ? 9 : 6;
    for (let k = 0; k < n; k++) {
      const x = Math.round(p.w * ((k + 0.5) / n)), y = Math.round(p.h * (wide ? 0.16 + ((k * 5) % 7) * 0.055 : 0.17 + ((k * 3) % 5) * 0.045)), R = q(8);
      for (let j = 0; j < y; j++) if (j % 3 !== 2) dot(p, x, j, "#D9B96C");
      for (let j = q(26); j < y - q(8); j += q(16)) disc(p, x, j, Math.max(0.8, q(2) * 0.8), j % 2 ? "#FFFFFF" : "#F7C1CB");
      put(p, x - R - 1, y - 1, 2 * R + 2, 2 * R + 2, (o) => {
        const c = R + 1;
        if (k % 4 === 0) star(o, c, c, R, "#F9C868");
        else if (k % 4 === 1) { for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) if (i * i + j * j <= R * R && (i - R * 0.5) ** 2 + (j + R * 0.25) ** 2 > (R * 0.82) ** 2) dot(o, c + i, c + j, "#FCE39A"); }
        else if (k % 4 === 2) { for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const u = i / R * 1.15, v = -j / R * 1.15 + 0.15; if ((u * u + v * v - 0.8) ** 3 - u * u * v ** 3 <= 0) dot(o, c + i, c + j, i < -R * 0.2 && j < -R * 0.1 ? "#FDD9DF" : "#F7B3C0"); } }
        else { disc(o, c, c, R * 0.8, "#D9F0EE"); disc(o, c - R * 0.25, c - R * 0.25, R * 0.3, "#FFFFFF"); }
      });
    }
    // 위쪽과 양옆의 꽃 덩굴
    const leaf = (x: number, y: number, s: number, c: string) => { disc(p, x, y, s, c, 0.65); dot(p, x - s * 0.3, y - s * 0.2, "#C9DFA0"); };
    const vine = (f: (t: number) => [number, number], len: number) => {
      const steps = Math.round(len);
      for (let k = 0; k <= steps; k++) { const [x, y] = f(k / steps); rect(p, Math.round(x), Math.round(y), 1, Math.max(1, q(1.4)), "#9C8453"); }
      for (let d = 0; d <= len; d += q(9)) { const [x, y] = f(d / len); leaf(x + (r() - 0.5) * m * 0.05, y + (r() - 0.3) * m * 0.035, m * (0.015 + r() * 0.01), r() < 0.5 ? "#A5C67C" : "#8AB36B"); }
      for (let d = q(12); d <= len; d += q(26)) { const [x, y] = f(d / len); flower(p, x + (r() - 0.5) * m * 0.03, y + m * 0.012, m * 0.017, r() < 0.55 ? "#FFFFFF" : "#F9C3CB", "#F2B44A"); }
    };
    vine((t) => [t * p.w, p.h * 0.035 + Math.sin(t * TAU * 1.5) * m * 0.025], p.w);
    vine((t) => [p.w * 0.015 + Math.sin(t * 9) * m * 0.02, t * p.h * 0.62], p.h * 0.62);
    vine((t) => [p.w * 0.985 + Math.sin(t * 8 + 1) * m * 0.02, t * p.h * 0.5], p.h * 0.5);
    for (let k = 0; k < (p.w * p.h) / 1500; k++) sparkle(p, Math.round(r() * p.w), Math.round(r() * p.h), k % 3 ? 0 : 1, "#FFFFFF");
  },

  // 심해: 희미한 빛줄기, 고래, 해파리, 등불을 단 아귀, 바위와 산호
  deep(p, r, m, wide) {
    const q = scale(m);
    fade(p, ["#3C86BF", "#2E6CAC", "#255595", "#1F427D", "#1A3267", "#162652"]);
    for (const [x0, w, slope] of [[0.12, 0.1, 0.22], [0.34, 0.15, 0.1], [0.66, 0.12, -0.12], [0.86, 0.07, -0.25]]) for (let y = 0; y < p.h * 0.62; y++) {
      const half = m * w * (0.4 + (y / p.h) * 0.9), cx = p.w * x0 + y * slope, power = 0.42 * (1 - y / (p.h * 0.62));
      for (let x = Math.floor(cx - half); x <= cx + half; x++) if (dither(x & 1023, y) < power) dot(p, x, y, "#6FB4DB");
    }
    for (let k = 0; k < (p.w * p.h) / 330; k++) { const x = r() * p.w, y = r() * p.h; dot(p, x, y, r() < 0.4 ? "#A9DCEF" : "#4F86BD"); }
    // 고래
    const L = q(72), bh = L * 0.34;
    put(p, p.w * (wide ? 0.03 : 0.06), p.h * (wide ? 0.27 : 0.15), L * 1.25, bh * 1.9, (o) => {
      const cy = bh * 0.95;
      for (let i = 0; i < L * 1.2; i++) {
        const t = i / (L * 1.2), top = Math.sin(Math.min(1, t * 1.6) * 1.57) ** 0.7 * (t < 0.35 ? 1 : Math.max(0.07, 1 - ((t - 0.35) / 0.62) ** 1.5)) * bh * 0.5, up = t > 0.6 ? ((t - 0.6) / 0.4) ** 2 * bh * 0.55 : 0;
        for (let y = Math.round(cy - up - top); y <= cy - up + top; y++) { const v = (y - (cy - up)) / top; dot(o, 1 + i, y, v > 0.3 && t < 0.62 ? (Math.round(y - cy) % 3 === 0 ? "#9DB9DA" : "#C9DBEE") : v < -0.55 ? "#7AA3D2" : "#5C86BC"); }
      }
      const tx = L * 1.2, ty = cy - bh * 0.55; // 꼬리
      for (let k = 0; k < L * 0.17; k++) { rect(o, Math.round(tx - k * 0.35), Math.round(ty - k * 0.75), Math.max(2, q(5)), 2, "#5C86BC"); rect(o, Math.round(tx - q(4) - k), Math.round(ty - k * 0.35), Math.max(2, q(4)), 2, "#5C86BC"); }
      for (let k = 0; k < L * 0.17; k++) rect(o, Math.round(L * 0.36 + k * 0.7), Math.round(cy + bh * 0.3 + k * 0.6), Math.max(2, Math.round(L * 0.1 - k * 0.35)), 1, "#4B72A8"); // 지느러미
      rect(o, Math.round(L * 0.16), Math.round(cy + bh * 0.02), Math.max(1, q(2)), Math.max(1, q(2)), "#16264A");
    });
    // 해파리
    for (const [fx, fy, s, c, l] of [[wide ? 0.07 : 0.1, wide ? 0.6 : 0.44, 13, "#E7A6D6", "#FAD6EF"], [wide ? 0.25 : 0.22, wide ? 0.55 : 0.6, 8, "#A9B7F2", "#DCE3FF"], [wide ? 0.93 : 0.9, wide ? 0.2 : 0.22, 11, "#9FE0DC", "#DDF8F2"]] as [number, number, number, string, string][]) {
      const R = q(s), x = Math.round(p.w * fx), y = Math.round(p.h * fy);
      for (let j = -2 * R; j <= 2 * R; j++) for (let i = -2 * R; i <= 2 * R; i++) { const d = Math.hypot(i, j) / (2 * R); if (d < 1 && dither((x + i) & 1023, (y + j) & 1023) < 0.35 * (1 - d)) dot(p, x + i, y + j, c); }
      for (let k = -2; k <= 2; k++) for (let j = 0; j < R * (2 - Math.abs(k) * 0.25); j++) dot(p, x + k * R * 0.36 + Math.sin(j / Math.max(1.5, R * 0.3) + k) * R * 0.14, y + j, k % 2 ? l : c);
      for (let j = -R; j <= R * 0.15; j++) { const hw = Math.sqrt(1 - Math.min(1, (j / R) ** 2)) * R; for (let i = -Math.round(hw); i <= hw; i++) dot(p, x + i, y + j, i < -hw * 0.25 && j < -R * 0.3 ? l : c); }
    }
    // 바닥: 바위, 산호, 아귀
    const bed = (x: number) => p.h * (wide ? 0.9 : 0.8) + Math.sin(x / (m * 0.13)) * m * 0.025 + Math.sin(x / (m * 0.05) + 2) * m * 0.012;
    for (let x = 0; x < p.w; x++) for (let y = Math.round(bed(x)); y < p.h; y++) dot(p, x, y, y - bed(x) < 1 ? "#3B5C94" : (x * 5 + y * 11) % 19 === 0 ? "#22386E" : "#121F47");
    for (let k = 0; k < p.w / q(16); k++) {
      const x = r() * p.w, h = m * (0.04 + r() * 0.08), c = ["#D77FA8", "#7C8FE0", "#5FC2B8", "#E0A06A"][k % 4], y = bed(x) + 2;
      for (let b = -1; b <= 1; b++) line(p, x, y - h * 0.35, x + b * h * 0.4, y - h * (1 - Math.abs(b) * 0.25), c, Math.max(1, q(2))); line(p, x, y, x, y - h * 0.4, c, Math.max(1, q(2)));
    }
    const A = q(30), ax = p.w * (wide ? 0.16 : 0.03), ay = p.h * (wide ? 0.76 : 0.69), gx = ax + A * 1.12, gy = ay - A * 0.1;
    for (let j = -A; j <= A; j++) for (let i = -A; i <= A; i++) { const d = Math.hypot(i, j) / (A * 0.75); if (d < 1 && dither(Math.round(gx + i) & 1023, Math.round(gy + j) & 1023) < 0.7 * (1 - d)) dot(p, gx + i, gy + j, "#FBE9A0"); }
    put(p, ax, ay, A * 1.15, A * 0.85, (o) => {
      const c = "#5B5F9C", cx = A * 0.62, cy = A * 0.46;
      disc(o, cx, cy, A * 0.4, c, 0.86); for (let k = 0; k < A * 0.26; k++) rect(o, Math.round(1 + k), Math.round(cy - A * 0.2 + k * 0.6), 1, Math.max(1, Math.round(A * 0.4 - k * 1.2)), c);
      disc(o, cx - A * 0.08, cy - A * 0.12, A * 0.2, "#7679B8", 0.6);
      for (let i = 0; i < A * 0.4; i++) { const X = Math.round(cx + i), h = Math.round(A * 0.13 * Math.sin(1.2 + i / (A * 0.4))); rect(o, X, Math.round(cy + A * 0.02), 1, h + 1, "#2A2450"); if (i % 3 === 1) { rect(o, X, Math.round(cy + A * 0.02), 1, Math.max(1, q(2)), "#FFFEF7"); dot(o, X + 1, cy + A * 0.02 + h, "#FFFEF7"); } }
      disc(o, cx + A * 0.16, cy - A * 0.14, Math.max(1, A * 0.08), "#FFFEF7"); dot(o, cx + A * 0.18, cy - A * 0.14, "#1B1838");
    });
    for (let k = 0; k <= 12; k++) { const t = k / 12; dot(p, ax + A * (0.62 + t * 0.5), ay + A * (0.1 - Math.sin(t * 2.6) * 0.28) + t * -A * 0.06, "#8D91C9"); }
    disc(p, gx, gy, Math.max(1, q(3)), "#FFFBE0");
  },

  // 실험실: 시약병 선반, 현미경과 플라스크가 있는 실험대, 배양기
  lab(p, r, m, wide) {
    const q = scale(m), top = Math.round(p.h * (wide ? 0.76 : 0.72)), tile = q(18);
    rect(p, 0, 0, p.w, top, "#D6EBF0");
    for (let y = 0; y < top; y++) for (let x = 0; x < p.w; x++) if (y % tile === 0 || (x + (Math.floor(y / tile) % 2) * (tile >> 1)) % tile === 0) dot(p, x, y, "#C3DFE7");
    const by = Math.round(p.h * (wide ? 0.62 : 0.6)); rect(p, 0, by, p.w, q(6), "#8CC6D4"); rect(p, 0, by + q(8), p.w, q(2), "#8CC6D4");
    // 선반과 시약병
    const COLORS = ["#F2A7B8", "#F6D36F", "#8FD3A8", "#8DB7E8", "#C3A9E8", "#F4B183"];
    const shelf = (x: number, y: number, w: number, seed: number) => {
      let X = x + q(3), k = seed;
      while (X < x + w - q(9)) {
        const bw = q(7 + ((k * 5) % 4)), h = q(13 + ((k * 7) % 9)), c = COLORS[k % 6], kind = k % 3, at = X;
        put(p, at, y - h, bw, h, (o) => {
          if (kind === 0) { jar(o, 1, 1 + q(4), bw, h - q(4), "#F2FBFC", c, 0.6); rect(o, 1 + Math.round(bw * 0.3), 1, Math.max(1, Math.round(bw * 0.45)), q(4), "#F2FBFC"); rect(o, 1 + Math.round(bw * 0.2), 1, Math.max(1, Math.round(bw * 0.65)), q(2), "#8A6A55"); }
          else if (kind === 1) { rect(o, 1, 1 + q(3), bw, h - q(3), c); rect(o, 1, 1 + Math.round(h * 0.5), bw, q(5), "#FFFEF7"); rect(o, 1, 1, bw, q(3), "#FFFEF7"); }
          else for (let j = 0; j < h; j++) { const hw = j < h * 0.4 ? bw * 0.18 : bw * (0.18 + ((j - h * 0.4) / (h * 0.6)) * 0.32); for (let i = Math.round(bw / 2 - hw); i <= bw / 2 + hw; i++) dot(o, 1 + i, 1 + j, j > h * 0.62 ? c : "#F2FBFC"); }
        });
        X += bw + q(5); k++;
      }
      put(p, x, y, w, q(4), (o) => { rect(o, 1, 1, Math.round(w), q(4), "#FFFEF7"); rect(o, 1, 1 + q(3), Math.round(w), Math.max(1, q(4) - q(3)), "#CBD9D6"); });
      for (const bx of [x + q(8), x + w - q(10)]) rect(p, Math.round(bx), Math.round(y + q(5)), q(2), q(6), "#7FA3AE");
    };
    if (wide) { shelf(p.w * 0.03, p.h * 0.27, p.w * 0.3, 0); shelf(p.w * 0.03, p.h * 0.47, p.w * 0.24, 4); shelf(p.w * 0.86, p.h * 0.22, p.w * 0.16, 2); }
    else { shelf(p.w * 0.42, p.h * 0.14, p.w * 0.54, 0); shelf(-2, p.h * 0.32, p.w * 0.3, 4); shelf(-2, p.h * 0.46, p.w * 0.22, 1); }
    // 실험대
    rect(p, 0, top, p.w, p.h - top, "#9DB8C4");
    rect(p, 0, top, p.w, q(7), "#FFFEF7"); rect(p, 0, top + q(7), p.w, q(2), "#7D98A6");
    for (let x = q(6); x < p.w; x += q(46)) for (let y = top + q(14); y < p.h; y += q(34)) { rect(p, x, y, q(40), q(28), "#B4CBD5"); rect(p, x, y, q(40), 1, "#CBDDE4"); rect(p, x, y + q(28) - 1, q(40), 1, "#86A1AE"); rect(p, x + q(15), y + q(5), q(10), q(2), "#5F7C8A"); }
    // 현미경
    const mh = q(44), mw = q(32);
    put(p, p.w * (wide ? 0.03 : 0.01), top - mh + 1, mw, mh, (o) => {
      const f = (x: number, y: number, w: number, h: number, c: string) => rect(o, 1 + Math.round(x * mw), 1 + Math.round(y * mh), Math.max(1, Math.round(w * mw)), Math.max(1, Math.round(h * mh)), c);
      f(0.05, 0.88, 0.85, 0.12, "#4E6480"); f(0.62, 0.3, 0.18, 0.6, "#FFFEF7"); f(0.74, 0.3, 0.06, 0.6, "#CFD8DC"); f(0.4, 0.24, 0.4, 0.12, "#FFFEF7");
      f(0.12, 0.64, 0.62, 0.07, "#4E6480"); f(0.2, 0.59, 0.32, 0.05, "#F2A7B8"); f(0.26, 0.2, 0.2, 0.26, "#FFFEF7"); f(0.3, 0.46, 0.12, 0.1, "#4E6480"); f(0.27, 0.04, 0.18, 0.16, "#4E6480"); f(0.24, 0, 0.24, 0.05, "#7D93AE"); f(0.82, 0.5, 0.12, 0.12, "#F6D36F"); f(0.3, 0.76, 0.16, 0.12, "#F6D36F");
    });
    // 삼각 플라스크: 초록 배양액과 공기방울
    const fh = q(30), fw = q(26), fx = p.w * (wide ? 0.185 : 0.2);
    put(p, fx, top - fh + 1, fw, fh, (o) => { for (let j = 0; j < fh; j++) { const t = j / fh, hw = t < 0.35 ? fw * 0.14 : fw * (0.14 + ((t - 0.35) / 0.65) * 0.34); for (let i = Math.round(fw / 2 - hw); i <= fw / 2 + hw; i++) dot(o, 1 + i, 1 + j, t < 0.05 ? "#CFE6EA" : t > 0.6 ? (dither(i, j) < 0.12 ? "#D5F3DB" : "#8FD3A8") : "#F2FBFC"); } });
    for (const [i, j, R] of [[0.4, -0.12, 1.5], [0.62, -0.34, 2.2], [0.42, -0.6, 1.5]]) ring(p, fx + fw * i, top - fh + fh * j, q(R), "#7FC29A");
    // 배양기: 창 안에 배지가 보인다
    const iw = q(48), ih = q(42), ix = p.w * (wide ? 0.78 : 0.68);
    put(p, ix, top - ih + 1, iw, ih, (o) => {
      rect(o, 1, 1, iw, ih, "#FFFEF7"); rect(o, 1, ih - q(3), iw, q(3), "#CFD8DC"); rect(o, q(5), q(10), iw - q(10) + 1, ih - q(17), "#4E6480"); rect(o, q(7), q(12), iw - q(14) + 1, ih - q(21), "#FBE3A6");
      disc(o, iw * 0.34, ih * 0.5, q(6), "#F6D36F"); disc(o, iw * 0.34, ih * 0.5, q(2), "#F2A7B8"); disc(o, iw * 0.68, ih * 0.5, q(6), "#F6D36F"); disc(o, iw * 0.66, ih * 0.46, q(2), "#8DB7E8");
      rect(o, q(6), q(4), q(12), q(4), "#2F4A3E"); rect(o, q(8), q(5), q(7), q(2), "#8FD3A8"); rect(o, iw - q(12), q(5), q(6), q(2), "#F2A7B8");
    });
  },

  // 교실: 칠판, 창문과 커튼, 나란한 책상
  class(p, r, m, wide) {
    const q = scale(m), floor = Math.round(p.h * (wide ? 0.68 : 0.66));
    rect(p, 0, 0, p.w, floor, "#F7ECD2"); fade(p, ["#EFE0BF", "#F7ECD2"], 0, p.h * 0.12);
    rect(p, 0, floor - q(22), p.w, q(22), "#E3C79C"); for (let x = 0; x < p.w; x += q(10)) rect(p, x, floor - q(21), 1, q(20), "#CFAF80"); rect(p, 0, floor - q(23), p.w, q(2), "#B98D5C"); rect(p, 0, floor - q(3), p.w, q(3), "#B98D5C");
    // 나무 바닥
    rect(p, 0, floor, p.w, p.h - floor, "#DDB586");
    for (let y = floor, k = 0, h = q(6); y < p.h; k++, y += h, h += q(2)) { rect(p, 0, y, p.w, 1, "#C4986A"); for (let x = (k * 37) % q(50); x < p.w; x += q(50)) rect(p, x, y, 1, h, "#C4986A"); }
    for (let k = 0; k < (p.w * (p.h - floor)) / 160; k++) rect(p, Math.round(r() * p.w), Math.round(floor + r() * (p.h - floor)), q(5), 1, "#E9C79C");
    // 칠판: 미생물 수업
    const bx = p.w * (wide ? 0.33 : 0.41), bw = p.w * (wide ? 0.64 : 0.56), bt = p.h * (wide ? 0.07 : 0.115), bh = p.h * (wide ? 0.4 : 0.22);
    put(p, bx, bt, bw, bh, (o) => { rect(o, 1, 1, Math.round(bw), Math.round(bh), "#C08A58"); rect(o, 1, 1, Math.round(bw), 1, "#DDAE7C"); rect(o, 1 + q(4), 1 + q(4), Math.round(bw) - 2 * q(4), Math.round(bh) - 2 * q(4), "#4C8A70"); for (let k = 0; k < bw * bh / 90; k++) rect(o, Math.round(q(5) + r() * (bw - q(18))), Math.round(q(6) + r() * (bh - q(12))), q(7), 1, "#558F77"); });
    const CH = "#E6F3EA", cx = bx + q(20), cy = bt + (wide ? bh * 0.3 : bh * 0.42);
    ring(p, cx, cy, q(11), CH); ring(p, cx, cy, q(9), CH); for (const [i, j] of [[-3, -2], [3, 1], [-1, 4], [2, -4]]) disc(p, cx + q(4) * Math.sign(i) * Math.abs(i) / 3, cy + q(4) * j / 3, Math.max(0.6, q(1.4) * 0.8), "#F9C3CB");
    const wx = bx + bw - q(34), wy = bt + q(14); for (let k = 0; k < 4; k++) rect(p, Math.round(wx), Math.round(wy + k * q(7)), q(24 - ((k * 7) % 11)), Math.max(1, q(1.4)), k === 0 ? "#F6D36F" : CH);
    rect(p, Math.round(bx + q(6)), Math.round(bt + bh + 1), Math.round(bw - q(12)), q(3), "#A87546"); rect(p, Math.round(bx + q(14)), Math.round(bt + bh), q(8), Math.max(1, q(2)), "#FFFEF7"); rect(p, Math.round(bx + q(26)), Math.round(bt + bh), q(6), Math.max(1, q(2)), "#F9C3CB");
    // 창문과 커튼: 칠판 옆, 칠판과 비슷한 높이에 단다
    const ww = p.w * (wide ? 0.25 : 0.27), wh = p.h * (wide ? 0.33 : 0.21), xx = p.w * (wide ? 0.025 : 0.05), yy = p.h * (wide ? 0.17 : 0.125);
    put(p, xx, yy, ww, wh, (o) => {
      rect(o, 1, 1, Math.round(ww), Math.round(wh), "#FFFEF7"); const f = q(4), iw = Math.round(ww) - 2 * f, ih = Math.round(wh) - 2 * f, v = pic(Math.max(1, iw), Math.max(1, ih));
      fade(v, ["#9CD2F4", "#BCE2F8", "#E1F3FB"]); cloud(v, iw * 0.35, ih * 0.45, m * 0.14, "#FFFFFF", "#D9ECF8"); disc(v, iw * 0.2, ih * 1.05, ih * 0.28, "#A6D48C"); disc(v, iw * 0.75, ih * 1.08, ih * 0.36, "#8EC47C");
      for (let j = 0; j < v.h; j++) for (let i = 0; i < v.w; i++) o.d.set(v.d.subarray((j * v.w + i) * 4, (j * v.w + i) * 4 + 4), ((j + 1 + f) * o.w + i + 1 + f) * 4);
      rect(o, 1 + Math.round(ww / 2) - 1, 1, q(3), Math.round(wh), "#FFFEF7"); rect(o, 1, 1 + Math.round(wh / 2), Math.round(ww), q(2), "#FFFEF7");
    });
    for (const side of [0, 1]) { const w = q(13), h = Math.round(wh * 1.08), x0 = side ? xx + ww - w * 0.6 : xx - w * 0.4; put(p, x0, yy - q(4), w, h, (o) => { for (let j = 0; j < h; j++) { const pin = 1 - 0.5 * Math.exp(-(((j - h * 0.62) / (h * 0.12)) ** 2)), hw = Math.max(1, Math.round(w * pin)), s = side ? w - hw : 0; for (let i = 0; i < hw; i++) dot(o, 1 + s + i, 1 + j, Math.abs(j - h * 0.62) < 1.2 ? "#F6D36F" : i % 4 === 3 ? "#E59E8C" : "#F6B9A6"); } }); }
    // 시계
    const kx = p.w * 0.84, ky = p.h * 0.055, kr = q(9);
    if (!wide) { put(p, kx - kr, ky - kr, 2 * kr + 1, 2 * kr + 1, (o) => { disc(o, kr + 1, kr + 1, kr, "#8DB7E8"); disc(o, kr + 1, kr + 1, kr - q(2), "#FFFEF7"); }); line(p, kx, ky, kx, ky - kr * 0.5, "#4E5A78"); line(p, kx, ky, kx + kr * 0.4, ky, "#4E5A78"); }
    // 책상과 의자
    const desk = (x: number, y: number, k: number, book: string) => {
      const w = q(54 * k), h = q(12 * k), leg = q(24 * k), t = q(4 * k);
      put(p, x + w * 0.26, y + h * 0.7, w * 0.46, leg * 1.25, (o) => { const cw = Math.round(w * 0.46), ch = Math.round(leg * 1.25); for (const i of [0, cw - q(3)]) rect(o, 1 + i, 1, q(3), ch, "#8FA0AE"); rect(o, 1, 1, cw, Math.round(ch * 0.42), "#D9925A"); rect(o, 1, 1, cw, 1, "#F0B47C"); });
      put(p, x, y, w, h + t + leg, (o) => {
        for (const i of [0.06, 0.9]) rect(o, 1 + Math.round(w * i), 1 + h, q(3 * k), leg + t, "#8FA0AE");
        for (let j = 0; j < h; j++) { const inset = Math.round((1 - j / h) * w * 0.1); rect(o, 1 + inset, 1 + j, w - 2 * inset, 1, j === 0 ? "#FBD9A4" : (j * 3) % 7 === 3 ? "#EDBB7C" : "#F3C88C"); }
        rect(o, 1, 1 + h, w, t, "#CF9355");
        rect(o, 1 + Math.round(w * 0.2), 1 + Math.round(h * 0.25), Math.round(w * 0.22), Math.max(2, Math.round(h * 0.45)), book); rect(o, 1 + Math.round(w * 0.55), 1 + Math.round(h * 0.4), Math.round(w * 0.2), Math.max(1, q(1.5)), "#F6D36F");
      });
    };
    for (const [x, y, k, c] of wide ? [[0.02, 0.62, 0.7, "#F2A7B8"], [0.215, 0.62, 0.7, "#8DB7E8"], [0.74, 0.62, 0.7, "#8FD3A8"], [-0.05, 0.78, 1.05, "#8FD3A8"], [0.79, 0.8, 1.05, "#F2A7B8"]] as [number, number, number, string][] : [[-0.05, 0.63, 0.75, "#F2A7B8"], [0.66, 0.63, 0.75, "#8DB7E8"], [-0.16, 0.73, 1, "#8FD3A8"], [0.7, 0.75, 1, "#F2A7B8"]] as [number, number, number, string][]) desk(p.w * x, p.h * y, k, c);
  },

  // 화장실: 타일 벽과 바닥, 변기, 휴지, 창문, 샤워기와 오리
  toilet(p, r, m, wide) {
    const q = scale(m), floor = Math.round(p.h * (wide ? 0.78 : 0.72)), t = q(15);
    for (let y = 0; y < floor; y++) for (let x = 0; x < p.w; x++) { const i = x % t, j = y % t; dot(p, x, y, i === 0 || j === 0 ? "#BFE3DC" : (i === 1 || j === 1) && t > 6 ? "#EAF8F5" : "#D9F1EC"); }
    const by = Math.round(floor - t * (wide ? 5 : 6) - 0); rect(p, 0, by, p.w, t, "#F9C9D3"); for (let x = 0; x < p.w; x += t) { rect(p, x, by, 1, t, "#E8A9B7"); disc(p, x + t / 2, by + t / 2, Math.max(1, t * 0.2), "#FFFEF7"); } rect(p, 0, by, p.w, 1, "#E8A9B7"); rect(p, 0, by + t, p.w, 1, "#E8A9B7");
    const f = q(20); for (let y = floor; y < p.h; y++) for (let x = 0; x < p.w; x++) dot(p, x, y, (Math.floor((x + (y - floor) * 0.35) / f) + Math.floor((y - floor) / (f * 0.6))) % 2 ? "#A9D0DE" : "#F4FBFC"); rect(p, 0, floor, p.w, q(2), "#8FBECB");
    // 창문: 밖이 비치지 않는 유리
    const ww = q(40), wh = q(34), wx = p.w * 0.05, wy = p.h * (wide ? 0.17 : 0.12);
    put(p, wx, wy, ww, wh, (o) => { rect(o, 1, 1, ww, wh, "#FFFEF7"); for (let j = q(4); j < wh - q(3); j++) for (let i = q(4); i < ww - q(3); i++) dot(o, 1 + i, 1 + j, dither(i, j) < 0.3 + (j / wh) * 0.4 ? "#D8EEF9" : "#B5DCF2"); rect(o, 1 + (ww >> 1), 1, q(2), wh, "#FFFEF7"); });
    // 변기
    const T = q(58), tx = p.w * (wide ? 0.035 : 0.0), ty = floor + q(12) - T * 1.3;
    put(p, tx, ty, T, T * 1.3, (o) => {
      const W = "#FFFEF7", D = "#D5E0E4", g = (x: number, y: number, w: number, h: number, c: string) => rect(o, 1 + Math.round(x * T), 1 + Math.round(y * T), Math.max(1, Math.round(w * T)), Math.max(1, Math.round(h * T)), c);
      g(0.1, 0, 0.62, 0.08, W); g(0.14, 0.08, 0.54, 0.42, W); g(0.6, 0.08, 0.08, 0.42, D); g(0.14, 0.08, 0.54, 0.02, D); g(0.2, 0.15, 0.12, 0.05, "#9FB2BB");
      for (let j = 0; j < T * 0.72; j++) { const u = j / (T * 0.72), hw = u < 0.55 ? T * 0.42 * Math.sqrt(1 - (u / 0.55) ** 2 * 0.72) : T * (0.2 + (u - 0.55) * 0.16); for (let i = -Math.round(hw); i <= hw; i++) dot(o, 1 + T * 0.46 + i, 1 + T * 0.56 + j, i > hw * 0.55 ? D : W); }
      for (let j = -T * 0.1; j <= T * 0.1; j++) { const hw = Math.sqrt(1 - (j / (T * 0.1)) ** 2) * T * 0.44; for (let i = -Math.round(hw); i <= hw; i++) dot(o, 1 + T * 0.46 + i, 1 + T * 0.56 + j, Math.abs(i) < hw * 0.72 && Math.abs(j) < T * 0.055 ? "#9FD6E8" : "#F9C9D3"); }
    });
    // 휴지 걸이
    const hx = p.w * (wide ? 0.295 : 0.31), hy = floor - q(wide ? 27 : 34);
    put(p, hx, hy, q(18), q(24), (o) => { rect(o, 1, 1, q(18), q(3), "#9FB2BB"); disc(o, q(9) + 1, q(9), q(8), "#FFFEF7"); disc(o, q(9) + 1, q(9), q(3), "#D9B48C"); rect(o, 1 + q(1), q(9), q(8), q(15), "#FFFEF7"); for (let y = q(14); y < q(23); y += q(5)) rect(o, 1 + q(2), y, q(6), 1, "#D5E0E4"); });
    // 샤워기와 물방울
    const sx = p.w * 0.93, sy = p.h * (wide ? 0.1 : 0.27);
    rect(p, Math.round(sx), Math.round(sy), q(3), Math.round(p.h * (wide ? 0.42 : 0.26)), "#9FB2BB"); rect(p, Math.round(sx - q(16)), Math.round(sy), q(18), q(3), "#9FB2BB");
    put(p, sx - q(24), sy + q(2), q(16), q(7), (o) => { for (let j = 0; j < q(7); j++) rect(o, 1 + Math.round((1 - j / q(7)) * q(5)), 1 + j, q(16) - 2 * Math.round((1 - j / q(7)) * q(5)), 1, j > q(4) ? "#CBD6DB" : "#E9F0F2"); });
    for (let k = 0; k < 9; k++) rect(p, Math.round(sx - q(23) + (k % 3) * q(6) + (k % 2) * q(2)), Math.round(sy + q(13) + Math.floor(k / 3) * q(9) + (k % 2) * q(3)), 1, q(4), "#79BCE0");
    // 고무 오리와 비눗방울
    const d = q(20), dx = p.w * (wide ? 0.3 : 0.86) - d / 2, dy = p.h * (wide ? 0.93 : 0.745) - d * 0.8;
    put(p, dx, dy, d * 1.15, d, (o) => { disc(o, d * 0.5, d * 0.68, d * 0.42, "#F9D65C", 0.7); disc(o, d * 0.72, d * 0.34, d * 0.27, "#F9D65C"); rect(o, Math.round(d * 0.94), Math.round(d * 0.34), q(4), q(3), "#F0974E"); disc(o, d * 0.42, d * 0.66, d * 0.18, "#EDC040", 0.7); dot(o, d * 0.8, d * 0.3, "#3F4A57"); if (d > 14) dot(o, d * 0.8, d * 0.3 + 1, "#3F4A57"); });
    for (let k = 0; k < 9; k++) { const x = p.w * (wide ? 0.02 + r() * 0.36 : r()), y = p.h * (wide ? 0.08 + r() * 0.4 : 0.15 + r() * 0.4), R = q(2 + r() * 4); disc(p, x, y, R - 0.6, "#F2FCFD"); ring(p, x, y, R, "#A9D6E6"); dot(p, x - R * 0.4, y - R * 0.4, "#FFFFFF"); }
  },

  // 쓰레기장: 쓰레기 산, 드럼통, 봉투, 타이어, 냉장고와 파리
  dump(p, r, m, wide) {
    const q = scale(m), g = p.h * (wide ? 0.66 : 0.6);
    rect(p, 0, 0, p.w, p.h, "#CDB78F"); // 빈 칸이 없게 땅 색을 먼저 깐다
    fade(p, ["#B9CFC4", "#CBDAC9", "#DDE3CC", "#ECE8CF"], 0, g);
    for (let k = 0; k < 3; k++) cloud(p, p.w * (0.2 + k * 0.33), p.h * (0.12 + (k % 2) * 0.09), m * 0.28, "#DCE6D8", "#C6D5C6");
    const hill = (x: number, peaks: number[][]) => peaks.reduce((h, [cx, w, top]) => Math.max(h, top * Math.exp(-(((x / p.w - cx) / w) ** 2))), 0) * m + Math.sin(x / (m * 0.03)) * m * 0.006 + Math.sin(x / (m * 0.09)) * m * 0.01;
    const heap = (peaks: number[][], base: number, c: string, l: string, s: string) => { for (let x = 0; x < p.w; x++) { const top = Math.round(base - hill(x, peaks)); for (let y = top; y < base + 2; y++) dot(p, x, y, y - top < 2 ? l : (x * 7 + y * 5) % 23 === 0 || (y - top > m * 0.08 && dither(x, y) < 0.25) ? s : c); } };
    heap([[0.2, 0.22, 0.34], [0.62, 0.2, 0.26], [0.95, 0.16, 0.38]], g, "#AFB99C", "#C3CBAF", "#9BA689");
    heap([[0.02, 0.2, 0.36], [0.36, 0.1, 0.14], [0.98, 0.15, 0.24]], g + m * 0.03, "#A98F6C", "#C3AA85", "#93795A");
    // 땅
    for (let y = Math.round(g + m * 0.02); y < p.h; y++) for (let x = 0; x < p.w; x++) dot(p, x, y, (x * 3 + y * 17) % 41 === 0 ? "#B29A74" : "#CDB78F");
    for (let k = 0; k < 9; k++) { const x = r() * p.w, y = g + m * 0.07 + r() * (p.h - g), R = m * (0.05 + r() * 0.09); disc(p, x, y, R, "#DAC7A2", 0.28); }
    disc(p, p.w * (wide ? 0.24 : 0.88), p.h * (wide ? 0.93 : 0.73), m * 0.075, "#A5B886", 0.3); disc(p, p.w * (wide ? 0.23 : 0.87), p.h * (wide ? 0.925 : 0.727), m * 0.04, "#BFD09C", 0.25);
    for (let k = 0; k < p.w / 9; k++) { const x = r() * p.w, y = g + m * 0.04 + r() * (p.h - g) * 0.9, c = r() < 0.5 ? "#8FB06C" : "#7A9C5C"; for (let i = -1; i <= 1; i++) line(p, x, y, x + i * q(2), y - q(4 + r() * 3), c); }
    const at = (fx: number, fy: number, w: number, h: number, draw: (o: Pic, w: number, h: number) => void) => { const W = q(w), H = q(h); put(p, p.w * fx, p.h * fy - H, W, H, (o) => draw(o, W, H)); };
    const bag = (c: string, l: string) => (o: Pic, w: number, h: number) => { disc(o, w / 2 + 0.5, h * 0.62, w * 0.48, c, (h * 0.42) / (w * 0.48)); rect(o, Math.round(w * 0.42), Math.round(h * 0.08), Math.max(2, Math.round(w * 0.2)), Math.round(h * 0.25), c); rect(o, Math.round(w * 0.3), 1, Math.max(2, Math.round(w * 0.45)), Math.max(1, Math.round(h * 0.1)), c); rect(o, Math.round(w * 0.38), Math.round(h * 0.2), Math.max(2, Math.round(w * 0.28)), Math.max(1, Math.round(h * 0.07)), "#E58A84"); line(o, w * 0.25, h * 0.55, w * 0.35, h * 0.42, l, Math.max(1, Math.round(w * 0.07))); };
    const tire = (o: Pic, w: number, h: number) => { disc(o, w / 2 + 0.5, h / 2 + 0.5, w / 2, "#5C6470"); ring(o, w / 2 + 0.5, h / 2 + 0.5, w * 0.38, "#7D8794"); disc(o, w / 2 + 0.5, h / 2 + 0.5, w * 0.24, "#C9CCC4"); disc(o, w / 2 + 0.5, h / 2 + 0.5, w * 0.1, "#8E959C"); };
    const fridge = (o: Pic, w: number, h: number) => { rect(o, 1, 1, w, h, "#E9EFE9"); rect(o, 1 + w - Math.max(1, Math.round(w * 0.14)), 1, Math.max(1, Math.round(w * 0.14)), h, "#C3CFC9"); rect(o, 1, Math.round(h * 0.36), w, 1, "#8FA19B"); for (const y of [0.16, 0.46]) rect(o, 1 + Math.round(w * 0.12), Math.round(h * y), Math.max(1, Math.round(w * 0.08)), Math.round(h * 0.14), "#8FA19B"); disc(o, w * 0.5, h * 0.72, w * 0.16, "#D9A878", 0.8); rect(o, 1 + Math.round(w * 0.5), Math.round(h * 0.14), Math.round(w * 0.22), Math.round(h * 0.1), "#F6D36F"); };
    const drum = (o: Pic, w: number, h: number) => { rect(o, 1, 1 + Math.round(h * 0.08), w, Math.round(h * 0.88), "#7FAE9B"); rect(o, 1 + Math.round(w * 0.76), 1 + Math.round(h * 0.08), Math.round(w * 0.24), Math.round(h * 0.88), "#659382"); disc(o, w / 2 + 0.5, h * 0.09 + 1, w / 2, "#4E7466", 0.2); for (const y of [0.36, 0.66]) rect(o, 1, Math.round(h * y), w, Math.max(1, Math.round(h * 0.05)), "#A4CBB9"); disc(o, w * 0.3, h * 0.55, w * 0.13, "#C08A58"); disc(o, w * 0.52, h * 0.84, w * 0.1, "#C08A58"); };
    const box = (o: Pic, w: number, h: number) => { rect(o, 1, 1, w, h, "#DDB27C"); rect(o, 1 + Math.round(w * 0.78), 1, Math.round(w * 0.22), h, "#C39460"); rect(o, 1 + Math.round(w * 0.32), 1, Math.max(1, Math.round(w * 0.16)), Math.round(h * 0.5), "#F3DDB4"); rect(o, 1, 1, w, 1, "#EFCB9A"); };
    if (wide) {
      at(0.13, 0.66, 30, 50, fridge); at(0.0, 0.52, 30, 30, tire); at(0.25, 0.71, 26, 26, bag("#6B7284", "#8F97A8")); at(0.02, 0.8, 30, 40, drum); at(0.145, 0.8, 34, 34, bag("#5B6274", "#8189A0")); at(0.28, 0.83, 24, 20, box); at(0.03, 0.96, 32, 32, tire);
      at(0.87, 0.55, 26, 26, bag("#5B6274", "#8189A0")); at(0.92, 0.66, 28, 28, tire); at(0.79, 0.64, 24, 20, box);
    } else {
      at(0.02, 0.56, 28, 46, fridge); at(0.2, 0.6, 26, 26, bag("#6B7284", "#8F97A8")); at(-0.03, 0.68, 32, 42, drum); at(0.16, 0.71, 34, 34, bag("#5B6274", "#8189A0")); at(0.0, 0.76, 30, 30, tire);
      at(0.78, 0.55, 30, 30, tire); at(0.72, 0.62, 28, 22, box); at(0.86, 0.66, 30, 30, bag("#5B6274", "#8189A0"));
    }
    // 냄새와 파리
    for (const [fx, fy] of wide ? [[0.09, 0.33], [0.24, 0.49], [0.33, 0.52]] : [[0.12, 0.33], [0.24, 0.44], [0.9, 0.39]]) for (let j = 0; j < q(20); j++) if (j % 7 < 5) rect(p, Math.round(p.w * fx + Math.sin(j / Math.max(1.5, q(3))) * q(2)), Math.round(p.h * fy + j), Math.max(1, q(1.5)), 1, "#8FB06C");
    for (let k = 0; k < 9; k++) { const x = Math.round(p.w * (wide ? 0.03 + r() * 0.32 : r())), y = Math.round(p.h * (0.3 + r() * 0.3)); dot(p, x, y, "#3F4A57"); if (m > 80) { dot(p, x + 1, y, "#3F4A57"); dot(p, x - 1, y - 1, "#FFFFFF"); dot(p, x + 2, y - 1, "#FFFFFF"); } }
  },
};
