# 배경음과 효과음을 섞고 크기를 맞춘다(크기 재는 법은 홍보 영상의 mix.py와 같다). 사용: mix.py → out/mix.wav (48kHz 스테레오)
import os, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); OUT, SRC = HERE + "/out", HERE + "/../../promo/make/out"
RATE = 48000
MUSIC, EFFECT, PEAK = -21, -15, 10 ** (-1.5 / 20)  # 배경음 전체 크기, 효과음 하나의 크기(LUFS), 가장 큰 순간

def biquad(x, b, a):
    """주파수마다 귀에 들리는 정도를 맞추는 거르개. 주파수 영역에서 곱한다"""
    n = 1 << int(np.ceil(np.log2(len(x) + RATE))); z = np.exp(-2j * np.pi * np.arange(n // 2 + 1) / n)
    return np.fft.irfft(np.fft.rfft(x, n) * (b[0] + b[1] * z + b[2] * z * z) / (a[0] + a[1] * z + a[2] * z * z), n)[:len(x)]
def heard(x):
    x = biquad(x, (1.53512485958697, -2.69169618940638, 1.19839281085285), (1, -1.69065929318241, 0.73248077421585))
    return biquad(x, (1, -2, 1), (1, -1.99004745483398, 0.99007225036621))
def blocks(x, size=0.4, hop=0.1):
    y = np.concatenate([[0], np.cumsum(heard(x) ** 2)]); n, h = int(size * RATE), int(hop * RATE)
    s = np.arange(0, len(x) - n + 1, h); return (y[s + n] - y[s]) / n * 2  # 두 스피커에 같은 소리
db = lambda p: -0.691 + 10 * np.log10(np.maximum(p, 1e-12))
def loud(x):
    p = blocks(x); p = p[db(p) > -70]; return db(p[db(p) > db(p.mean()) - 10].mean())
def limit(x):
    """가장 큰 순간만 살짝 눌러 깨지지 않게 한다(앞뒤 5ms에 걸쳐 부드럽게)"""
    k = int(0.005 * RATE); need = np.minimum(1, PEAK / np.maximum(np.abs(x), 1e-9))
    low = np.lib.stride_tricks.sliding_window_view(np.pad(need, k, constant_values=1), 2 * k + 1).min(axis=1)
    win = np.hanning(2 * k + 1); return x * np.convolve(np.pad(low, k, mode="edge"), win / win.sum(), "valid"), low.min()

music, effect = (np.fromfile(f"{SRC}/app-{n}.f32", dtype="<f4").astype(float) for n in ("music", "effects"))
music *= 10 ** ((MUSIC - loud(music)) / 20)
p = db(blocks(effect)); effect *= 10 ** ((EFFECT - np.percentile(p[p > p.max() - 12], 80)) / 20)
music *= np.clip((len(music) - np.arange(len(music))) / (2.5 * RATE), 0, 1)  # 끝에서 2.5초 동안 작아진다
mix, squeezed = limit(music + effect)
print(f"길이 {len(mix) / RATE:.2f}초, 전체 {loud(mix):.1f} LUFS, 배경음 {loud(music):.1f}, 효과음 최대 {db(blocks(effect)).max():.1f}, 가장 큰 순간 {20 * np.log10(np.abs(mix).max()):.1f}dB")
pcm = (np.clip(np.repeat(mix[:, None], 2, 1), -1, 1) * 32767).round().astype("<i2")
with wave.open(f"{OUT}/mix.wav", "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(RATE); w.writeframes(pcm.tobytes())
