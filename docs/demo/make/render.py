# 콜로니 키우기 시연 영상(55초)을 한 장씩 그려서 인코더로 보낸다. 쓰는 법은 ../README.md에 있다.
# 사용: render.py preview 1.0 7.8 ...   → out/frames/에 그림 저장
#       render.py full                   → 표준 출력으로 BGRA 원본 프레임을 보냄
#       render.py times                  → 장면 시작 시각과 효과음 시각을 JSON으로 출력
import sys, os, math, random, json
from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 1280, 720, 30
V = os.path.dirname(os.path.abspath(__file__))            # 이 폴더 (캡처와 소리가 있는 곳)
ROOT = os.path.abspath(os.path.join(V, "..", "..", ".."))  # 저장소 맨 위
SPR = ROOT + "/public/sprites/"
INK = (34, 49, 77); PAPER = (247, 249, 238); GRID = (226, 236, 221); MINT = (219, 234, 227)
AGAR = (246, 211, 111); RED = (181, 48, 31); GREEN = (64, 133, 94); BODY = (52, 68, 98); WHITE = (255, 254, 250)
SHADOW = (186, 201, 199)
# 글꼴: 배달의민족 주아(BM JUA) TTF. 다른 곳에 있으면 JUA_FONT로 알려 준다
JUA = os.environ.get("JUA_FONT") or os.path.expanduser("~/Library/Fonts/BMJUA_ttf.ttf")
_fonts = {}
def F(s):
    if s not in _fonts: _fonts[s] = ImageFont.truetype(JUA, s)
    return _fonts[s]

def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def eo(t): t = clamp(t); return 1 - (1 - t) ** 3
def eio(t): t = clamp(t); return 4 * t * t * t if t < .5 else 1 - (-2 * t + 2) ** 3 / 2
def back(t):
    t = clamp(t); c1 = 1.70158; c3 = c1 + 1
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2
def fade(tl, a, b, d=0.25): return clamp((tl - a) / d) * clamp((b - tl) / d)

def paper(w, h):
    im = Image.new("RGB", (w, h), PAPER); d = ImageDraw.Draw(im)
    for x in range(0, w, 24): d.rectangle([x, 0, x + 2, h], fill=GRID)
    for y in range(0, h, 24): d.rectangle([0, y, w, y + 2], fill=GRID)
    return im

def cross(d, box, c, s):
    x0, y0, x1, y1 = [int(round(v)) for v in box]
    if x1 - x0 < 2 * s or y1 - y0 < 2 * s:  # 너무 작으면 그냥 네모
        if x1 >= x0 and y1 >= y0: d.rectangle([x0, y0, x1, y1], fill=c)
        return
    d.rectangle([x0 + s, y0, x1 - s, y1], fill=c); d.rectangle([x0, y0 + s, x1, y1 - s], fill=c)

def pbox(d, box, fill, outline=INK, t=3, shadow=None):
    x0, y0, x1, y1 = [int(round(v)) for v in box]
    if shadow: cross(d, [x0 + 6, y0 + 6, x1 + 6, y1 + 6], shadow, t)
    cross(d, [x0, y0, x1, y1], outline, t)
    cross(d, [x0 + t, y0 + t, x1 - t, y1 - t], fill, t)

def card(cv, box, t=3, shadow=SHADOW):
    """모눈종이 무늬가 들어간 판"""
    x0, y0, x1, y1 = box; d = ImageDraw.Draw(cv)
    cross(d, [x0 + 6, y0 + 6, x1 + 6, y1 + 6], shadow, t)
    cross(d, [x0, y0, x1, y1], INK, t)
    w, h = x1 - x0 - 2 * t + 1, y1 - y0 - 2 * t + 1
    m = Image.new("L", (w, h), 0); cross(ImageDraw.Draw(m), [0, 0, w - 1, h - 1], 255, t)
    cv.paste(paper(w, h), (x0 + t, y0 + t), m)

_spr = {}
def spr(name, scale=3):
    k = (name, scale)
    if k not in _spr:
        im = Image.open(SPR + name + ".png").convert("RGBA")
        _spr[k] = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.NEAREST)
    return _spr[k]
def put(cv, im, cx, cy):
    cv.paste(im, (int(round(cx - im.width / 2)), int(round(cy - im.height / 2))), im)
def put_a(cv, im, x, y, a):
    """투명도 a로 붙이기"""
    if a <= 0.01: return
    m = im.getchannel("A")
    if a < 0.99: m = m.point(lambda v: int(v * a))
    cv.paste(im, (int(round(x)), int(round(y))), m)


