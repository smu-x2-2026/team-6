# 앱 시연 영상을 한 장씩 그려 인코더로 보낸다. 쓰는 법은 ../README.md에 있다.
# render.py full → 표준 출력으로 BGRA / render.py preview 1 5.2 … → out/preview.png / render.py times → 소리 시각(JSON)
import json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
W, H, FPS = 1920, 1080, 30
V = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(V + "/../../..")
P = json.load(open(V + "/plan.json", encoding="utf-8")); LOG = json.load(open(V + "/log.json"))
INK, PAPER, GRID, GREEN, RED, BODY = (34, 49, 77), (247, 249, 238), (226, 236, 221), (31, 137, 96), (181, 48, 31), (52, 68, 98)
JUA = os.environ.get("JUA_FONT") or os.path.expanduser("~/Library/Fonts/BMJUA_ttf.ttf")
F = lambda s: ImageFont.truetype(JUA, s)
SW, SH = 452, 978; SX, SY = 1180, 51  # 휴대폰 화면의 크기와 자리

at, SEG = P["title"], []
for c in P["cuts"]:
    n = round((c["to"] - c["from"]) / c["speed"] * FPS); SEG.append({**c, "at": at, "n": n}); at += n / FPS
TOTAL = at + P["end"]

def times():
    out = []
    for t, name, *_ in LOG:
        if name in ("tap", "music"): continue
        v = t / 1000 + P["offset"]
        for s in SEG:
            if s["from"] <= v < s["to"]: out.append([round(s["at"] + (v - s["from"]) / s["speed"], 3), name]); break
    return {"total": round(TOTAL, 3), "sounds": out}

def paper():
    im = Image.new("RGB", (W, H), PAPER); d = ImageDraw.Draw(im)
    for x in range(0, W, 36): d.rectangle([x, 0, x + 3, H], fill=GRID)
    for y in range(0, H, 36): d.rectangle([0, y, W, y + 3], fill=GRID)
    return im
def box(d, b, fill, t=6):
    x0, y0, x1, y1 = b
    for g, c in ((0, INK), (t, fill)): d.rectangle([x0 + g + t, y0 + g, x1 - g - t, y1 - g], fill=c); d.rectangle([x0 + g, y0 + g + t, x1 - g, y1 - g - t], fill=c)
def sprite(name, k):
    i = Image.open(f"{ROOT}/public/sprites/{name}.png").convert("RGBA"); return i.resize((i.width * k, i.height * k), Image.NEAREST)
def text(d, x, y, s, size, fill=INK, anchor="la"): d.text((x, y), s, font=F(size), fill=fill, anchor=anchor)

ROUND = Image.new("L", (SW * 2, SH * 2), 0); ImageDraw.Draw(ROUND).rounded_rectangle([0, 0, SW * 2 - 1, SH * 2 - 1], 124, fill=255); ROUND = ROUND.resize((SW, SH), Image.LANCZOS)
def board(cap):
    """자막판과 휴대폰 틀. 화면 자리만 비워 둔다"""
    im = paper(); d = ImageDraw.Draw(im); g = 16
    big = Image.new("L", ((SW + 2 * g) * 2, (SH + 2 * g) * 2), 0); ImageDraw.Draw(big).rounded_rectangle([0, 0, big.width - 1, big.height - 1], 156, fill=255); m = big.resize((SW + 2 * g, SH + 2 * g), Image.LANCZOS)
    im.paste((186, 201, 199), (SX - g + 12, SY - g + 12), m); im.paste(INK, (SX - g, SY - g), m)
    name, body = P["caps"][cap]
    box(d, (150, 330, 150 + 96, 426), GREEN); text(d, 198, 381, str(cap + 1), 56, "white", "mm")
    text(d, 274, 380, name, 76, INK, "lm")
    for i, l in enumerate(body.split("|")): text(d, 152, 482 + i * 76, l, 54, BODY)
    for i in range(len(P["caps"])): x = 152 + i * 44; box(d, (x, 690, x + 30, 720), (246, 211, 111) if i < cap else GREEN if i == cap else (255, 254, 250), 4)
    text(d, 152, 960, "맥의 가상 아이폰에서 앱을 직접 플레이한 화면이에요.", 30, BODY); text(d, 152, 1000, "기다리는 시간은 줄였어요. 주황 동그라미는 누른 자리예요.", 30, BODY)
    return im
