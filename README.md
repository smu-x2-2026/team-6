# 6조 · 조 이름

> 상명대 청년취업사관학교 X2 「프롬프트엔지니어링」 조별 프로젝트 저장소
> 첫 수업 날 이 README의 빈칸부터 채우세요.

## 한 줄 소개
___(누구)의 ___ 문제를 ___로 푼다

## 게임 화면 · 콜로니 키우기

랜덤으로 분양받은 미생물을 5일 동안 돌보는 도트 육성 게임입니다. 아래는 실제 게임을 실행해서 찍은 화면입니다(2026-12-28, PC 화면).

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

### 시연 영상 (55초)

[<img src="docs/screens/13-demo-video.jpg" width="560" alt="시연 영상 보기">](https://youtu.be/RZKYMykcjG4)

- 유튜브(일부 공개): https://youtu.be/RZKYMykcjG4
- 영상 파일과 만드는 방법: [`docs/demo/`](docs/demo/)
- 밥 먹는 소리, 침입자 제거 소리, 환호 소리는 게임 안의 효과음입니다. 배경음은 영상용으로 따로 넣었습니다.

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
