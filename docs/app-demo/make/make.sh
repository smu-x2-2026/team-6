#!/bin/sh
# 앱 화면 녹화(out/play.mov)와 소리를 묶어 시연 영상을 만든다(맥 전용). 소리는 먼저 sound.js로 뽑아 둔다. 결과: ../colony-pet-app-demo.mp4
set -e
cd "$(dirname "$0")"
mkdir -p out
L="-framework AVFoundation -framework CoreMedia -framework CoreVideo -framework Foundation"
clang -fobjc-arc -O2 -w ../../demo/make/enc.m -o out/enc $L
clang -fobjc-arc -O2 -w dec.m -o out/dec $L
python3 -I render.py times > out/times.json
python3 -I mix.py
afconvert -f m4af -d aac -b 128000 out/mix.wav out/mix.m4a
python3 -I render.py full | out/enc video out/video.mp4 1920 1080 30 720000
out/enc mux out/video.mp4 out/mix.m4a ../colony-pet-app-demo.mp4
out/enc info ../colony-pet-app-demo.mp4