def title():
    im = paper(); d = ImageDraw.Draw(im)
    icon = Image.open(ROOT + "/mobile/ios/Runner/Assets.xcassets/AppIcon.appiconset/icon.png").convert("RGB").resize((330, 330), Image.LANCZOS)
    m = Image.new("L", (660, 660), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, 659, 659], 148, fill=255); im.paste(icon, (795, 150), m.resize((330, 330), Image.LANCZOS))
    text(d, 964, 604, "Pet your colony pet!", 128, (248, 212, 110), "mm"); text(d, 960, 600, "Pet your colony pet!", 128, INK, "mm")
    text(d, 960, 740, "콜로니 키우기", 72, INK, "mm"); text(d, 960, 850, "아이폰 앱 시연", 56, GREEN, "mm"); return im
def ending():
    im = paper(); d = ImageDraw.Draw(im)
    text(d, 960, 330, "내 첫 친구는 누구일까?", 104, INK, "mm"); box(d, (520, 460, 1400, 610), GREEN, 9); text(d, 960, 536, "colony-pet.vercel.app", 76, "white", "mm")
    text(d, 960, 690, "웹에서 바로 할 수 있어요", 52, BODY, "mm"); text(d, 960, 880, "경고! 현실에서 따라하지 마세요", 60, RED, "mm"); return im

def shots(s):
    """녹화본에서 한 구간의 그림을 차례로 꺼낸다"""
    w, h = SW * 2, SH * 2
    p = subprocess.Popen([V + "/out/dec", "raw", V + "/out/play.mov", str(w), str(h), str(FPS / s["speed"]), str(s["from"]), str(s["to"])], stdout=subprocess.PIPE)
    last = None
    for _ in range(s["n"]):
        b = p.stdout.read(w * h * 4)
        if len(b) == w * h * 4: last = Image.fromarray(np.frombuffer(b, np.uint8).reshape(h, w, 4)[:, :, 2::-1]).reduce(2)
        yield last
    p.stdout.close(); p.wait()
def film(only=None):
    a = title(); n0 = round(P["title"] * FPS); k = 0
    for i in range(n0): yield k, a; k += 1
    cap, bg = None, None
    for s in SEG:
        if only is not None and not any(s["at"] <= t < s["at"] + s["n"] / FPS for t in only):
            k += s["n"]; continue
        if s["cap"] != cap: cap, bg = s["cap"], board(s["cap"])
        tag = f'{s["speed"]:g}배속' if s["speed"] != 1 else None
        for shot in shots(s):
            im = bg.copy(); im.paste(shot, (SX, SY), ROUND)
            if tag: d = ImageDraw.Draw(im); box(d, (890, 348, 1070, 408), (246, 211, 111), 4); text(d, 980, 379, tag, 34, INK, "mm")
            yield k, im; k += 1
    e = ending()
    for i in range(round(P["end"] * FPS)): yield k, e; k += 1
if __name__ == "__main__":
    if sys.argv[1] == "times": print(json.dumps(times()))
    elif sys.argv[1] == "preview":
        T = [float(x) for x in sys.argv[2:]]; want = {round(t * FPS): t for t in T}; got = [im.resize((960, 540), Image.LANCZOS) for k, im in film(T) if k in want]
        c = Image.new("RGB", (2 * 960, (len(got) + 1) // 2 * 540)); [c.paste(g, (i % 2 * 960, i // 2 * 540)) for i, g in enumerate(got)]; c.save(V + "/out/preview.png")
    else:
        old, raw = None, None
        for _, im in film():
            if im is not old: old, raw = im, np.dstack([np.asarray(im)[:, :, ::-1], np.full((H, W), 255, np.uint8)]).tobytes()
            sys.stdout.buffer.write(raw)
