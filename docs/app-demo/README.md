# 아이폰 앱 시연 영상

- **유튜브(일부 공개): https://youtu.be/2IIM4kNI1BI** (1분 27초, 소리 있음)
- 영상 파일: [colony-pet-app-demo.mp4](colony-pet-app-demo.mp4) (1920×1080, 약 9MB)
- 앱 코드: [`mobile/`](../../mobile/)

## 영상 순서

| 시각 | 내용 |
|---|---|
| 0초 | 제목 |
| 3초 | 1 앱 열기: 홈 화면에서 아이콘 누르기 |
| 9초 | 2 분양받기: E. coli |
| 14초 | 3 집 만들기: NA 배지, 문지르기 |
| 23초 | 4 밥 주기: Tryptone, 배지 뒤집기, 배양 |
| 31초 | 5 침입자 막기: C. glutamicum → Rifampicin |
| 40초 | 6 5일 동안 돌보기: P. chrysogenum → Caspofungin |
| 60초 | 7 결과 보기: 470점, S등급 |
| 70초 | 8 결과 공유: 아이폰 공유 창 |
| 75초 | 9 도감 모으기 |
| 82초 | 주소와 "경고! 현실에서 따라하지 마세요" |

## 어떻게 찍었나

- 실제 아이폰이 아니라 **맥의 가상 아이폰(iPhone 17e, iOS 27.3)** 에 앱을 넣고 한 판을 직접 플레이했다. 점수와 등급은 그 판에서 나온 그대로다.
- 녹화용 앱에는 누른 자리를 보여 주는 주황 동그라미와 소리가 난 시각 기록만 더했다. 실제 앱에는 없다.
- 기다리는 부분은 잘라 냈다. 빨리 돌린 부분에는 "2배속"처럼 적었다. 가상 아이폰은 실제 아이폰보다 앱이 늦게 열린다.
- 가상 아이폰 녹화에는 소리가 없다. 배경음과 효과음은 게임 코드에서 그대로 뽑아, 게임이 소리를 낸 시각에 맞춰 넣었다.

## 고치기와 다시 만들기 (맥에서만)

- 자막, 자르는 곳, 빠르기는 `make/plan.json`에서 고친다. `make/log.json`은 누른 시각과 소리가 난 시각의 기록이다.
- 녹화 원본(`make/out/play.mov`, 약 125MB)은 커서 Git에 올리지 않았다. 원본이 없으면 다시 찍고 `plan.json`과 `log.json`도 새로 맞춰야 한다.
- 소리: `python3 -I make/render.py times > make/out/times.json` → `node docs/promo/make/serve.mjs`를 켜고 http://localhost:4180 의 콘솔에서 `(await import("/docs/app-demo/make/sound.js")).sound()`
- 묶기: `sh docs/app-demo/make/make.sh`
- 필요한 것: `python3`(Pillow, numpy), `clang`, `afconvert`, 주아 글꼴.

## 확인한 것과 못 한 것

- 확인: 길이 86.7초, 그림과 소리 트랙이 있음, 2초마다 꺼낸 그림 44장에 잘린 글이나 빈 화면이 없음, 유튜브 검사에서 문제없음.
- 미확인: 사람이 영상의 소리를 직접 들어 보는 것.