def tlen(s, font):
    d = ImageDraw.Draw(Image.new("L", (1, 1))); n = s.count("·")
    return d.textlength(s.replace("·", ""), font=font) + n * font.size * 0.3
def dtext(d, xy, s, font, fill):
    x, y = xy; parts = s.split("·")
    for i, part in enumerate(parts):
        d.text((x, y), part, font=font, fill=fill); x += d.textlength(part, font=font)
        if i < len(parts) - 1:
            q = max(4, round(font.size / 7)); cx = x + font.size * 0.15; cy = y + font.size * 0.56
            d.rectangle([cx - q / 2, cy - q / 2, cx + q / 2, cy + q / 2], fill=fill); x += font.size * 0.3
def text_c(d, cx, y, s, font, fill): dtext(d, (cx - tlen(s, font) / 2, y), s, font, fill)

# ── 게임 화면 캡처 ──────────────────────────────────────────────
SX, SW = 36, 727
K = SW / 750
CROPS = {"n": (34, 41, 1054, 939), "m": (34, 33, 1054, 955), "dex": (29, 32, 886, 1169), "chal": (29, 72, 886, 1129)}
_shots = {}
def shot(name, kind="n"):
    if name not in _shots:
        im = Image.open(f"{V}/shots/{name}.jpg").convert("RGB").crop(CROPS[kind])
        _shots[name] = (im, im.resize((SW, round(im.height * SW / im.width)), Image.LANCZOS))
    return _shots[name]
def disp(name, kind="n"): return shot(name, kind)[1]

def crect(r, pad=0):
    x, y, w, h = r
    return [x * K - pad, y * K - pad, (x + w) * K + pad, (y + h) * K + pad]

def spotlight(img, r, a, t, pad=5):
    if a <= 0.01: return img
    b = [int(round(v)) for v in crect(r, pad)]
    full = img.copy()
    m = Image.new("L", img.size, 118); ImageDraw.Draw(m).rectangle(b, fill=0)
    full.paste(INK, (0, 0), m)
    d = ImageDraw.Draw(full)
    p = int(round(1.5 + 1.5 * math.sin(t * 7)))
    d.rectangle([b[0] - p - 6, b[1] - p - 6, b[2] + p + 6, b[3] + p + 6], outline=INK, width=2)
    d.rectangle([b[0] - p - 4, b[1] - p - 4, b[2] + p + 4, b[3] + p + 4], outline=AGAR, width=4)
    return full if a > 0.99 else Image.blend(img, full, a)

def press(img, r, tl, tc):
    if not (0 <= tl - tc < 0.16): return img
    out = img.copy(); b = [int(round(v)) for v in crect(r)]
    m = Image.new("L", img.size, 0); ImageDraw.Draw(m).rectangle(b, fill=120)
    out.paste(AGAR, (0, 0), m)
    return out

def xf(a, b, tl, tc, d=0.13):
    if tl < tc: return a
    if tl >= tc + d: return b
    return Image.blend(a, b, (tl - tc) / d)

CUR = ["X.........", "XX........", "XWX.......", "XWWX......", "XWWWX.....", "XWWWWX....", "XWWWWWX...", "XWWWWWWX..",
       "XWWWWWWWX.", "XWWWWWXXXX", "XWWXWWX...", "XWX.XWWX..", "XX..XWWX..", "X....XWWX.", ".....XWWX.", "......XX.."]
def _cursor():
    im = Image.new("RGBA", (10, 16), (0, 0, 0, 0))
    for y, row in enumerate(CUR):
        for x, ch in enumerate(row):
            if ch == "X": im.putpixel((x, y), INK + (255,))
            if ch == "W": im.putpixel((x, y), (255, 255, 255, 255))
    im = im.resize((30, 48), Image.NEAREST)
    sh = Image.new("RGBA", im.size, (0, 0, 0, 0)); sh.paste((20, 30, 50, 70), (0, 0), im.getchannel("A"))
    return im, sh
CURSOR, CURSOR_SH = _cursor()

def cursor_at(tl, keys):
    """keys: [(시각, x, y)] (게임 화면의 CSS 좌표). 그 사이를 부드럽게 움직인다"""
    if tl <= keys[0][0]: return keys[0][1], keys[0][2]
    for (t0, x0, y0), (t1, x1, y1) in zip(keys, keys[1:]):
        if tl <= t1:
            e = eio((tl - t0) / (t1 - t0)); return x0 + (x1 - x0) * e, y0 + (y1 - y0) * e
    return keys[-1][1], keys[-1][2]

