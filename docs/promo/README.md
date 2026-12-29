# 홍보 영상

- 영상: [colony-pet-promo.mp4](colony-pet-promo.mp4) (30초, 1920×1080, 소리 있음, 약 7.4MB)
- 대표 그림: [storyboard/all.png](storyboard/all.png).

## 이야기
기획서(`docs/1-plan/`)와 PRD(`docs/2-prd/`)에서 가져왔다. 글로만 배우던 미생물을 키우게 되고, 약을 잘못 써서 실패하지만 다시 도전해 성공한다.

| 시각 | 화면 글 |
|---|---|
| 0초 | 미생물, 글로만 배웠다면? |
| 2.4초 | 이제 키워 보세요! |
| 4.8초 | Pet your colony pet! / 미생물 육성 게임 콜로니 키우기 |
| 7.2초 | 랜덤 분양! 누가 올까? |
| 9.6초 | 뭘 먹여야 쑥쑥 클까? |
| 12초 | 침입자다! 어떤 약을 쓸까? |
| 14.4초 | 앗, 내 친구가 다쳤어요! |
| 16.8초 | 다시 도전! 이번엔 S등급 |
| 19.2초 | 빵도 약도 이 친구들 덕분! |
| 21.6초 | 모으고 꾸미고 |
| 24초 | 내 첫 친구는 누구일까? 지금 분양받기, 주소 |

그림, 배경음, 효과음은 모두 게임의 것이다. 침입자와 약의 조합은 `data/game.json`과 같다.

## 고치기와 다시 만들기 (맥에서만)
글, 시각, 색, 효과음은 `make/plan.js`에서 고친다. 움직임은 `make/draw.js`에 있다.

1. `node docs/promo/make/serve.mjs`를 켜고 브라우저에서 http://localhost:4180 을 연다.
2. 브라우저 콘솔에서 `await promoSound()`, `await promo.film()`을 차례로 부른다. 그림 900장과 소리가 `make/out/`에 저장된다(Git에 올리지 않는다).
3. `sh docs/promo/make/make.sh`로 묶는다.

- 필요한 것: `python3`(Pillow, numpy), `clang`, `afconvert`, 주아 글꼴(BM JUA TTF). 글꼴이 `~/Library/Fonts/BMJUA_ttf.ttf`에 없으면 `JUA_FONT=글꼴경로`를 앞에 붙인다.
- 대표 그림은 `await promo.storyboard()`로 다시 뽑는다.

## 확인한 것과 못 한 것
- 확인: 길이 30.00초, 그림과 소리 트랙이 모두 있음, mp4에서 0.5초마다 꺼낸 그림 60장에 잘린 글이나 빈 화면이 없음, 효과음과 화면의 어긋남 최대 0.014초, 전체 소리 -16.6 LUFS(인코딩 전에 잼), mp4의 가장 큰 순간 -1.5dB.
- 미확인: 사람이 소리를 직접 들어 보는 것, 유튜브 같은 곳에 올려 보는 것, 약의 작용에 대한 선생님 또는 문헌 검토(`docs/2-prd/context.md`).
