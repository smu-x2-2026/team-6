// 나의 미생물 만나기의 장면: 큰 손 위의 미생물과, 쓰다듬고 집는 왼손.
// 화면(React)과 따로 움직이는 애니메이션이라 DOM을 직접 다룬다. 길이 단위는 도트(1칸 = 3px).
import { GRAB_SOUND, MEET, soundOf } from "@/lib/meet";
import { play as playSound } from "../sound";
import { paintWall, shadowOf, type Outfit } from "@/lib/decor";
import { drawLook, LOOK_H, LOOK_W, type Look } from "@/lib/look";
import { glovedHand, hatOn, show } from "./paint";

const U = 3;
const SKIN = "#FBE1D8", SKIN_L = "#FFEFE9", SKIN_S = "#F4C9BD", SKIN_O = "#8B5560";

/** 손에 올릴 친구 하나. a는 평소 그림, b는 슬프거나 집혔을 때 그림. w, h는 그림의 칸 수, unit은 그 한 칸의 크기(px) */
export interface Friend { id: string; name: string; custom: boolean; a: string; b: string; w: number; h: number; unit: number }
/** wall 배경, big 큰 손(장갑 포함), hat 손가락 모자, floor 색소 얼룩, arm 왼팔, fist 왼손, air 방울 같은 효과 */
export interface SceneParts { scene: HTMLElement; wall: HTMLCanvasElement; big: HTMLCanvasElement; hat: HTMLCanvasElement; floor: HTMLCanvasElement; arm: HTMLCanvasElement; fist: HTMLImageElement; air: HTMLCanvasElement }
export interface SceneEvents { onSay: (id: string | null) => void; onReady: () => void; onFail: () => void }

type Ctx = CanvasRenderingContext2D;
type Draw = (g: Ctx, x: number, y: number, p: number) => void;
type PoseName = keyof typeof MEET.pose;
interface Pose { w: number; h: number; ay: number; th: number; tip: number[] }
interface Part { x: number; y: number; vx: number; vy: number; g: number; life: number; t: number; draw: Draw }
interface Puddle { x: number; y: number; t: number; seed: number }
interface Actor {
  f: Friend; el: HTMLButtonElement; box: HTMLElement; pic: HTMLImageElement;
  x: number; y: number; w: number; h: number; nap: number;
  ox: number; oy: number; rot: number; sx: number; sy: number; img: string | null; shown: string;
  dir: number; vy: number; flip: boolean; lean: number; hit: number; sad: number; drag: boolean;
  m: { t: number; done: Set<number> } | null; act: { k: number; t: number } | null;
  back: [number, number] | null; flee: [number, number, number] | null;
  hush: (() => void) | null; // 지금 나고 있는 이 친구의 소리를 끄는 함수
}
type At = (time: number, run: () => void) => void;
interface Motion { dur: number; run: (a: Actor, t: number, at: At, dt: number) => void }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const px = (g: Ctx, x: number, y: number, c: string, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
/** 글자로 그린 작은 그림(1글자 = 1칸) */
const art = (rows: string[], pal: Record<string, string>): Draw => (g, x, y) =>
  rows.forEach((r, j) => [...r].forEach((c, i) => { if (pal[c]) px(g, Math.round(x) + i - (r.length >> 1), Math.round(y) + j - (rows.length >> 1), pal[c]); }));
const SPARK: Draw = (g, x, y, p) => { const r = 2 + Math.round(p * 3); [[-r, -r], [0, -r - 1], [r, -r]].forEach(([i, j]) => px(g, x + i, y + j, "#22314D")); };
const HEART = art([" oo oo ", "orrorro", "orlrrro", " orrro ", "  oro  ", "   o   "], { o: "#6B2A42", r: "#E8637C", l: "#FFD9E0" });
const CRYSTAL = art(["  o  ", " owo ", "owwbo", " obo ", "  o  "], { o: "#5E7BB8", w: "#FFFEF7", b: "#CFE6FA" });
const DROP = art(["  o  ", " obo ", "obwbo", "obbbo", " ooo "], { o: "#26567E", b: "#9FD8F2", w: "#FFFEF7" });
const PROTEIN = art([" ooo  ", "ogglo ", "ogooo ", " oggoo", "oogggo", " oooo "], { o: "#1F5A45", g: "#6FD0A0", l: "#D3F3DC" });
const STAR = art(["  s  ", "  s  ", "ss ss", "  s  ", "  s  "], { s: "#D9A520" });
const bubble = (g: Ctx, x: number, y: number, r: number) => {
  const n = r < 2 ? 8 : Math.ceil(r * 7);
  for (let k = 0; k < n; k++) { const a = (k / n) * 6.283; px(g, x + Math.cos(a) * r, y + Math.sin(a) * r, "#5D9CC0"); }
  if (r > 1.6) px(g, x - r * 0.4, y - r * 0.4, "#FFFFFF");
};
const jig = (t: number, n: number) => Math.round(Math.sin(t * 40)) * n;

/** 내가 만든 미생물의 그림 두 장(평소, 슬플 때). 둘의 크기가 같도록 함께 잘라 낸다 */
export function lookImages(look: Look): { a: string; b: string; w: number; h: number } {
  const draw = (mood: "happy" | "sad") => {
    const c = document.createElement("canvas");
    c.width = LOOK_W; c.height = LOOK_H;
    const g = c.getContext("2d")!;
    let x0 = LOOK_W, y0 = LOOK_H, x1 = -1, y1 = -1;
    drawLook(look, mood, (x, y, color) => {
      g.fillStyle = color; g.fillRect(x, y, 1, 1);
      if (x >= 0 && y >= 0 && x < LOOK_W && y < LOOK_H) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    });
    return { c, box: [x0, y0, x1, y1] };
  };
  const a = draw("happy"), b = draw("sad");
  const x0 = Math.min(a.box[0], b.box[0]), y0 = Math.min(a.box[1], b.box[1]);
  const w = Math.max(1, Math.max(a.box[2], b.box[2]) - x0 + 1), h = Math.max(1, Math.max(a.box[3], b.box[3]) - y0 + 1);
  const cut = (from: HTMLCanvasElement) => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    c.getContext("2d")!.drawImage(from, -x0, -y0);
    return c.toDataURL();
  };
  return { a: cut(a.c), b: cut(b.c), w, h };
}