def draw_cursor(cv, sy, x, y, a=1.0, down=False):
    px, py = SX + x * K + (2 if down else 0), sy + y * K + (2 if down else 0)
    put_a(cv, CURSOR_SH, px + 3, py + 4, a); put_a(cv, CURSOR, px, py, a)

def ripple(cv, sy, x, y, age):
    if not (0 <= age < 0.4): return
    d = ImageDraw.Draw(cv); px, py = SX + x * K, sy + y * K
    for k, delay in enumerate((0.0, 0.1)):
        u = (age - delay) / 0.3
        if 0 <= u < 1:
            r = 8 + 30 * eo(u); w = max(1, int(round(6 * (1 - u))))
            d.ellipse([px - r - 1, py - r - 1, px + r + 1, py + r + 1], outline=INK, width=w + 2)
            d.ellipse([px - r, py - r, px + r, py + r], outline=AGAR, width=w)

# ── 오른쪽 설명 판 ──────────────────────────────────────────────
PX, PY, PW, PH = 795, 40, 449, 640
CHAPTERS = ["키우기", "배우기", "만들기", "모으기", "만나기"]

def text_layer(title, body):
    L = Image.new("RGBA", (PW, 440), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    y = 0; lines = title.split("\n")
    for i, line in enumerate(lines):
        if i == len(lines) - 1:  # 마지막 줄은 형광펜처럼 밑에 색을 깐다
            w = d.textlength(line, font=F(46)); d.rectangle([24, y + 30, 32 + w, y + 50], fill=AGAR)
        d.text((28, y), line, font=F(46), fill=INK); y += 58
    y += 18
    for line in body:
        d.text((28, y), line, font=F(25), fill=BODY); y += 38
    return L

_base = {}
def base(chapter):
    if chapter not in _base:
        cv = Image.new("RGB", (W, H), MINT)
        card(cv, [PX, PY, PX + PW, PY + PH])
        d = ImageDraw.Draw(cv)
        label = f"{chapter + 1} / 5   {CHAPTERS[chapter]}"
        w = d.textlength(label, font=F(23))
        pbox(d, [PX + 28, PY + 28, PX + 28 + w + 32, PY + 68], INK, INK)
        d.text((PX + 44, PY + 36), label, font=F(23), fill=AGAR)
        for i in range(5):
            x = PX + PW - 28 - (5 - i) * 24 + 6; y = PY + 39
            d.rectangle([x, y, x + 17, y + 17], fill=INK)
            d.rectangle([x + 3, y + 3, x + 14, y + 14], fill=INK if i < chapter else AGAR if i == chapter else PAPER)
        _base[chapter] = cv
    return _base[chapter]

def mascot(cv, name, blot, t, scale=4, cy=PY + 492):
    cx = PX + PW // 2
    put(cv, spr("blot-" + blot, 4), cx, cy + 6)
    bob = int(round(math.sin(t * 2 * math.pi * 1.1) * 1.4)) * 3
    put(cv, spr(name, scale), cx, cy + bob)

def badge(cv, label, tl, t0, t1):
    """효과음이 나는 동안 '게임 효과음' 표시"""
    a = fade(tl, t0, t1, 0.12)
    if a <= 0.01: return
    L = Image.new("RGBA", (PW - 56, 46), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    pbox(d, [0, 0, PW - 57, 45], INK, INK)
    # 스피커 그림
    d.rectangle([16, 17, 23, 28], fill=AGAR); d.polygon([(23, 17), (32, 9), (32, 36), (23, 28)], fill=AGAR)
    d.arc([30, 12, 44, 33], -50, 50, fill=AGAR, width=3)
    dtext(d, (56, 10), "게임 효과음 · " + label, F(23), WHITE)
    for i in range(5):
        h = 6 + int(11 * (0.5 + 0.5 * math.sin(tl * 22 + i * 1.9)))
        x = PW - 56 - 62 + i * 10
        d.rectangle([x, 34 - h, x + 5, 34], fill=AGAR)
    put_a(cv, L, PX + 28, PY + PH - 46 - 22 + (1 - a) * 8, a)

class Scene:
    dur = 3.0; chapter = 0; title = ""; body = []; win_h = 640; full = False
    def __init__(self):
        if not self.full: self.layer = text_layer(self.title, self.body)
    @property
    def sy(self): return (H - self.win_h) // 2
    def stage(self, tl): raise NotImplementedError
    def stage_offset(self, tl): return 0
    def panel(self, cv, tl): pass
    def over(self, cv, tl): pass
    def sounds(self): return []
    def render(self, tl):
        cv = base(self.chapter).copy(); d = ImageDraw.Draw(cv)
        st = self.stage(tl); sy = self.sy; dx = self.stage_offset(tl)
        cv.paste(st, (SX + dx, sy))
        e = eo(tl / 0.4)
        put_a(cv, self.layer, PX + (1 - e) * 22, PY + 94, e)
        self.panel(cv, tl)
        self.over(cv, tl)
        return cv

# ── 장면들 ──────────────────────────────────────────────────────
MICROBES = [("ecoli", "pink"), ("bsub", "violet"), ("cglu", "blue"), ("smar", "rose"), ("pen", "teal"), ("yeast", "cream"), ("anig", "gray"), ("kpha", "peach")]

def framed_paper():
    cv = Image.new("RGB", (W, H), MINT); d = ImageDraw.Draw(cv)
    cross(d, [14, 14, W - 15, H - 15], INK, 6)
    m = Image.new("L", (W - 52, H - 52), 0); cross(ImageDraw.Draw(m), [0, 0, W - 53, H - 53], 255, 6)
    cv.paste(paper(W - 52, H - 52), (26, 26), m)
    return cv
_fp = None
def fp():
    global _fp
    if _fp is None: _fp = framed_paper()
    return _fp.copy()

def logo(size):
    s = "Pet your colony pet!"; f = F(size)
    w = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(s, font=f)) + 16
    L = Image.new("RGBA", (w, int(size * 1.3)), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    o = max(3, size // 16)
    d.text((o, o), s, font=f, fill=AGAR); d.text((0, 0), s, font=f, fill=INK)
    return L
def tlayer(s, size, fill):
    f = F(size); w = int(tlen(s, f)) + 4
    L = Image.new("RGBA", (w, int(size * 1.35)), (0, 0, 0, 0)); dtext(ImageDraw.Draw(L), (0, 0), s, f, fill)
    return L
def chip(s, size, fg=AGAR, bg=INK, padx=22, pady=9):
    f = F(size); w = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(s, font=f))
    L = Image.new("RGBA", (w + padx * 2 + 1, size + pady * 2 + 5), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    pbox(d, [0, 0, L.width - 1, L.height - 1], bg, INK); d.text((padx, pady), s, font=f, fill=fg)
    return L

def microbe_row(cv, t, t0, cy, step=0.1):
    for i, (mid, wash) in enumerate(MICROBES):
        u = (t - t0 - i * step) / 0.3
        if u <= 0: continue
        s = back(u); cx = W / 2 + (i - 3.5) * 146
        bl = spr("blot-" + wash, 3); sp = spr(mid + "-s", 3)
        if s < 0.999:
            bl = bl.resize((max(1, int(bl.width * s)), max(1, int(bl.height * s))), Image.NEAREST)
            sp = sp.resize((max(1, int(sp.width * s)), max(1, int(sp.height * s))), Image.NEAREST)
        bob = int(round(math.sin(t * 2 * math.pi * 1.0 + i * 0.9) * 1.5)) * 3 if u > 1 else 0
        put(cv, bl, cx, cy); put(cv, sp, cx, cy - 3 + bob)

class Title(Scene):
    dur = 3.4; full = True
    def __init__(self):
        self.logo = logo(104); self.kr = chip("콜로니 키우기", 40, padx=30, pady=12)
        self.sub = tlayer("미생물을 분양받아 5일 동안 지켜 주세요", 38, INK)
        self.tag = tlayer("도트 미생물 육성 게임 · 시연 영상", 24, BODY)
    def render(self, tl):
        cv = fp()
        e = back(tl / 0.5); a = clamp(tl / 0.25)
        put_a(cv, self.logo, W / 2 - self.logo.width / 2 + 4, 120 - (1 - e) * 46, a)
        e2 = eo((tl - 0.35) / 0.3)
        put_a(cv, self.kr, W / 2 - self.kr.width / 2, 268 + (1 - e2) * 14, e2)
        microbe_row(cv, tl, 0.65, 440)
        e3 = eo((tl - 1.6) / 0.35)
        put_a(cv, self.sub, W / 2 - self.sub.width / 2, 548 + (1 - e3) * 12, e3)
        e4 = eo((tl - 1.95) / 0.35)
        put_a(cv, self.tag, W / 2 - self.tag.width / 2, 616, e4)
        return cv

NA = [384, 411, 165, 159]; GLU = [555, 133, 165, 51]; CASPO = [384, 411, 165, 48]
class Adopt(Scene):
    dur = 3.0; chapter = 0; title = "랜덤 분양,\n집 고르기"
    body = ["어떤 미생물이 올지 몰라요.", "살 집(배지)부터 골라 줘요."]
    keys = [(1.0, 610, 250), (1.9, 505, 478)]; tc = 2.15
    def stage(self, tl):
        im = disp("adopt")
        im = spotlight(im, [384, 24, 336, 66], fade(tl, 0.25, 1.15), tl)
        im = press(im, NA, tl, self.tc)
        if tl >= self.tc + 0.16:
            im = im.copy(); b = [int(round(v)) for v in crect(NA, 3)]
            ImageDraw.Draw(im).rectangle(b, outline=AGAR, width=5)
        return im
    def panel(self, cv, tl): mascot(cv, "bsub-happy", "violet", tl)
    def over(self, cv, tl):
        x, y = cursor_at(tl, self.keys)
        draw_cursor(cv, self.sy, x, y, clamp((tl - 0.8) / 0.2), 0 <= tl - self.tc < 0.12)
        ripple(cv, self.sy, x, y, tl - self.tc)

class Feed(Scene):
    dur = 4.0; chapter = 0; title = "하루 한 번,\n밥 주기"
    body = ["배부름이 40을 넘어야 자라요.", "같은 밥만 주면 덜 자라요."]
    keys = [(0.35, 505, 478), (1.15, 660, 166)]; tc = 1.35
    def stage(self, tl):
        im = xf(press(disp("d1"), GLU, tl, self.tc), disp("d1fed"), tl, self.tc + 0.1)
        return spotlight(im, [22, 406, 340, 44], fade(tl, 1.9, 3.75), tl, 3)
    def panel(self, cv, tl):
        mascot(cv, "bsub-happy", "violet", tl)
        badge(cv, "밥 먹는 소리", tl, self.tc, self.tc + 1.1)
    def over(self, cv, tl):
        x, y = cursor_at(tl, self.keys)
        draw_cursor(cv, self.sy, x, y, clamp((2.0 - tl) / 0.2), 0 <= tl - self.tc < 0.12)
        ripple(cv, self.sy, x, y, tl - self.tc)
    def sounds(self): return [("feed", self.tc)]

class Invade(Scene):
    dur = 5.0; chapter = 0; title = "침입자 발견!"
    body = ["2일째와 4일째에 찾아와요.", "침입자만 없애는 약을", "골라야 해요."]
    keys = [(1.75, 610, 300), (2.5, 466, 437)]; tc = 2.7
    def stage(self, tl):
        a = disp("inv")
        if tl < 0.45:
            a = Image.blend(a, Image.new("RGB", a.size, (214, 60, 45)), 0.38 * (1 - tl / 0.45))
        a = spotlight(a, [384, 24, 336, 78], fade(tl, 0.55, 1.75), tl)
        a = press(a, CASPO, tl, self.tc)
        im = xf(a, disp("cleared"), tl, self.tc + 0.1)
        return spotlight(im, [384, 24, 336, 66], fade(tl, 3.2, 4.75), tl)
    def stage_offset(self, tl):
        return int(round(7 * math.sin(tl * 70) * (1 - tl / 0.45))) if tl < 0.45 else 0
    def panel(self, cv, tl):
        mascot(cv, "bsub-sad" if tl < self.tc + 0.1 else "bsub-happy", "violet", tl)
        badge(cv, "침입자 제거", tl, self.tc, self.tc + 1.2)
    def over(self, cv, tl):
        x, y = cursor_at(tl, self.keys)
        draw_cursor(cv, self.sy, x, y, fade(tl, 1.6, 3.3, 0.2), 0 <= tl - self.tc < 0.12)
        ripple(cv, self.sy, x, y, tl - self.tc)
    def sounds(self): return [("clear", self.tc)]

GROW = [("1일", 10), ("2일", 100), ("3일", 190), ("4일", 290), ("5일", 390), ("결과", 490)]
CONF = [(246, 211, 111), (233, 141, 160), (158, 138, 214), (120, 190, 150), (112, 150, 214), (255, 254, 250)]
class Result(Scene):
    dur = 5.2; chapter = 0; title = "5일 뒤,\n등급 받기"
    body = ["콜로니 크기가 점수예요.", "S등급은 450점 이상!"]
    tc = 0.25
    def __init__(self):
        super().__init__(); rnd = random.Random(7)
        self.parts = [(rnd.uniform(0, SW), rnd.uniform(0, 1.3), rnd.uniform(-40, 40), rnd.uniform(60, 190), rnd.choice(CONF), rnd.choice((6, 9, 9, 12)), rnd.uniform(0, 6)) for _ in range(70)]
    def stage(self, tl):
        im = disp("result")
        if self.tc <= tl < 4.4:
            im = im.copy(); d = ImageDraw.Draw(im)
            for x0, delay, vx, vy, col, sz, ph in self.parts:
                u = tl - self.tc - delay
                if u < 0: continue
                x = x0 + vx * u + 14 * math.sin(u * 5 + ph); y = -16 + vy * u + 230 * u * u
                if y > 660: continue
                x, y = int(x) // 3 * 3, int(y) // 3 * 3
                d.rectangle([x, y, x + sz - 1, y + sz - 1], fill=col); d.rectangle([x, y, x + sz - 1, y + 2], fill=INK if sz == 12 else col)
        return im
    def panel(self, cv, tl):
        d = ImageDraw.Draw(cv); x0 = PX + 34; base_y = PY + 522; top = 140
        d.text((PX + 28, PY + 318), "5일 동안 자란 크기", font=F(23), fill=INK)
        # S등급 기준선
        ys = base_y - top * 450 / 490
        for x in range(x0, PX + PW - 30, 12): d.rectangle([x, ys, x + 6, ys + 2], fill=RED)
        d.text((x0, ys - 24), "S등급 450", font=F(19), fill=RED)
        for i, (lab, v) in enumerate(GROW):
            u = eo((tl - 0.7 - i * 0.24) / 0.32)
            if u <= 0: continue
            bx = x0 + i * 64; h = max(9, top * v / 490 * u); last = i == len(GROW) - 1
            pbox(d, [bx, base_y - h, bx + 46, base_y], AGAR if last else GREEN, INK)
            text_c(d, bx + 23, base_y + 8, lab, F(19), INK)
            if u > 0.6: text_c(d, bx + 23, base_y - h - 24, str(v), F(19), RED if last else INK)
        us = (tl - 2.15) / 0.3
        if us > 0:
            s = back(us); st = spr("stamp-S", 2)
            st = st.resize((max(1, int(st.width * s)), max(1, int(st.height * s))), Image.NEAREST)
            put(cv, st, PX + 92, PY + 440)
        badge(cv, "환호 소리", tl, self.tc, self.tc + 3.0)
    def sounds(self): return [("cheer", self.tc)]

class Learned(Scene):
    dur = 4.2; chapter = 1; title = "한 판이 끝나면\n'알게 된 것'"
    body = ["이번 판에서 배운 것을", "3줄로 정리해 줘요."]
    R = [384, 24, 336, 186]
    def stage(self, tl):
        src = shot("result")[0]; e = eio((tl - 0.45) / 1.0); z = 1 + 0.55 * e
        cx = 375 + (508 - 375) * e; cy = 330 + (213 - 330) * e
        vw, vh = 750 / z, 660 / z; s = src.width / 750
        box = [(cx - vw / 2) * s, (cy - vh / 2) * s, (cx + vw / 2) * s, (cy + vh / 2) * s]
        im = src.resize((SW, 640), Image.BICUBIC, box=box)
        a = fade(tl, 1.3, 4.6)
        if a > 0.01:
            x, y, w, h = self.R; k = SW / vw
            b = [(x - (cx - vw / 2)) * k - 6, (y - (cy - vh / 2)) * k - 6, (x + w - (cx - vw / 2)) * k + 6, (y + h - (cy - vh / 2)) * k + 6]
            b = [int(round(v)) for v in b]; full = im.copy()
            m = Image.new("L", im.size, 105); ImageDraw.Draw(m).rectangle(b, fill=0); full.paste(INK, (0, 0), m)
            d = ImageDraw.Draw(full); p = int(round(1.5 + 1.5 * math.sin(tl * 7)))
            d.rectangle([b[0] - p - 6, b[1] - p - 6, b[2] + p + 6, b[3] + p + 6], outline=INK, width=2)
            d.rectangle([b[0] - p - 4, b[1] - p - 4, b[2] + p + 4, b[3] + p + 4], outline=AGAR, width=4)
            im = Image.blend(im, full, a)
        return im
    def panel(self, cv, tl): mascot(cv, "bsub-cool", "violet", tl)

ANS = [384, 333, 165, 72]
class Mini(Scene):
    dur = 6.2; chapter = 1; title = "미니게임으로\n한 걸음 더"
    body = ["어려운 말은 '뜻'으로 풀고,", "정답은 이유까지 알려 줘요."]
    keys = [(2.1, 620, 300), (2.8, 466, 372)]; tc = 3.0
    def stage(self, tl):
        a = spotlight(disp("mini0"), [384, 204, 336, 42], fade(tl, 0.45, 2.1), tl)
        a = press(a, ANS, tl, self.tc)
        im = xf(a, disp("mini1"), tl, self.tc + 0.1)
        return spotlight(im, [384, 246, 336, 105], fade(tl, 3.5, 5.95), tl)
    def panel(self, cv, tl): mascot(cv, "ecoli-happy", "pink", tl)
    def over(self, cv, tl):
        x, y = cursor_at(tl, self.keys)
        draw_cursor(cv, self.sy, x, y, fade(tl, 1.95, 3.6, 0.2), 0 <= tl - self.tc < 0.12)
        ripple(cv, self.sy, x, y, tl - self.tc)

MIX = [384, 528, 165, 51]
class Maker(Scene):
    dur = 6.4; chapter = 2; title = "나만의 미생물\n만들기"; win_h = 657
    body = ["몸 모양, 색, 눈, 입…", "8가지를 골라 조립해요.", "이름과 밥도 직접 정해요."]
    keys = [(0.55, 610, 300), (1.4, 466, 556)]; tcs = (1.75, 3.2)
    def stage(self, tl):
        a = press(disp("maker2", "m"), MIX, tl, self.tcs[0])
        b = press(disp("maker3", "m"), MIX, tl, self.tcs[1])
        im = xf(xf(a, b, tl, self.tcs[0] + 0.1), disp("maker4", "m"), tl, self.tcs[1] + 0.1)
        return spotlight(im, [384, 588, 336, 60], fade(tl, 4.5, 6.2), tl)
    def panel(self, cv, tl):
        d = ImageDraw.Draw(cv); e = back((tl - 0.5) / 0.4)
        if e > 0:
            y = PY + 400 + (1 - e) * 16
            pbox(d, [PX + 28, y, PX + PW - 28, y + 150], AGAR, INK, shadow=SHADOW)
            text_c(d, PX + PW / 2, y + 22, "내가 만든 미생물을 게임에", F(24), INK)
            text_c(d, PX + PW / 2, y + 60, "최대 15개 추가", F(56), INK)
    def over(self, cv, tl):
        x, y = cursor_at(tl, self.keys)
        down = any(0 <= tl - t < 0.12 for t in self.tcs)
        draw_cursor(cv, self.sy, x, y, fade(tl, 0.4, 4.3, 0.2), down)
        for t in self.tcs: ripple(cv, self.sy, x, y, tl - t)

class Collect(Scene):
    dur = 6.0; chapter = 3; title = "도감과\n도전 과제"
    body = ["키운 친구는 도감에 등록!", "도전 과제 16개로", "스티커를 모아요."]
    def stage(self, tl):
        a = disp("dex", "dex"); b = disp("chal", "chal")
        ya = int(170 * eio((tl - 1.75) / 1.0)); yb = int((b.height - 640) * eio((tl - 3.8) / 1.6))
        top = spotlight(a.crop((0, 0, SW, 640)), [193, 84, 168, 230], fade(tl, 0.45, 1.65), tl) if tl < 1.75 else a.crop((0, ya, SW, ya + 640))
        return xf(top, b.crop((0, yb, SW, yb + 640)), tl, 2.9, 0.3)
    def panel(self, cv, tl): mascot(cv, "cglu-happy", "blue", tl, scale=3)

YEAST = [618, 273, 60, 54]
class Meet(Scene):
    dur = 6.0; chapter = 4; title = "나의 미생물\n만나기"
    body = ["키운 친구를 손에 올려요.", "톡 누르면 왼손이", "쓰다듬어 줘요."]
    keys = [(0.35, 560, 430), (1.1, 650, 302)]; tc = 1.3
    def stage(self, tl):
        im = xf(xf(disp("meet0"), disp("meet1"), tl, self.tc + 0.05, 0.1), disp("meet2"), tl, self.tc + 0.75, 0.12)
        return spotlight(im, [455, 425, 266, 119], fade(tl, 3.3, 5.75), tl)
    def panel(self, cv, tl): mascot(cv, "yeast-happy", "cream", tl)
    def over(self, cv, tl):
        x, y = cursor_at(tl, self.keys)
        draw_cursor(cv, self.sy, x, y, fade(tl, 0.2, 1.75, 0.2), 0 <= tl - self.tc < 0.12)
        ripple(cv, self.sy, x, y, tl - self.tc)

class End(Scene):
    dur = 5.6; full = True
    WORDS = ["키우고", "배우고", "만들고", "모으고", "만나요"]
    def __init__(self):
        self.logo = logo(78)
        self.words = [tlayer(w, 50, INK) for w in self.WORDS]; self.dot = tlayer(" · ", 50, GREEN)
        self.w1 = tlayer("경고! 현실에서 따라하지 마세요", 34, RED)
        self.w2 = tlayer("게임 속 과정은 실제 실험을 단순하게 줄인 것이에요.", 24, INK)
        self.modes = tlayer("일반 모드 · 하드 모드 두 가지로 즐겨요", 26, BODY)
    def render(self, tl):
        cv = fp(); d = ImageDraw.Draw(cv)
        a = eo(tl / 0.35); put_a(cv, self.logo, W / 2 - self.logo.width / 2 + 3, 62 + (1 - a) * 12, a)
        gap = 26; total = sum(w.width for w in self.words) + (len(self.words) - 1) * (gap * 2 + self.dot.width)
        x = W / 2 - total / 2
        for i, w in enumerate(self.words):
            u = (tl - 0.5 - i * 0.28) / 0.3; e = back(u) if u > 0 else 0
            if u > 0:
                if i == len(self.words) - 1: d.rectangle([x - 4, 228, x + w.width + 2, 250], fill=AGAR)
                put_a(cv, w, x, 190 + (1 - e) * 18, clamp(u * 2))
            x += w.width + gap
            if i < len(self.words) - 1:
                if u > 0.5: put_a(cv, self.dot, x, 190, 1)
                x += self.dot.width + gap
        microbe_row(cv, tl, 1.5, 372, step=0.06)
        e2 = eo((tl - 2.2) / 0.35)
        put_a(cv, self.modes, W / 2 - self.modes.width / 2, 462 + (1 - e2) * 10, e2)
        e3 = back((tl - 2.7) / 0.4)
        if tl > 2.7:
            y = 528 + (1 - e3) * 16; bw = 760
            pbox(d, [W / 2 - bw / 2, y, W / 2 + bw / 2, y + 116], (253, 236, 230), RED, shadow=SHADOW)
            wn = spr("warn", 3); put(cv, wn, W / 2 - self.w1.width / 2 - 12, y + 38)
            put_a(cv, self.w1, W / 2 - self.w1.width / 2 + 22, y + 16, 1)
            put_a(cv, self.w2, W / 2 - self.w2.width / 2, y + 68, 1)
        return cv

SCENES = [Title(), Adopt(), Feed(), Invade(), Result(), Learned(), Mini(), Maker(), Collect(), Meet(), End()]
STARTS = []; _t = 0.0
for s in SCENES: STARTS.append(_t); _t += s.dur
TOTAL = _t
XF = 0.27

def frame_at(t):
    i = max(k for k, st in enumerate(STARTS) if st <= t + 1e-9)
    s = SCENES[i]; tl = t - STARTS[i]
    cv = s.render(tl)
    if i > 0 and tl < XF:
        p = SCENES[i - 1]; cv = Image.blend(p.render(p.dur), cv, eio(tl / XF))
    if i == len(SCENES) - 1 and tl > s.dur - 0.5:  # 마지막은 살짝 어두워지며 끝난다
        cv = Image.blend(cv, Image.new("RGB", (W, H), INK), 0.85 * clamp((tl - (s.dur - 0.5)) / 0.5))
    return cv

if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "times":
        ev = [(n, round(STARTS[i] + t, 3)) for i, s in enumerate(SCENES) for n, t in s.sounds()]
        print(json.dumps({"total": TOTAL, "starts": [round(x, 2) for x in STARTS], "sounds": ev}))
    elif mode == "preview":
        os.makedirs(V + "/out/frames", exist_ok=True)
        for a in sys.argv[2:]:
            frame_at(float(a)).save(f"{V}/out/frames/p{float(a):05.2f}.png"); print("saved", a)
    elif mode == "full":
        out = sys.stdout.buffer; n = int(round(TOTAL * FPS))
        for k in range(n):
            out.write(frame_at(k / FPS).convert("RGBA").tobytes("raw", "BGRA"))
        out.flush(); sys.stderr.write(f"frames {n}\n")
