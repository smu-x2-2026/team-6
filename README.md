# 6조 · 콜로니 키우기 (Pet your colony pet!)

> 상명대 청년취업사관학교 X2 「프롬프트엔지니어링」 조별 프로젝트 저장소

**지금 바로 하기 → https://colony-pet.vercel.app** · 소개 페이지 → https://colony-pet.vercel.app/intro · 홍보 영상(30초) → https://youtu.be/blKUD5gLBJM · 시연 영상(55초) → https://youtu.be/RZKYMykcjG4 · 아이폰 앱 시연(1분 27초) → https://youtu.be/2IIM4kNI1BI

## 한 줄 소개
실험해 볼 기회가 적은 **중·고등학생**의 "생명공학은 어렵고 멀다"는 문제를, **미생물을 분양받아 5일 동안 돌보는 도트 육성 게임**으로 푼다.

## 왜 만들었나

| | 내용 | 자세히 |
|---|---|---|
| 누구의 문제 | 생명공학에 관심은 있지만 어렵게 느끼는 중학생·고등학생(주 대상: 일반고 고등학생) | [문제 정의서](docs/1-plan/problem.md) |
| 어떤 문제 | 배지 배양 실험을 직접 해 볼 기회가 적고, 배지·항생제 같은 개념을 글로만 접하면 흥미를 느끼기 어렵다 | [PRD](docs/2-prd/PRD.md) |
| 지금 있는 것 | Labster 같은 실험 시뮬레이션은 전문적이고 기관 단위 유료, 방치형 세균 게임은 쉽지만 실험을 배우는 요소가 적다 | [시장조사 비교표](docs/1-plan/market-research.md) |
| 우리의 답 | 한국어로 바로 하는 짧은 선택지 게임. 배지 → 밥(영양원) → 약(항미생물제)을 한 흐름에서 고르며 익힌다 | [제품 컨텍스트](docs/2-prd/context.md) |

하지 않는 것: 로그인, 순위표, 실제 실험 방법 안내, 정밀한 성장 계산. 약의 작용은 게임용으로 단순하게 줄인 것입니다. **현실에서 따라 하지 마세요.**

## 게임 방법

1. **분양:** 미생물 8종 중 하나를 랜덤으로 분양받습니다. 일반 모드(노트와 설명)와 하드 모드(도움말 없음)가 있습니다.
2. **집 고르기:** 세균은 NA 배지, 진균은 YPDA 배지에서 삽니다. 고른 배지에 문질러 심습니다.
3. **5일 돌보기:** 하루에 한 번 밥을 줍니다. 같은 밥만 이어서 주면 덜 자랍니다. 2일째와 4일째에는 침입자가 오고, 내 친구는 다치지 않는 약을 골라 없앱니다.
4. **결과:** 마지막 콜로니 크기가 점수입니다. S 450점 이상, A 350점 이상, D 350점 미만, 하트 3개를 다 잃으면 실패입니다.
5. **그 뒤:** 끝까지 키우면 도감에 등록되고, '나의 미생물 만나기'에서 만날 수 있습니다. 미생물 4종은 미니게임도 열립니다.

규칙과 숫자는 모두 [`data/game.json`](data/game.json)에 있고, 정리한 글은 [`docs/2-prd/context.md`](docs/2-prd/context.md)에 있습니다.

## 들어 있는 기능

| 기능 | 내용 |
|---|---|
| 미생물 키우기 | 기본 8종(E. coli, B. subtilis, C. glutamicum, S. marcescens, P. chrysogenum, S. cerevisiae, A. niger, K. phaffii), 일반·하드 모드, 연구원 노트 |
| 결과에서 배우기 | 그 판에서 알게 된 것 세 줄, 쓰이는 곳, 실제 미생물 보러가기(영어 위키피디아), 틀린 문제 노트 |
| 도감 | 등급 기록(최근 50판), 미니게임 최고 점수 |
| 미니게임 4종 | 인슐린·청국장·빵·페니실린 만들기. 선 따라 긋기, 끌어다 놓기 퀴즈, 방향키로 지키기, 화살표 순서대로 문지르기 |
| 미생물 만들기 | 몸·색·눈·입 등을 조립하고 배지·밥·약을 정해 내 미생물을 만든다(한 기기에 15개까지) |
| 도전 과제 | 과제 16개와 스티커 판. 오늘의 과제가 하루에 하나씩 나오고, 모으는 과제도 있다 |
| 나의 미생물 만나기 | 손 위에 올린 미생물을 누르거나 집으면 저마다 다른 모션과 소리가 나온다 |
| 손과 배경 꾸미기 | 만나기 화면의 큰 손(장갑, 손가락 모자 등 9종)과 배경(18종)을 바꾼다. 도감을 채우면 손이, 도전 과제를 끝내면 배경이 하나씩 열린다 |
| 효과음과 배경음 | 밥, 침입자 제거, 결과, 배양기, 만나기, 미니게임 효과음과 계속 깔리는 배경음. 소리 파일 없이 브라우저에서 바로 만든다. 배경음은 첫 화면에서 끌 수 있다 |
| 결과 공유 | 결과 화면에서 등급, 점수, 게임 주소를 친구에게 보낸다(공유 창 또는 복사) |
| 휴대폰 화면 | 화면 크기에 맞춰 게임 화면이 한 화면에 들어온다 |
| 소개 페이지 | `/intro`에 소개, 미리보기, 사용설명서 |