/** 포자가 된 B. subtilis */
function sporeImage(): string {
  const c = document.createElement("canvas");
  c.width = 17; c.height = 12;
  const g = c.getContext("2d")!;
  for (let y = 0; y < 12; y++)
    for (let x = 0; x < 17; x++) {
      const d = ((x - 8) / 8.4) ** 2 + ((y - 5.5) / 5.9) ** 2;
      if (d <= 1) px(g, x, y, d > 0.72 ? "#33216A" : d > 0.5 ? "#B7A3EC" : x < 8 && y < 5 ? "#FFFEF7" : "#E9E0FF");
    }
  return c.toDataURL();
}

/** 장면을 시작한다. 돌려주는 함수를 부르면 멈추고 치운다 */
export function startScene(el: SceneParts, friends: Friend[], decor: Outfit, events: SceneEvents): () => void {
  const still = matchMedia("(prefers-reduced-motion:reduce)"), wideQuery = matchMedia("(min-width:800px)");
  const floor = el.floor.getContext("2d")!, air = el.air.getContext("2d")!, arm = el.arm.getContext("2d")!;
  const POSE = MEET.pose as Record<PoseName, Pose>;
  const spore = sporeImage();
  let alive = true, raf = 0, last = 0, filled = "", run = 0;
  let W = 0, H = 0, X0 = 0, Y0 = 0, wx = 0, wy = 0, maxY = 0;
  let mask: (x: number, y: number) => boolean = () => false;
  let lim = { x0: 0, x1: 0, y0: 0, y1: 0 };
  let actors: Actor[] = [], parts: Part[] = [], puddles: Puddle[] = [];
  /** 왼손: rest 쉬기, go 다가가기, pet 쓰다듬기, hold 집기, drop 놓기, home 돌아가기 */
  const L = { dx: 0, dy: 0, mode: "rest", t: 0, dur: 0, pose: "" as PoseName | "", who: null as Actor | null, then: null as (() => void) | null, from: [0, 0], at: [0, 0] };

  const add = (p: Partial<Part> & Pick<Part, "x" | "y" | "draw">) => { if (parts.length < 260) parts.push({ t: 0, vx: 0, vy: 0, g: 0, life: 1, ...p }); };
  const wake = () => { if (!raf && alive) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  /* ---- 미생물이 설 수 있는 자리: 큰 손 위이면서, 왼손이 화면 밖으로 나가지 않고 닿을 수 있는 곳 ---- */
  async function readMask(name: string) {
    const i = new Image();
    i.src = `/hand/mask-${name}.png`;
    await i.decode();
    const c = document.createElement("canvas");
    c.width = i.width; c.height = i.height;
    const g = c.getContext("2d")!;
    g.drawImage(i, 0, 0);
    const d = g.getImageData(0, 0, i.width, i.height).data, w = i.width, h = i.height;
    return (x: number, y: number, x0: number, y0: number) => {
      x = Math.round(x) - x0; y = Math.round(y) - y0;
      return x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4] > 128;
    };
  }
  const on = (x: number, y: number, h = 20) =>
    x >= lim.x0 && x <= lim.x1 && y >= lim.y0 + h / 2 && y <= lim.y1 + h / 2 && mask(x, y) && mask(x - 4, y) && mask(x + 4, y) && mask(x, y - 4) && mask(x, y + 4);
  function onHand(x: number, y: number, h: number): [number, number] {
    for (let r = 0; r < W; r++)
      for (let k = 0; k < (r ? 24 : 1); k++) {
        const a = (k / 24) * Math.PI * 2, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r;
        if (on(X, Y, h)) return [X, Y];
      }
    return [W / 2, H / 2];
  }

  /* ---- 미생물마다의 모션. t = 지난 시간(초), at(시각, 할 일) = 한 번만 ---- */
  const M: Record<string, Motion> = {
    ecoli: { dur: 2, run(a, t, at, dt) {
      at(0, () => { a.dir = rnd(0, 1) < 0.5 ? -1 : 1; a.vy = rnd(-8, 8); });
      at(0.6, () => { a.dir *= -1; a.vy = rnd(-14, 14); });
      if (t < 0.6 || t > 1.15) {
        const v = 46 * a.dir * dt, w = a.vy * dt;
        if (on(a.x + v, a.y + w, a.h)) { a.x += v; a.y += w; } else { a.dir *= -1; a.vy *= -1; }
        a.flip = a.dir < 0; a.oy = jig(t / 2, 1);
        if (Math.random() < 0.35) add({ x: a.x - a.dir * 18, y: a.y + rnd(-5, 5), vx: -a.dir * 12, life: 0.35, draw: (g, x, y) => px(g, x, y, "#C98AA0", 3, 1) });
      } else { a.oy = -3; a.rot = (Math.floor((t - 0.6) / 0.09) % 4) * 90; }
    } },
    bsub: { dur: 2.8, run(a, t, at) {
      if (t < 0.4) { a.sx = 1 - t; a.sy = 1 - t * 0.6; } else if (t < 2.2) { a.img = spore; a.ox = t > 1.7 ? jig(t, 1) : 0; } else a.sx = a.sy = t < 2.4 ? 1.15 : 1;
      at(0.45, () => { for (let k = 0; k < 8; k++) add({ x: a.x, y: a.y + 4, vx: Math.cos(k * 0.785) * 26, vy: Math.sin(k * 0.785) * 20, life: 0.35, draw: (g, x, y) => px(g, x, y, "#8F76D2", 2, 2) }); });
      at(0.9, () => [-13, 13].forEach((d) => add({ x: a.x + d, y: a.y - 4, life: 0.7, draw: STAR })));
    } },
    cglu: { dur: 1.7, run(a, t, at) {
      if (t < 0.6) { a.sx = 1 - t * 0.6; a.ox = t > 0.35 ? jig(t, 1) : 0; } else a.sx = t < 0.8 ? 1.2 : t < 0.95 ? 0.95 : 1;
      at(0.6, () => {
        for (let k = 0; k < 7; k++) { const b = -2.9 + k * 0.44; add({ x: a.x + Math.cos(b) * 15, y: a.y - 4 + Math.sin(b) * 15, vx: Math.cos(b) * 34, vy: Math.sin(b) * 34, life: 0.25, draw: (g, x, y) => px(g, x, y, "#26356F", 2, 2) }); }
        for (let k = 0; k < 5; k++) add({ x: a.x, y: a.y - 8, vx: rnd(-26, 26), vy: rnd(-42, -24), g: 90, life: rnd(0.8, 1.1), draw: CRYSTAL });
      });
    } },
    smar: { dur: 1.6, run(a, t, at) {
      a.ox = t < 1 ? jig(t / 2, 1) : 0; a.sy = t < 1 ? 0.93 : 1; a.sx = t < 1 ? 1.07 : 1;
      at(0.1, () => puddles.push({ x: a.x, y: a.y + 5, t: 0, seed: rnd(0, 9) }));
      at(0.3, () => { for (let k = 0; k < 7; k++) add({ x: a.x, y: a.y - 2, vx: rnd(-30, 30), vy: rnd(-34, -12), g: 90, life: 0.7, draw: (g, x, y) => px(g, x, y, "#D8485C", 2, 2) }); });
    } },
    pen: { dur: 1.8, run(a, t, at) {
      a.sy = t < 0.3 ? 0.9 : t < 0.6 ? 1.08 : 1;
      at(0.3, () => {
        add({ x: a.x, y: a.y, life: 1.1, draw: (g, x, y, p) => {
          const r = 8 + p * 34, n = Math.round(r * 1.6);
          for (let k = 0; k < n; k++) { const b = (k / n) * 6.283, big = k % 3 === 0; px(g, x + Math.cos(b) * r, y + Math.sin(b) * r * 0.8, big ? "#2E7C6B" : "#5FB9A2", big ? 2 : 1, big ? 2 : 1); }
        } });
        for (const b of actors) {
          if (!MEET.penShy.includes(b.f.id) || b.drag) continue;
          const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
          if (d < 58) { b.sad = 1.8; b.flee = [((b.x - a.x) / d) * 20, ((b.y - a.y) / d) * 20, 0.7]; }
        }
      });
    } },
    yeast: { dur: 2, run(a, t) {
      a.sx = a.sy = 1 + Math.round(Math.sin(Math.min(1, t / 1.6) * 3.14) * 3) * 0.04;
      if (t < 1.6 && Math.random() < 0.24) {
        const r = rnd(0.8, 4);
        add({ x: a.x + rnd(-8, 8), y: a.y - 7, vy: -rnd(16, 30), life: rnd(0.8, 1.5), draw: (g, x, y, p) => {
          if (p > 0.88) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => px(g, x + i * (r + 1), y + j * (r + 1), "#5D9CC0"));
          else bubble(g, x + Math.sin(p * 9) * 2, y, r * Math.min(1, 0.4 + p * 2));
        } });
      }
    } },
    anig: { dur: 1.8, run(a, t) {
      a.ox = t < 0.9 ? jig(t, 1) : 0;
      if (t < 0.9) for (let k = 0; k < 2; k++) {
        const b = rnd(-3.3, 0.2);
        add({ x: a.x + Math.cos(b) * 10, y: a.y - 10 + Math.sin(b) * 8, vx: Math.cos(b) * 16 + 14, vy: Math.sin(b) * 22 - 4, g: 16, life: rnd(0.9, 1.8), draw: (g, x, y, p) => px(g, x + Math.sin(p * 7) * 2, y, "#3A302E", p < 0.6 ? 2 : 1, p < 0.6 ? 2 : 1) });
      }
    } },
    kpha: { dur: 2.1, run(a, t, at) {
      at(0, () => add({ x: a.x, y: a.y - 30, vy: 58, life: 0.42, draw: DROP }));
      if (t > 0.42 && t < 1) { a.sy = Math.floor(t * 10) % 2 ? 0.9 : 1.06; a.sx = 2 - a.sy; } else if (t > 1 && t < 1.25) a.sx = a.sy = 1.14;
      at(1.2, () => [-1, 0, 1].forEach((d) => add({ x: a.x + d * 8, y: a.y - 6, vx: d * 22 + 4, vy: -34, g: 70, life: 1.1, draw: PROTEIN })));
    } },
    mine: { dur: 1.3, run(a, t, at) {
      const h = (t % 0.6) / 0.6;
      if (t < 1.2) { a.oy = -Math.sin(h * 3.14) * 11; a.sy = h < 0.12 ? 0.88 : 1.03; a.sx = 2 - a.sy; }
      at(0.15, () => add({ x: a.x - 11, y: a.y - 16, vy: -14, life: 0.9, draw: HEART }));
      at(0.75, () => add({ x: a.x + 11, y: a.y - 16, vy: -14, life: 0.9, draw: HEART }));
    } },
  };
  const motionOf = (a: Actor) => (a.f.custom ? M.mine : (M[a.f.id] ?? M.mine));

  /* ---- 왼손. 자세가 바뀌어도 손목과 팔은 같고 손가락만 바뀐다. 누르면 검지로 머리를 쓰다듬고, 끌면 위에서 집어 올린다 ---- */
  /** 손끝이 닿는 자리: 쓰다듬을 때는 머리 위, 집을 때는 머리 꼭대기 가운데 */
  const touch = (a: Actor, n: PoseName) => (n === "pinch" ? [a.x, a.y - a.h / 2 + 2 - (a.drag ? 3 : 0)] : [a.x - 2, a.y - a.h / 2 + 1]);
  const aim = (a: Actor, n: PoseName) => { const p = POSE[n], [x, y] = touch(a, n); return [x - p.tip[0] - wx, y - p.tip[1] + p.ay - wy]; };
  function pose(n: PoseName) {
    if (L.pose === n) return;
    L.pose = n;
    el.fist.src = `/hand/left-${n}.png`;
    el.fist.style.width = `${POSE[n].w * U}px`;
  }
  const flush = () => { if (L.then) { const f = L.then; L.then = null; f(); } };
  /** 미생물마다 다른 소리. 같은 친구를 또 누르면 앞의 소리는 끄고 새로 낸다 */
  const quiet = (a: Actor) => { a.hush?.(); a.hush = null; };
  const sing = (a: Actor) => { quiet(a); a.hush = playSound(soundOf(a.f.id)); };
  function begin(a: Actor) {
    sing(a); // 모션이 시작되는 순간에 맞춰 소리가 난다
    a.hit = 0.3; a.act = null; a.m = { t: 0, done: new Set() };
    a.el.classList.add("busy");
    add({ x: a.x, y: a.y - a.h / 2 - 3, life: 0.22, draw: SPARK });
    wake();
  }
  function grab(a: Actor) {
    if (still.matches) return;
    flush();
    L.who = a; L.mode = "hold"; L.t = 0;
    pose("open"); wake();
  }
  function letGo() { if (L.mode === "hold") { L.mode = "drop"; L.t = 0; pose("open"); wake(); } }
  function moveHand(dt: number): boolean {
    if (L.mode === "rest") return false;
    L.t += dt;
    if (L.mode === "go" && L.who) {
      pose(L.t < 0.07 ? "half" : "point");
      const to = aim(L.who, "point"), p = Math.min(1, L.t / L.dur), e = 1 - (1 - p) * (1 - p);
      L.dx = L.from[0] + (to[0] - L.from[0]) * e; L.dy = L.from[1] + (to[1] - L.from[1]) * e;
      if (p >= 1) { L.mode = "pet"; L.t = 0; L.at = [to[0], to[1]]; flush(); }
    } else if (L.mode === "pet") {
      // 팔은 멈추고 검지만 굽혀 머리를 두 번 쓰다듬는다
      pose(L.t < 0.48 && Math.floor(L.t / 0.12) % 2 === 0 ? "bend" : "point");
      L.dx = L.at[0]; L.dy = L.at[1];
      if (L.t > 0.62) { L.mode = "home"; L.t = 0; L.from = [L.dx, L.dy]; }
    } else if (L.mode === "hold" && L.who) {
      const to = aim(L.who, "pinch"), k = Math.min(1, dt * 22);
      L.dx += (to[0] - L.dx) * k; L.dy += (to[1] - L.dy) * k;
      if (L.t > 0.08 && Math.hypot(to[0] - L.dx, to[1] - L.dy) < 4) pose("pinch");
    } else if (L.mode === "drop") {
      // 손가락을 벌려 놓아준 뒤 돌아간다
      if (L.t > 0.16) { L.mode = "home"; L.t = 0; L.from = [L.dx, L.dy]; }
    } else {
      if (L.pose === "point" || L.pose === "bend") pose("half"); else if (L.t > 0.08) pose("rest");
      const p = Math.min(1, L.t / 0.38), e = p * p * (3 - 2 * p);
      L.dx = L.from[0] * (1 - e); L.dy = L.from[1] * (1 - e);
      if (p >= 1) { L.mode = "rest"; L.dx = L.dy = 0; pose("rest"); }
    }
    return true;
  }
  /** 손은 화면 밖으로 나가지 않는다. 팔만 왼쪽 끝으로 이어진다 */
  function handAt(): [number, number, Pose] {
    const P = POSE[L.pose || "rest"], bob = L.mode === "rest" && !still.matches ? Math.floor(performance.now() / 800) % 2 : 0;
    return [Math.max(Math.min(0, wx), Math.min(W - P.w, wx + Math.round(L.dx))), Math.max(P.ay, Math.min(H - P.h + P.ay, wy + Math.round(L.dy) + bob)), P];
  }
  /** 팔: 어떤 자세에서도 같은 굵기, 같은 기울기(두 칸에 한 칸씩 내려감)로 그려서 계단이 고르다 */
  function paintHand() {
    const [hx, hy, P] = handAt(), g = arm;
    el.fist.style.transform = `translate(${hx * U}px,${(hy - P.ay) * U}px)`;
    g.clearRect(0, 0, W, H);
    for (let x = hx - 1; x >= 0; x--) {
      const y0 = hy + ((hx - x) >> 1), y1 = y0 + P.th - 1;
      px(g, x, y0, SKIN, 1, P.th); px(g, x, y0 + 1, SKIN_L); px(g, x, y1 - 1, SKIN_S);
      if ((x + y1) % 2 === 0) px(g, x, y1 - 2, SKIN_S);
      px(g, x, y0, SKIN_O); px(g, x, y1, SKIN_O);
    }
  }

  /* ---- 가만히 있을 때의 작은 움직임: 폴짝, 꼼지락, 돌아보기 ---- */
  function idle(a: Actor, dt: number) {
    if (still.matches) return;
    if (a.m || a.drag || a.back || a.flee) { a.act = null; return; }
    if (!a.act) {
      if ((a.nap -= dt) > 0) return;
      a.nap = rnd(2.5, 6);
      a.act = { k: Math.floor(Math.random() * 3), t: 0 };
      if (a.act.k === 2) a.flip = !a.flip;
    }
    const c = a.act, t = (c.t += dt);
    if (c.k === 0) {
      const p = t / 0.4;
      if (p >= 1) a.act = null; else { a.oy = -Math.round(Math.sin(p * 3.14) * 3); a.sy = p < 0.15 || p > 0.9 ? 0.92 : 1.04; a.sx = 2 - a.sy; }
    } else if (c.k === 1) { if (t > 0.6) a.act = null; else a.ox = Math.floor(t / 0.15) % 2 ? 1 : -1; }
    else if (t > 0.16) a.act = null; else a.sx = 0.85;
  }

  /* ---- 만들고 그리기 ---- */
  /** held = 이미 왼손이 집고 있을 때. 아니면 왼손이 먼저 다가가서 쓰다듬은 뒤에 모션이 시작된다 */
  function play(a: Actor, held = false) {
    events.onSay(a.f.id);
    if (still.matches) { sing(a); add({ x: a.x, y: a.y - a.h / 2 - 5, life: 1, draw: HEART }); wake(); return; }
    if (held) { begin(a); letGo(); return; }
    flush();
    pose("half");
    const to = aim(a, "point");
    L.who = a; L.then = () => begin(a); L.mode = "go"; L.t = 0; L.from = [L.dx, L.dy];
    L.dur = Math.max(0.16, Math.min(0.34, Math.hypot(to[0] - L.dx, to[1] - L.dy) / 380));
    wake();
  }
  function make(f: Friend, slot: number[]): Actor {
    const b = document.createElement("button");
    b.type = "button"; b.className = "mic";
    b.setAttribute("aria-label", `${f.name} 만지기`);
    const shadow = document.createElement("i"), box = document.createElement("span"), pic = document.createElement("img");
    pic.alt = ""; pic.draggable = false;
    box.append(pic); b.append(shadow, box);
    const w = (f.w * f.unit) / U, h = (f.h * f.unit) / U, [x, y] = onHand(Math.min(slot[0] + X0, W - w / 2 - 2), slot[1] + Y0, h); // 화면 오른쪽 끝에 걸쳐 잘리지 않게
    const a: Actor = { f, el: b, box, pic, x, y, w, h, nap: rnd(0.5, 4), ox: 0, oy: 0, rot: 0, sx: 1, sy: 1, img: null, shown: "", dir: 1, vy: 0, flip: false, lean: 0, hit: 0, sad: 0, drag: false, m: null, act: null, back: null, flee: null, hush: null };
    b.style.width = `${Math.max(48, w * U)}px`; b.style.height = `${Math.max(48, h * U)}px`;
    shadow.style.width = `${Math.round((w * U * 0.55) / 3) * 3}px`;
    let start: number[] | null = null;
    b.onpointerdown = (e) => {
      if (e.button) return;
      try { b.setPointerCapture(e.pointerId); } catch { /* 지원하지 않는 기기 */ }
      start = [e.clientX, e.clientY, a.x, a.y];
    };
    b.onpointermove = (e) => {
      if (!start) return;
      const z = el.scene.getBoundingClientRect().width / W, dx = (e.clientX - start[0]) / z, dy = (e.clientY - start[1]) / z;
      if (!a.drag && Math.hypot(dx, dy) < 2) return;
      if (!a.drag) { a.drag = true; a.m = null; quiet(a); playSound(GRAB_SOUND); a.lean = 0; b.classList.remove("busy"); b.classList.add("drag"); events.onSay(f.id); grab(a); wake(); }
      // 왼손이 화면 안에서 집을 수 있는 곳까지만 끌린다
      const p = POSE.pinch;
      a.lean = start[2] + dx - a.x;
      a.x = Math.max(p.tip[0], Math.min(W - 9, start[2] + dx));
      a.y = Math.max(p.tip[1] + a.h / 2 + 1, Math.min(maxY - 6, H - (p.h - p.tip[1]) + a.h / 2 + 1, start[3] + dy));
    };
    const end = (e: PointerEvent) => {
      if (!start) return;
      start = null;
      if (a.drag) {
        a.drag = false; b.classList.remove("drag");
        const [X, Y] = onHand(a.x, a.y, a.h);
        a.back = [X, Y];
        if (e.type === "pointerup") play(a, L.mode === "hold" && Math.hypot(X - a.x, Y - a.y) < 1);
        letGo();
      } else if (e.type === "pointerup") play(a);
      wake();
    };
    b.onpointerup = end; b.onpointercancel = end;
    b.onclick = (e) => { if (e.detail === 0) play(a); };
    b.onkeydown = (e) => {
      const d = ({ ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, -4], ArrowDown: [0, 4] } as Record<string, number[]>)[e.key];
      if (!d) return;
      e.preventDefault();
      if (on(a.x + d[0], a.y + d[1], a.h)) { a.x += d[0]; a.y += d[1]; }
      events.onSay(f.id); wake();
    };
    el.scene.append(b);
    return a;
  }
  function paint(a: Actor) {
    const s = (n: number) => Math.round(n) * U, bw = Math.max(48, a.w * U), bh = Math.max(48, a.h * U), lift = a.drag ? -3 : 0;
    a.el.style.transform = `translate(${s(a.x) - Math.round(bw / 2)}px,${s(a.y + a.h / 2) - bh}px)`;
    a.el.style.zIndex = String(10 + Math.round(a.y));
    a.box.style.transformOrigin = a.rot ? "50% 50%" : "50% 100%";
    a.box.style.transform = `translate(${s(a.ox)}px,${s(a.oy + lift)}px) rotate(${a.rot}deg) scale(${(a.flip ? -1 : 1) * a.sx},${a.sy})`;
    const src = a.img ?? (a.sad > 0 || a.drag ? a.f.b : a.f.a);
    if (a.shown !== src) { a.shown = src; a.pic.src = src; a.pic.style.width = a.img ? "51px" : `${a.w * U}px`; }
  }
  function frame(now: number) {
    raf = 0;
    if (!alive) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let live = parts.length > 0 || puddles.length > 0;
    if (moveHand(dt)) live = true;
    for (const a of actors) {
      a.ox = a.oy = a.rot = 0; a.sx = a.sy = 1; a.img = null;
      idle(a, dt);
      if (a.back) { live = true; const [X, Y] = a.back, d = Math.hypot(X - a.x, Y - a.y), k = Math.min(1, (180 * dt) / (d || 1)); a.x += (X - a.x) * k; a.y += (Y - a.y) * k; if (d < 1) a.back = null; }
      if (a.flee) { live = true; const f = a.flee, vx = (f[0] * dt) / 0.7, vy = (f[1] * dt) / 0.7; if (on(a.x + vx, a.y + vy, a.h)) { a.x += vx; a.y += vy; } if ((f[2] -= dt) <= 0) a.flee = null; }
      if (a.sad > 0) { live = true; a.sad -= dt; }
      if (a.drag) { live = true; a.sx = 0.94; a.sy = 1.08; a.ox = Math.max(-2, Math.min(2, -a.lean)); a.oy = Math.floor(now / 170) % 2; a.lean = 0; }
      if (a.m && !a.back) {
        live = true;
        const m = a.m, k = motionOf(a);
        m.t += dt;
        k.run(a, m.t, (T, f) => { if (m.t >= T && !m.done.has(T)) { m.done.add(T); f(); } }, dt);
        if (m.t >= k.dur) { a.m = null; a.ox = a.oy = a.rot = 0; a.sx = a.sy = 1; a.img = null; a.el.classList.remove("busy"); }
      }
      // 쓰다듬는 동안 살짝 눌린다
      if (a.hit > 0) { a.hit -= dt; a.sy *= 0.92; a.sx *= 1.06; }
      paint(a);
    }
    paintHand();
    air.clearRect(0, 0, W, H); floor.clearRect(0, 0, W, H);
    parts = parts.filter((p) => (p.t += dt) < p.life);
    for (const p of parts) {
      if (!still.matches) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      p.draw(air, p.x, p.y, p.t / p.life);
    }
    puddles = puddles.filter((p) => (p.t += dt) < 4);
    for (const p of puddles) {
      const r = Math.min(1, p.t / 0.8) * 22, out = Math.max(0, (p.t - 2.4) / 1.6);
      for (let y = Math.trunc(-r); y <= r; y++)
        for (let x = Math.trunc(-r - 4); x <= r + 4; x++) {
          const b = Math.atan2(y, x), q = Math.hypot(x * 0.85, y * 1.25) / (r * (1 + 0.16 * Math.sin(b * 5 + p.seed) + 0.08 * Math.sin(b * 9)));
          if (q > 1) continue;
          const X = Math.round(p.x) + x, Y = Math.round(p.y) + y;
          if (!mask(X, Y)) continue;
          const n = ((X * 7 + Y * 13) % 16) / 16;
          if (n < out || (q > 0.82 && (X + Y) % 2)) continue;
          px(floor, X, Y, q > 0.6 ? "#F3A3AB" : "#E9808C");
        }
    }
    if (live || !still.matches) raf = requestAnimationFrame(frame);
  }

  /** 화면 크기에 맞춰 두 손과 미생물을 놓는다. 좁은 화면은 가운데 120칸에 큰 손을 두고 남는 폭은 양옆으로 나눈다 */
  async function fill() {
    const mine = ++run, name = wideQuery.matches ? "wide" : "tall", V = MEET.view[name];
    const box = el.scene.parentElement!;
    filled = `${box.clientWidth}x${box.clientHeight}`;
    W = Math.max(V.cw, Math.ceil(box.clientWidth / U)); H = Math.max(V.ch, Math.ceil(box.clientHeight / U)); // 올림: 배경이 화면 끝까지 덮여서 아래에 모눈이 비치지 않는다
    X0 = Math.round((W - V.cw) / 2); Y0 = H - V.ch;
    wx = V.wx + X0; wy = V.wy + Y0; maxY = V.maxY + Y0;
    el.scene.style.width = `${W * U}px`; el.scene.style.height = `${H * U}px`;
    el.scene.style.marginLeft = `${Math.floor((box.clientWidth - W * U) / 2)}px`;
    const pt = POSE.point, pn = POSE.pinch;
    lim = { x0: Math.max(pt.tip[0] + 2, pn.tip[0]), x1: W - Math.max(pn.w - pn.tip[0], pt.w - pt.tip[0] - 2) - 1, y0: Math.max(pt.tip[1] - 1, pn.tip[1] + 1), y1: H - (pt.h - pt.tip[1]) - 1 };
    for (const c of [el.floor, el.air, el.arm]) { c.width = W; c.height = H; }
    // 배경: 고른 그림이 장면 전체를 덮는다. 초록 모눈은 화면의 기본 바탕을 그대로 쓴다
    const paper = paintWall(decor.wall, W, H);
    el.wall.hidden = !paper;
    if (paper) show(el.wall, paper);
    el.scene.style.setProperty("--mshadow", shadowOf(decor.glove));
    el.big.style.left = `${X0 * U}px`; el.big.style.top = `${Y0 * U}px`; el.big.style.width = `${V.cw * U}px`; el.big.style.height = `${V.ch * U}px`;
    el.hat.hidden = true;
    Object.assign(L, { dx: 0, dy: 0, mode: "rest", then: null, who: null, pose: "" });
    pose("rest");
    for (const a of actors) { quiet(a); a.el.remove(); }
    actors = []; parts = []; puddles = [];
    paintHand();
    let read: Awaited<ReturnType<typeof readMask>>, hand: Awaited<ReturnType<typeof glovedHand>>;
    try { [read, hand] = await Promise.all([readMask(name), glovedHand(name, decor.glove)]); } catch { if (alive && mine === run) events.onFail(); return; }
    if (!alive || mine !== run) return; // 그사이 화면이 바뀌었거나 닫혔다
    show(el.big, hand);
    const hat = hatOn(name, decor.hat);
    if (hat) {
      show(el.hat, hat.pic);
      el.hat.hidden = false;
      el.hat.style.left = `${(X0 + hat.x) * U}px`; el.hat.style.top = `${(Y0 + hat.y) * U}px`; el.hat.style.width = `${hat.pic.w * U}px`; el.hat.style.height = `${hat.pic.h * U}px`;
    }
    const x0 = X0, y0 = Y0;
    mask = (x, y) => read(x, y, x0, y0);
    actors = friends.map((f, i) => make(f, V.slots[i % V.slots.length]));
    for (const a of actors) paint(a);
    events.onReady();
    wake();
  }
  const refill = () => { void fill(); };
  const watch = new ResizeObserver(([{ target: box }]) => { if (`${box.clientWidth}x${box.clientHeight}` !== filled) refill(); }); // 화면 크기나 배율이 바뀌면 다시 놓는다
  wideQuery.addEventListener("change", refill);
  watch.observe(el.scene.parentElement!);
  refill();

  return () => {
    alive = false;
    if (raf) cancelAnimationFrame(raf);
    wideQuery.removeEventListener("change", refill);
    watch.disconnect();
    for (const a of actors) { quiet(a); a.el.remove(); }
  };
}
