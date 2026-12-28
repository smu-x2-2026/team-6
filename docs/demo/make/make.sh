#!/bin/sh
# 시연 영상을 처음부터 다시 만든다 (맥 전용: clang, afconvert, AVFoundation을 쓴다). 결과: out/colony-pet-demo.mp4
set -e
cd "$(dirname "$0")"
mkdir -p out
clang -fobjc-arc -O2 enc.m -o out/enc -framework AVFoundation -framework CoreMedia -framework CoreVideo -framework Foundation 2>/dev/null
python3 -I audio.py
afconvert -f m4af -d aac -b 128000 out/mix.wav out/mix.m4a
python3 -I render.py full | out/enc video out/video.mp4 1280 720 30 1150000
out/enc mux out/video.mp4 out/mix.m4a out/colony-pet-demo.mp4
out/enc info out/colony-pet-demo.mp4