기록은 각자의 브라우저에만 저장됩니다. 서버나 DB로 보내는 정보는 없습니다.

## 게임 화면 · 콜로니 키우기

아래는 실제 게임을 실행해서 찍은 화면입니다(2026-12-28, PC 화면). 그 뒤에 결과 화면에 '결과 공유' 버튼이 더해졌습니다.

| 첫 화면 | 분양받고 집(배지) 고르기 | 배지에 문지르기 |
|:---:|:---:|:---:|
| <img src="docs/screens/01-home.jpg" width="200" alt="첫 화면"> | <img src="docs/screens/02-adopt.jpg" width="300" alt="분양받고 배지 고르기"> | <img src="docs/screens/03-smear.jpg" width="220" alt="배지에 문지르기"> |

| 밥 주기 | 침입자 발견 | 5일 뒤 결과 |
|:---:|:---:|:---:|
| <img src="docs/screens/04-feed.jpg" width="280" alt="밥 주기"> | <img src="docs/screens/05-invasion.jpg" width="280" alt="침입자 발견"> | <img src="docs/screens/06-result.jpg" width="280" alt="결과 화면"> |

| 도감 | 도전 과제 | 나의 미생물 만나기 |
|:---:|:---:|:---:|
| <img src="docs/screens/07-dex.jpg" width="260" alt="도감"> | <img src="docs/screens/08-challenge.jpg" width="260" alt="도전 과제"> | <img src="docs/screens/09-meet.jpg" width="280" alt="나의 미생물 만나기"> |

| 미니게임 (인슐린 만들기) | 미생물 만들기 |
|:---:|:---:|
| <img src="docs/screens/10-minigame.jpg" width="280" alt="미니게임"> | <img src="docs/screens/11-maker.jpg" width="280" alt="미생물 만들기"> |

### 홍보 영상 (30초)

