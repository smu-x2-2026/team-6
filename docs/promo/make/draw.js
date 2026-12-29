// 시각을 넣으면 늘 같은 그림이 나온다. 도트는 정수배로만 키운다.
import { DECOR, dressHand, drawHat, paintWall, shadowOf } from "/lib/decor.ts";
import SIZES from "/data/sprites.json" with { type: "json" };
import { BEAT, COLOR as C, FPS, FRIENDS, H, HERO, LENGTH, SCENES, SLOW, STILLS, W, WIPES, WORDS } from "./plan.js";

const main = document.getElementById("c").getContext("2d");
const JUA = "Jua", DOT = "NeoDunggeunmo", img = {};
const clamp = (x) => Math.max(0, Math.min(1, x));
const back = (p) => { p = clamp(p); return 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2; }; // 살짝 넘쳤다 돌아온다
const ease = (p) => 1 - (1 - clamp(p)) ** 3;
/** at초에 시작해 dur초 동안 from칸 떨어진 곳에서 제자리로 온다. 도트 한 칸 단위. 아직이면 null */
const come = (l, at, from, dur = 0.28) => (l < at ? null : Math.round((1 - back((l - at) / dur)) * from));
const px = (v, u) => (v === null ? null : v * u);
/** 박자에 맞춰 폴짝: 박이 시작할 때 뛴다 */
const hop = (t, n = 2, late = 0) => { const p = (((t / BEAT - late) % 1) + 1) % 1; return p < 0.5 ? -Math.round(Math.sin(p * 2 * Math.PI) * n) : 0; };
const load = async (key, url) => { const i = new Image(); i.src = url; await i.decode(); img[key] = i; };
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const toCanvas = (p) => { const c = canvas(p.w, p.h); c.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(p.d), p.w, p.h), 0, 0); return c; };

/* 도트 층: 한 칸이 u px인 작은 종이에 그린 뒤 u배로 키운다 */
function dots(u, paint) {
  const c = canvas(Math.ceil(W / u), Math.ceil(H / u)), g = c.getContext("2d");
  g.imageSmoothingEnabled = false; paint(g, c.width, c.height);
  main.imageSmoothingEnabled = false; main.drawImage(c, 0, 0, c.width * u, c.height * u);
}
const paper = (g, w, h) => {
  g.fillStyle = C.paper; g.fillRect(0, 0, w, h); g.fillStyle = C.grid;
  for (let x = 3; x < w; x += 8) g.fillRect(x, 0, 1, h);
  for (let y = 3; y < h; y += 8) g.fillRect(0, y, w, 1);
};
const mid = (g, name, x, y) => { const i = img[name]; g.drawImage(i, Math.round(x - i.width / 2), Math.round(y - i.height / 2)); };
const foot = (g, name, x, y) => { const i = img[name]; g.drawImage(i, Math.round(x - i.width / 2), Math.round(y - i.height)); };

