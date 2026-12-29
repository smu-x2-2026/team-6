#!/bin/sh
# 브라우저에서 그린 그림(out/frames)과 소리(out/*.f32)를 30초 영상으로 묶는다(맥 전용). 결과: ../colony-pet-promo.mp4
set -e
cd "$(dirname "$0")"
clang -fobjc-arc -O2 ../../demo/make/enc.m -o out/enc -framework AVFoundation -framework CoreMedia -framework CoreVideo -framework Foundation 2>/dev/null
python3 -I mix.py
afconvert -f m4af -d aac -b 192000 out/mix.wav out/mix.m4a
python3 -I frames.py | out/enc video out/video.mp4 1920 1080 30 6000000
out/enc mux out/video.mp4 out/mix.m4a ../colony-pet-promo.mp4
out/enc info ../colony-pet-promo.mp4