[<img src="docs/promo/storyboard/03-title.png" width="560" alt="홍보 영상 보기">](https://youtu.be/blKUD5gLBJM)

- 유튜브(일부 공개): https://youtu.be/blKUD5gLBJM
- 영상 파일과 만드는 방법: [`docs/promo/`](docs/promo/)

### 시연 영상 (55초)

[<img src="docs/screens/13-demo-video.jpg" width="560" alt="시연 영상 보기">](https://youtu.be/RZKYMykcjG4)

- 유튜브(일부 공개): https://youtu.be/RZKYMykcjG4
- 영상 파일과 만드는 방법: [`docs/demo/`](docs/demo/)
- 밥 먹는 소리, 침입자 제거 소리, 환호 소리는 게임 안의 효과음입니다. 배경음은 영상용으로 따로 넣었습니다.

### 아이폰 앱 시연 영상 (1분 27초)

[<img src="docs/screens/14-app-demo.jpg" width="560" alt="아이폰 앱 시연 영상 보기">](https://youtu.be/2IIM4kNI1BI)

- 유튜브(일부 공개): https://youtu.be/2IIM4kNI1BI
- 영상 파일과 만드는 방법: [`docs/app-demo/`](docs/app-demo/)
- 웹 게임을 Flutter로 감싼 아이폰 앱입니다. 코드와 설치 방법: [`mobile/`](mobile/). 앱 스토어에는 올리지 않았습니다.
- 맥의 가상 아이폰에서 직접 플레이한 화면입니다.

### 소개(랜딩) 페이지

[<img src="docs/screens/12-intro.jpg" width="560" alt="소개 페이지 열기">](https://colony-pet.vercel.app/intro)

- 그림을 누르면 소개 페이지(https://colony-pet.vercel.app/intro)가 열립니다.
- 소개, 미리보기, 사용설명서 탭이 있습니다.
- 코드: [`app/intro/page.tsx`](app/intro/page.tsx), [`components/landing/Landing.tsx`](components/landing/Landing.tsx), 글: [`data/landing.json`](data/landing.json)
- 처음 만든 시안 3개: [`docs/4-ui/mockups/landing.html`](docs/4-ui/mockups/landing.html) (내려받아 열면 그림까지 나옵니다)

### 게임 파일

- **바로 하기:** https://colony-pet.vercel.app (소개 페이지는 https://colony-pet.vercel.app/intro)
- **파일로 하기:** [`docs/game/colony-pet.html`](docs/game/colony-pet.html)을 내려받아 열면 됩니다. 서버나 인터넷이 필요 없습니다. (소개 페이지는 이 파일에 없습니다)
- **코드로 실행:** 이 저장소를 받아 `npm install` → `npm run dev` → 브라우저에서 `http://localhost:3000`
- 예전 묶음: [`docs/game/colony-pet-game.zip`](docs/game/colony-pet-game.zip) (2026-12-28, 소개 페이지가 들어가기 전의 코드)
- Vercel에 배포했습니다(2026-12-29). 기록은 각자의 브라우저에만 저장됩니다. 배포하는 방법은 [`docs/5-spec/spec.md`](docs/5-spec/spec.md)의 "배포"에 있습니다.

## 기술과 폴더

- **만든 방식:** Next.js(App Router) · TypeScript · Tailwind CSS. 외부 DB와 로그인, KEY를 쓰지 않습니다. 배포는 Vercel. 고른 이유는 [기술 선택 기록](docs/5-spec/tech-choice.md)에 있습니다.
- **폴더:** 화면은 `app/`·`components/`, 게임 규칙 계산은 `lib/`, 기준값과 글은 `data/`, 아이폰 앱은 `mobile/`, 테스트는 `tests/`, 처음 만든 시안은 `prototype/`.
- **검사:** `npm test`(규칙·점수·소리·공유 테스트. 예전 게임과 점수가 같은지도 비교), `npm run lint`, `npm run build`.
- **한 파일로 만들기:** `npm run html` → `dist/colony-pet.html`.
- **정한 것과 고친 기록:** [`docs/5-spec/spec.md`](docs/5-spec/spec.md), [`docs/5-spec/tasks.md`](docs/5-spec/tasks.md), [`logs/run-log.md`](logs/run-log.md). 작업 규칙은 [`CLAUDE.md`](CLAUDE.md).

## 조원과 역할
| GitHub 아이디 | 역할 | 맡은 기능 |
|---|---|---|
|  | 팀장·기획 |  |
|  | 기획 |  |
|  | UI |  |
|  | 로직 |  |
|  | 로직 |  |

> 실명·연락처는 적지 않습니다(GitHub 아이디만).

## 링크
- 첫 화면(Day1, AI 앱 빌더):
- 배포 URL: https://colony-pet.vercel.app
- 소개 페이지: https://colony-pet.vercel.app/intro
- 홍보 영상(30초): https://youtu.be/blKUD5gLBJM
- 시연 영상(55초): https://youtu.be/RZKYMykcjG4
- 아이폰 앱 시연 영상(1분 27초): https://youtu.be/2IIM4kNI1BI
- 중간 발표 자료: [`docs/6-present/`](docs/6-present/)
- 공유 시트 조 탭:

## 문서 (날마다 여기에 올립니다)
| 단계 | 폴더 | 올릴 것 | 올리는 날 |
|---|---|---|---|
| 기획 | `docs/1-plan/` | 프로젝트 카드, 시장조사 비교표, 문제 정의서 | Day1 |
| 요구사항 | `docs/2-prd/` | PRD, 제품 컨텍스트 문서 | Day2 |
| UX (UI 담당) | `docs/3-ux/` | 사용자 흐름, 화면 목록, 와이어프레임 | Day2 |
| UI (UI 담당) | `docs/4-ui/` | 레퍼런스 보드, 디자인 원칙, 시안 이미지 | Day2 |
| 설계 | `docs/5-spec/` | 기술 선택 기록, spec, plan, tasks(기능별 담당) | Day3 |
| 발표 | `docs/6-present/` | 중간점검·최종점검 슬라이드 PDF | Day2 · Day5 |
| 실행 기록 | `logs/` | 에이전트 실행 기록, 실패→수정 사례 | Day4~ |

### 올리는 방법
- **웹에서(코딩 몰라도 됨):** 폴더 열기 → `Add file` → `Upload files` 또는 `Create new file` → 아래 `Commit changes`
- **터미널에서:** `git add docs/ && git commit -m "docs: 문제 정의서" && git push`
- Google Docs·Slides로 만든 문서는 PDF나 Markdown으로 내려받아 올립니다.

## 규칙
- API 키, 비밀번호는 절대 올리지 않습니다. `.env`에만 쓰고, `.env`는 `.gitignore`에 들어 있습니다.
- 기능 하나 = 브랜치 하나 = PR 하나. `main`에 바로 올리지 않고 PR로 합칩니다(Day4부터).
