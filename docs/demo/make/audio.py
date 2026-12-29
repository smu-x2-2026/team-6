# 시연 영상의 소리: 게임에서 뽑은 효과음 3개 + 영상용으로 새로 만든 잔잔한 배경음
import json, os, subprocess, sys, wave
import numpy as np
SR = 44100
HERE = os.path.dirname(os.path.abspath(__file__))
info = json.loads(subprocess.check_output([sys.executable, "-I", HERE + "/render.py", "times"]))
TOTAL = info["total"]; N = int(TOTAL * SR)

def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def tri(ph): return 2 / np.pi * np.arcsin(np.sin(ph))
def soft_square(ph): return sum(np.sin((2 * k + 1) * ph) / (2 * k + 1) for k in range(4)) * 0.9
def add(buf, t0, dur, m, kind, vol, tau):
    n = int(dur * SR); i0 = int(t0 * SR)
    if i0 >= len(buf): return
    n = min(n, len(buf) - i0); t = np.arange(n) / SR; f = hz(m)
    if kind == "lead": ph = 2 * np.pi * f * t + 0.004 * f / 5 * np.sin(2 * np.pi * 5 * t); w = 0.7 * np.sin(ph) + 0.3 * tri(ph)
    elif kind == "bass": w = tri(2 * np.pi * f * t)
    else: w = soft_square(2 * np.pi * f * t)
    env = (1 - np.exp(-t / 0.006)) * np.exp(-t / tau) * np.clip((dur - t) / 0.02, 0, 1)
    buf[i0:i0 + n] += w * env * vol

BEAT = 60 / 104; BAR = 4 * BEAT
CH = {"C": (36, [60, 64, 67, 72]), "G": (43, [55, 59, 62, 67]), "Am": (45, [57, 60, 64, 69]), "F": (41, [53, 57, 60, 65])}
PROG = ["C", "G", "Am", "F", "C", "G", "F", "G"]
MEL = [[(0, 1.5, 76), (2, 1, 79), (3, 1, 76)], [(0, 2, 74), (2, 1, 71), (3, 1, 74)], [(0, 1.5, 72), (2, 1, 76), (3, 1, 81)], [(0, 2, 81), (2, 1, 77), (3, 1, 72)],
       [(0, 1, 76), (1, 1, 79), (2, 2, 84)], [(0, 1.5, 83), (2, 1, 79), (3, 1, 74)], [(0, 1, 81), (1, 1, 84), (2, 1, 81), (3, 1, 77)], [(0, 2, 79), (2, 2, 74)]]
ARP = [0, 1, 2, 1, 3, 2, 1, 2]
bgm = np.zeros(N)
bar = 0
while bar * BAR < TOTAL:
    t0 = bar * BAR; root, tones = CH[PROG[bar % 8]]
    add(bgm, t0, BEAT * 1.8, root + 12, "bass", 0.42, 0.5); add(bgm, t0 + 2 * BEAT, BEAT * 1.8, root + 12, "bass", 0.36, 0.5)
    for k, a in enumerate(ARP): add(bgm, t0 + k * BEAT / 2, BEAT * 0.48, tones[a], "arp", 0.13, 0.16)
    if bar >= 1:
        for b, d, m in MEL[bar % 8]: add(bgm, t0 + b * BEAT, d * BEAT, m, "lead", 0.2, 0.45)
    bar += 1
# 부드럽게: 간단한 저역 통과
a = np.exp(-2 * np.pi * 3200 / SR); y = np.zeros(N); acc = 0.0
for i in range(N): acc = (1 - a) * bgm[i] + a * acc; y[i] = acc
bgm = y / np.abs(y).max() * 0.11

mix = np.zeros(N); gain = np.ones(N); t = np.arange(N) / SR
FX = {"feed": 2.4, "clear": 2.4, "cheer": 1.8}
for name, at in info["sounds"]:
    pcm = np.fromfile(f"{HERE}/audio/{name}.pcm", dtype="<i2").astype(float) / 32767 * FX[name]
    i0 = int(at * SR); n = min(len(pcm), N - i0); mix[i0:i0 + n] += pcm[:n]
    dur = len(pcm) / SR
    duck = np.clip((t - (at - 0.12)) / 0.1, 0, 1) * np.clip((at + dur - t) / 0.4, 0, 1)   # 효과음이 날 때 배경음을 줄인다
    gain = np.minimum(gain, 1 - 0.62 * duck)
bgm *= gain * np.clip(t / 0.2, 0, 1) * np.clip((TOTAL - 0.15 - t) / 1.7, 0, 1)
out = mix + bgm
print("peak", round(float(np.abs(out).max()), 3), "bgm peak", round(float(np.abs(bgm).max()), 3), "fx", info["sounds"], "sec", TOTAL)
out = out / np.abs(out).max() * 0.9   # 전체 소리를 키운다
st = np.repeat((out * 32767).astype("<i2")[:, None], 2, axis=1)
os.makedirs(HERE + "/out", exist_ok=True)
with wave.open(HERE + "/out/mix.wav", "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(st.tobytes())