/* 게임 버튼과 이름표: 모서리는 그대로 두고 가운데만 늘린다 */
const EDGE = { 1: [3, 5, 5, 3], 2: [3, 3, 5, 3], 3: [3, 3, 5, 3], 4: [3, 3, 5, 3], 7: [3, 3, 3, 3], 9: [2, 2, 2, 2], 10: [2, 2, 2, 2], 11: [4, 6, 6, 4] };
function plate(n, x, y, w, h, u = 6) {
  const i = img[`ui-${n}`], [t, r, b, l] = EDGE[n], sx = [0, l, i.width - r, i.width], sy = [0, t, i.height - b, i.height], dx = [x, x + l * u, x + w - r * u, x + w], dy = [y, y + t * u, y + h - b * u, y + h];
  main.imageSmoothingEnabled = false;
  for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) main.drawImage(i, sx[a], sy[c], sx[a + 1] - sx[a], sy[c + 1] - sy[c], dx[a], dy[c], dx[a + 1] - dx[a], dy[c + 1] - dy[c]);
}
/** 글 한 줄. x는 왼쪽(또는 가운데), y는 글자 가운데 높이. 가로 폭을 돌려준다 */
function text(s, x, y, size, { font = JUA, color = C.ink, align = "left", drop = 0 } = {}) {
  main.font = `${size}px ${font}`; main.textAlign = align; main.textBaseline = "alphabetic";
  const m = main.measureText("가"), base = Math.round(y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  if (drop) { main.fillStyle = C.agar; main.fillText(s, x + drop, base + drop); }
  main.fillStyle = color; main.fillText(s, x, base);
  return main.measureText(s).width;
}
/** 배경 그림 위의 글: 흰 이름표를 깔고 쓴다 */
function sign(lines, x, y, size, show) {
  main.font = `${size}px ${JUA}`;
  const w = Math.max(...lines.map((s) => main.measureText(s).width)), step = size * 1.16;
  plate(9, x, y, Math.ceil((w + 108) / 6) * 6, Math.ceil((lines.length * step + 60) / 6) * 6);
  lines.forEach((s, k) => show[k] && text(s, x + 54, y + 30 + step * (k + 0.5), size));
}
function tag(s, cx, y, size, { n = 9, color = C.ink, u = 3 } = {}) {
  main.font = `${size}px ${DOT}`;
  const w = Math.ceil((main.measureText(s).width + 8 * u) / u) * u, h = size + 6 * u, x = Math.round(cx - w / 2);
  plate(n, x, y, w, h, u); text(s, x + 4 * u, y + h / 2, size, { font: DOT, color });
}
/** 글이 톡 튀어나온다. at초 전에는 그리지 않는다 */
function popText(str, x, y, size, l, at, opt = {}) {
  if (l < at) return;
  const k = 0.5 + 0.5 * back((l - at) / 0.24);
  main.save(); main.translate(x, y); main.scale(k, k); text(str, 0, 0, size, opt); main.restore();
}
const big = (lines, x, y, size, l, at) => lines.forEach((s, k) => popText(s, x, y + (k - (lines.length - 1) / 2) * size * 1.18, size, l, at[k], { drop: 9 }));
/** 버튼과 이름표처럼 도트로 된 것은 크기를 바꾸지 않고 자리만 옮긴다 */
const shift = (dx, dy, paint) => { if (dx === null || dy === null) return; main.save(); main.translate(dx, dy); paint(); main.restore(); };

/* 큰 손: 장갑과 모자는 게임 코드가 그린다. x, y는 손 그림의 왼쪽 위 */
const handPics = {};
function bigHand(g, skin, x, y) {
  const it = DECOR.hands.find((h) => h.id === skin);
  if (!handPics[skin]) {
    const i = img.hand, c = canvas(i.width, i.height), k = c.getContext("2d"); k.drawImage(i, 0, 0);
    const pic = dressHand({ w: i.width, h: i.height, d: k.getImageData(0, 0, i.width, i.height).data }, it.glove ?? "none", "wide");
    const [cx, top, width] = DECOR.hand.wide.finger, hat = it.hat && drawHat(it.hat, width);
    handPics[skin] = { hand: toCanvas(pic), hat: hat && { pic: toCanvas(hat.pic), x: Math.round(cx - hat.ax), y: Math.round(top - hat.ay) } };
  }
  const { hand, hat } = handPics[skin];
  g.drawImage(hand, x, y); if (hat) g.drawImage(hat.pic, x + hat.x, y + hat.y);
}
const onPalm = (g, name, x, y, skin, dy = 0) => { const w = Math.round(img[name].width * 0.55); g.fillStyle = shadowOf(DECOR.hands.find((h) => h.id === skin).glove ?? "none"); g.fillRect(Math.round(x - w / 2), y - (LEGS[name.split("-")[0]] ?? 1), w, 3); foot(g, name, x, y + dy); };
const LEGS = { bsub: 11, ecoli: 9, smar: 9 }; // 아래로 늘어진 털의 길이. 그림자는 털이 아니라 몸통 바로 아래에 둔다
const HAND = [-6, 24]; // 손이 놓이는 자리(6px 한 칸)

/* 접시 가까이 보기(10px 한 칸). 게임의 배치와 같다 */
const DX = 134, DY = 54, COLONY = [[-20, -14, 2], [20, 15, 2], [-17, 17, 1], [19, -16, 1], [-24, 3, 1], [3, 22, 1]];
const dish = (g, wash, mood, n, dy = 0) => {
  mid(g, `wash-${wash}`, DX, DY); mid(g, "dish-NA", DX, DY);
  for (const [x, y, r] of COLONY.slice(0, n)) mid(g, `${HERO}-dot${r}`, DX + x, DY + y);
  mid(g, `${HERO}-${mood}`, DX, DY + dy);
};

/** 게임의 고르기 버튼. on번째가 고른 버튼 */
function buttons(names, on, x, y, w, press = 0, cols = 2) {
  names.forEach((name, k) => {
    const X = x + (k % cols) * (w + 24), sel = k === on, Y = y + Math.floor(k / cols) * 132 + (sel ? press : 0);
    plate(sel ? 4 : 2, X, Y, w, 114, 6); text(name, X + w / 2, Y + 51, 54, { align: "center", color: sel ? "#fff" : C.ink });
  });
}

/** 교과서 같은 낱말 벽. drift만큼 옆으로 흐르고, fall초 동안 떨어진다. 주인공 이름의 가운데 자리를 돌려준다 */
function wordWall({ drift = 0, mark = 1, fall = 0, hero = true } = {}) {
  let hit = null; main.font = `80px ${DOT}`; main.textAlign = "left"; main.textBaseline = "alphabetic";
  WORDS.forEach((row, k) => {
    let x = -60 - (k % 3) * 130 + Math.round(drift * (k % 2 ? 1 : -1) / 5) * 5, n = 0; const y = 118 + k * 152;
    for (const part of row.split(/(\*[^*]+\*| {2,})/)) {
      const star = part.startsWith("*"), word = part.replaceAll("*", ""), w = main.measureText(word).width;
      if (star) {
        hit = [x + w / 2, y - 26];
        if (hero) { main.fillStyle = C.agar; main.fillRect(x - 16, y - 76, Math.round((w + 32) * mark / 10) * 10, 100); main.fillStyle = mark > 0.5 ? C.ink : "#9FAFBC"; main.fillText(word, x, y); }
      } else {
        const wait = ((k * 5 + n * 3) % 7) * 0.035, f = Math.max(0, fall - wait); // 낱말마다 조금씩 다르게 떨어진다
        main.fillStyle = "#9FAFBC"; main.fillText(word, x, y + Math.round((f * f * 6200) / 5) * 5);
      }
      x += w; n++;
    }
  });
  return hit;
}
const INVADERS = [[-30, -20, -8, -76], [33, -18, 70, -20], [-26, 22, -8, 76]]; // 자리와, 들어오는 쪽
const invaders = (g, id, l, t, out = 0) => INVADERS.forEach(([x, y, fx, fy], k) => {
  if (l < k * 0.2) return;
  const p = 1 - ease((l - k * 0.2) / 0.3) + ease(out) * 1.4;
  mid(g, `${id}-bad`, DX + x + fx * p, DY + y + fy * p + (out ? 0 : hop(t, 1, k / 3)));
});
const twinkle = (g, t, list, x0 = 0, y0 = 0) => list.forEach(([x, y], k) => { if (Math.floor(t / BEAT + k * 0.5) % 3 !== 2) mid(g, "spark", x0 + x, y0 + y); });

const DRAW = {
  words(s, l) {
    dots(6, paper); wordWall({ drift: 40 - l * 20, mark: ease((l - 1.2) / 0.3) });
    main.font = `150px ${JUA}`; const w = Math.ceil((Math.max(...s.text.map((x) => main.measureText(x).width)) + 132) / 6) * 6;
    shift(0, px(come(l + 0.1, 0, 30), 6), () => plate(9, (W - w) / 2, 494, w, 432, 6));
    s.text.forEach((x, k) => popText(x, W / 2, 622 + k * 176, 150, l, k * 0.6 - 0.3, { align: "center" }));
  },
  raise(s, l, t) {
    const land = 0.72, jump = l < land ? -Math.round((1 - clamp((l - 0.42) / 0.3) ** 2) * 70) : l < land + 0.12 ? 1 : hop(t, 3);
    dots(12, (g, w, h) => {
      paper(g, w, h);
      if (l > land) { g.save(); g.beginPath(); g.arc(112, 45, ease((l - land) / 0.3) * 72, 0, 7); g.clip(); mid(g, "wash-violet", 112, 45); g.restore(); }
      if (l > 0.42) mid(g, `${HERO}-happy`, 112, 45 + jump);
      if (l > land + 0.1) twinkle(g, t, [[78, 20], [150, 22], [146, 70]]);
    });
    // 낱말은 떨어지고, 형광펜을 칠한 이름만 남아 친구의 이름표가 된다
    const from = wordWall({ drift: 40 - 48, fall: l, hero: l < 0.12 }), p = ease((l - 0.12) / 0.45);
    if (l >= 0.12) tag("B. subtilis", from[0] + (112 * 12 - from[0]) * p, Math.round((from[1] - 58 + (850 - from[1] + 58) * p) / 6) * 6, 80, { u: 6 });
    big(s.text, 96, 540, 146, l, [0.6, 0.85]);
  },
  title(s, l, t) {
    const size = 250, line = [486, 746], top = (k, ch) => { main.font = `${size}px ${JUA}`; const m = main.measureText("가"), c = main.measureText(ch); return (line[k] + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2 - c.actualBoundingBoxAscent) / 6; };
    const at = (k, before) => { main.font = `${size}px ${JUA}`; const w = main.measureText(s.text[k]).width; return (W / 2 - w / 2 + main.measureText(before).width) / 6; };
    const stand = [["pen", at(0, "P") - 15, top(0, "P") + 1], ["yeast", at(0, "Pe") + 14, top(0, "t") + 1], ["cglu", at(0, "Pet yo") - 8, top(0, "o") + 2], ["kpha", at(0, "Pet you") + 20, top(0, "u") + 1], ["ecoli", at(1, "c") - 12, top(1, "c") + 9], [HERO, at(1, "colony pet") + 12, top(1, "!") + 10]];
    dots(6, (g, w, h) => {
      paper(g, w, h); // 친구들이 하나씩 떨어져 글자 위에 올라선다
      stand.forEach(([id, x, y], k) => { const land = 0.6 + k * 0.12, p = clamp((l - land + 0.3) / 0.3); if (p > 0) foot(g, `${id}-happy`, x, y - Math.round((1 - p * p) * 150) + (l > 1.5 ? hop(t, 3, (k % 2) / 2) : 0)); });
    });
    line.forEach((y, k) => popText(s.text[k], W / 2, y, size, l, 0.05 + k * 0.2, { align: "center", drop: 15 }));
    popText(s.text[2], W / 2, 962, 104, l, 0.8, { align: "center" });
  },
  adopt(s, l, t) {
    const at = (k) => [27 + (k % 4) * 53, k < 4 ? 46 : 93], hero = FRIENDS.findIndex(([id]) => id === HERO);
    const steps = [[0, 4], [0.15, 6], [0.3, 3], [0.45, 5], [0.6, 0], [0.8, 7], [1, 2], [1.2, hero]], now = steps.findLast(([x]) => l >= x)[1], open = l >= 1.2;
    dots(9, (g, w, h) => {
      paper(g, w, h);
      if (!open) { const [x, y] = at(now); g.fillStyle = C.agar; g.fillRect(x - 21, y - 21, 42, 42); g.fillRect(x - 22, y - 20, 44, 40); } // 뽑기 불빛이 돌아다닌다
      FRIENDS.forEach(([id, , blot], k) => {
        const [x, y] = at(k);
        if (k === hero && open) { mid(g, `blots-${blot}`, x, y); mid(g, `${id}-s`, x, y + come(l, 1.2, 8) + hop(t, 2)); twinkle(g, t, [[-19, -13], [20, 11]], x, y); } else mid(g, `${id}-sil`, x, y);
      });
    });
    FRIENDS.forEach((_, k) => { if (k !== hero || !open) { const [x, y] = at(k); text("?", x * 9, y * 9, 110, { align: "center", color: C.white }); } });
    popText(s.text[0], W / 2, 122, 124, l, 0, { align: "center", drop: 7 });
  },
  feed(s, l, t) {
    const chew = l > 1.55 && l < 1.85 ? Math.floor(l / 0.1) % 2 : hop(t, 1);
    dots(10, (g, w, h) => {
      paper(g, w, h); dish(g, "mint", "happy", l > 1.85 ? 2 : l > 1.7 ? 1 : 0, chew);
      if (l > 1.2) [[-6, -28], [4, -36], [10, -25], [-1, -20]].forEach(([x, y], k) => { const d = y - 34 + (l - 1.2) * 130 - k; if (d < -8) mid(g, "crumb", DX + x, DY + d); });
      if (l > 1.85) mid(g, "heart", DX + 27, DY - 14 - Math.min(8, Math.floor((l - 1.85) * 24)));
    });
    big(s.text, 96, 370, 140, l, [0.15, 0.4]);
    shift(0, px(come(l, 0.6, 40), 6), () => buttons(s.pick, l >= 1.2 ? s.on : -1, 96, 630, 312, l < 1.32 ? 6 : 0));
  },
  invade(s, l, t) {
    dots(10, (g, w, h) => { paper(g, w, h); dish(g, "red", l < 0.3 ? "happy" : "sad", 0, l > 0.3 ? Math.floor(t / 0.15) % 2 : 0); invaders(g, s.bug[0], l, t); });
    shift(px(come(l, 0.2, -90), 6), 0, () => tag(s.bug[1], 314, 160, 64, { n: 10, color: "#fff", u: 4 }));
    big(s.text, 96, 420, 112, l, [0.2, 0.5]);
    shift(0, px(come(l, 0.9, 40), 6), () => buttons(s.pick, l >= 1.9 ? 0 : -1, 96, 660, 342, l < 2.02 ? 6 : 0));
  },
  ouch(s, l, t) {
    const quake = l < 0.4 ? Math.round(Math.sin(l * 55) * 3 * (1 - l / 0.4)) : 0, lost = l > 0.6;
    dots(10, (g, w, h) => {
      g.translate(quake, 0); g.fillStyle = C.paper; g.fillRect(-5, 0, w + 10, h); paper(g, w, h);
      dish(g, "red", "ouch", 0, l > 0.4 ? Math.floor(t / 0.3) % 2 : 0); invaders(g, s.bug[0], 9, t);
      ["heart", "heart", lost ? "heart0" : "heart"].forEach((n, k) => mid(g, n, 14 + k * 11, 82 + (k === 2 && lost && l < 0.8 ? -Math.round((0.8 - l) * 20) : 0)));
    });
    buttons(s.pick, s.on, 96, 216, 342);
    big(s.text, 96, 560, 124, l, [0.05, 0.3]);
  },
  retry(s, l, t) {
    const win = l >= 0.9, full = Math.max(0, Math.min(5, Math.floor((l - 0.3) / 0.1)));
    dots(10, (g, w, h) => {
      paper(g, w, h); dish(g, win ? "cream" : l > 0.3 ? "mint" : "red", win ? "cool" : l > 0.3 ? "happy" : "sad", win ? 6 : full, hop(t, win ? 2 : 1));
      if (l < 0.6) invaders(g, "anig", 9, t, l / 0.45); // 맞는 약을 쓰자 침입자가 달아난다
      if (win) { mid(g, "stamp-S", DX + 32, DY - 31 - Math.round((1 - clamp((l - 0.9) / 0.1)) * 14)); twinkle(g, t, [[-42, -28], [44, 24], [-38, 30]], DX, DY); }
      for (let k = 0; k < 5; k++) { g.fillStyle = C.ink; g.fillRect(10 + k * 11, 78, 9, 9); g.fillStyle = k < full ? C.agar : C.white; g.fillRect(11 + k * 11, 79, 7, 7); }
    });
    if (l < 0.9) shift(-Math.round(ease((l - 0.7) / 0.2) * 80) * 6, 0, () => buttons(s.pick, 0, 96, 150, 342, l < 0.12 ? 6 : 0));
    big(s.text, 96, 460, 128, l, [0.05, 0.9]);
  },
  real(s, l, t) {
    const at = (k) => 48 + k * 96;
    dots(5, (g, w, h) => {
      paper(g, w, h);
      s.made.forEach(([id, thing], k) => {
        const x = at(k), on = 0.2 + k * 0.2, blot = FRIENDS.find(([f]) => f === id)[2], up = come(l, on, 12), land = clamp((l - on) / 0.2);
        if (up === null) return;
        mid(g, `blot-${blot}`, x, 76); foot(g, `${id}-happy`, x, 100 + up + (l > 1.6 ? hop(t, 3, (k % 2) / 2) : 0));
        foot(g, thing, x, 164 - Math.round((1 - land * land) * 24));
      });
    });
    s.made.forEach(([id, , name], k) => {
      if (l <= 0.4 + k * 0.2) return;
      text(FRIENDS.find(([f]) => f === id)[1], at(k) * 5, 546, 48, { align: "center", font: DOT }); // 친구 이름은 작게
      tag(name, at(k) * 5, 852, 80, { u: 5 });
    });
    popText(s.text[0], W / 2, 122, 124, l, 0.1, { align: "center", drop: 7 });
  },
  decor(s, l, t) {
    const k = Math.min(3, Math.floor(l / BEAT + 1e-6)), [hand, paperId] = s.looks[k], drop = (at) => come(l, at, -60);
    dots(6, (g, w, h) => {
      g.drawImage(wall(paperId, w, h), 0, 0); bigHand(g, hand, ...HAND);
      if (l >= 0.6) onPalm(g, "yeast-happy", 160, 108, hand, drop(0.6) + hop(t, 2, 0.5));
      onPalm(g, `${HERO}-happy`, 112, 126, hand, hop(t, 3));
      if (l >= 1.2) onPalm(g, "kpha-happy", 154, 138, hand, drop(1.2) + hop(t, 2));
    });
    sign(s.text, 1404, 96, 120, [l >= 0.1, l >= 0.6]);
  },
  end(s, l, t) {
    dots(4, (g, w, h) => {
      paper(g, w, h); let x = (w - FRIENDS.reduce((a, [id]) => a + img[`${id}-happy`].width, 0) - 7 * 10) / 2;
      FRIENDS.forEach(([id], k) => {
        const i = img[`${id}-happy`], up = come(l, 0.2 + k * 0.08, 90);
        if (up !== null) foot(g, `${id}-happy`, x + i.width / 2, 236 + up + (l > 1.2 && l < 2.4 ? hop(t, 5, k / 8) : 0));
        x += i.width + 10;
      });
      g.fillStyle = C.paper; g.fillRect(0, 238, w, 32); g.fillStyle = C.grid; // 친구들은 바닥 아래에서 올라온다
      for (let gx = 3; gx < w; gx += 8) g.fillRect(gx, 238, 1, 32);
      for (let gy = 243; gy < h; gy += 8) g.fillRect(0, gy, w, 1);
    });
    const press = l >= 2.4 && l < 2.55 ? 12 : 0; // 음악이 끝맺을 때 버튼이 눌린다
    popText(s.text[0], W / 2, 136, 136, l, 0.05, { align: "center", drop: 8 });
    shift(0, l < 0.6 ? null : px(come(l, 0.6, 12), 6) + press, () => { plate(3, 540, 238, 840, 168); text(s.text[1], W / 2, 316, 100, { align: "center", color: "#fff" }); });
    popText(s.text[2], W / 2, 486, 104, l, 0.9, { align: "center" });
    if (l > 1.2) text(s.text[3], W / 2, 592, 64, { align: "center", font: DOT });
    text(s.text[4], W / 2, 992, 48, { align: "center", font: DOT, color: "#B5301F" });
  },
};
/** 네모 도트가 왼쪽 위에서부터 화면을 덮었다가 걷힌다 */
function wipe(t) {
  const at = WIPES.find((x) => Math.abs(t - x) < 0.2); if (at === undefined) return;
  const d = (t - at) / 0.2;
  main.fillStyle = "#A9DCC6";
  for (let y = 0; y < 9; y++) for (let x = 0; x < 16; x++) { const k = (x + y * 0.6) / 20.8; if (d < 0 ? 1 + d >= k : d < k) main.fillRect(x * 120, y * 120, 120, 120); }
}
const walls = {}, wall = (id, w, h) => (walls[id] ??= toCanvas(paintWall(id, w, h)));

/** 영상의 sec초에 나오는 그림 */
export function frame(sec) {
  const t = sec / SLOW;
  const s = SCENES.findLast((x) => t >= x.from) ?? SCENES[0];
  main.clearRect(0, 0, W, H); DRAW[s.id](s, t - s.from, t); wipe(t);
}
const need = Object.keys(SIZES).filter((k) => /^(wash|blots?|stamp|dish)-|^(crumb|heart0?|spark|bread|cheong|vial-ins|vial-pen)$/.test(k) || FRIENDS.some(([id]) => k.startsWith(id + "-")));
await Promise.all([
  ...need.map((k) => load(k, `/public/sprites/${k}.png`)), load("hand", "/public/hand/big-wide.png"),
  ...Object.keys(EDGE).map((n) => load(`ui-${n}`, `/public/sprites/ui-${n}.png`)),
  document.fonts.load(`40px ${JUA}`, "가A"), document.fonts.load(`48px ${DOT}`, "가A"),
]);

const png = (c) => new Promise((r) => c.toBlob(r, "image/png"));
const save = async (name, c) => (await fetch(`/save/storyboard/${name}.png`, { method: "POST", body: await png(c) })).status;
/** 대표 그림과, 모두 모은 한 장을 저장한다 */
export async function storyboard() {
  const sheet = canvas(1920, 60 + Math.ceil(STILLS.length / 2) * 588), g = sheet.getContext("2d"), out = [];
  g.fillStyle = C.ink; g.fillRect(0, 0, sheet.width, sheet.height);
  for (const [k, t] of STILLS.entries()) {
    frame(t * SLOW); out.push(await save(`${String(k + 1).padStart(2, "0")}-${SCENES[k].id}`, main.canvas));
    const x = 30 + (k % 2) * 945, y = 30 + Math.floor(k / 2) * 588;
    g.imageSmoothingQuality = "high"; g.drawImage(main.canvas, x, y + 48, 915, 515);
    g.fillStyle = "#fff"; g.font = `34px ${JUA}`; g.textBaseline = "middle"; g.fillText(`${k + 1}  ${(SCENES[k].from * SLOW).toFixed(1)}~${(SCENES[k].to * SLOW).toFixed(1)}초`, x, y + 24);
  }
  out.push(await save("all", sheet)); return out.join(" ");
}
/** 영상에 쓸 그림을 모두 저장한다. 여러 장을 함께 보내되, 그리는 일은 차례대로 한다 */
export async function film() {
  const all = Math.round(LENGTH * FPS), busy = new Set(); window.promo.done = 0;
  for (let n = 0; n < all; n++) {
    frame(n / FPS + 1e-6);
    const body = await png(main.canvas), job = fetch(`/save/frames/${String(n).padStart(4, "0")}.png`, { method: "POST", body }).then((r) => { if (!r.ok) throw new Error(`${n}번 그림을 저장하지 못했다`); busy.delete(job); window.promo.done++; });
    busy.add(job); if (busy.size >= 8) await Promise.race(busy);
  }
  await Promise.all(busy); return all;
}
window.promo = { frame, storyboard, film, ready: true };
frame(0);
