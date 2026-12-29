# out/frames/의 그림을 차례대로 읽어 인코더가 받는 모양(BGRA)으로 표준 출력에 보낸다. 빠진 그림이 있으면 멈춘다.
import os, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "frames")
names = sorted(os.listdir(D)); want = [f"{n:04d}.png" for n in range(900)]
if names != want: sys.exit(f"그림이 900장이 아니다: {len(names)}장")
def read(n):
    im = Image.open(os.path.join(D, n)).convert("RGBA"); assert im.size == (1920, 1080), n
    r, g, b, a = im.split(); return Image.merge("RGBA", (b, g, r, a)).tobytes()
with ThreadPoolExecutor(4) as pool:
    for k in range(0, 900, 16):
        for raw in pool.map(read, want[k:k + 16]): sys.stdout.buffer.write(raw)
