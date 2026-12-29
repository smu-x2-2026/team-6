# context.md: 콜로니 키우기

## 제품
- 랜덤으로 분양받은 미생물을 5일 동안 돌보는 도트 육성 웹 게임
- 목적: 쉽고 재미있게 생명공학에 대한 접근성 향상
- 대상: 생명공학에 관심 있는 10~20대 학생
- 만든 것: Next.js 앱(`app/`, `components/`, `lib/`, `data/`). 옮기기 전 원본은 `prototype/colony-pet.html`

## 플레이 흐름
1. 시작 화면: 일반 모드(노트와 설명) / 하드 모드(도움말 없음) / 미생물 만들기 / 도감
2. 미생물 1종 랜덤 분양 → 배지 선택(틀리면 다시 선택) → 문질러 도말
3. 1~5일: 하루 한 번 밥 주기, 침입 균이 있으면 항미생물제 선택 → 배양기에서 하루 경과. 첫날에는 배지를 뒤집을지 고른다
4. 결과: 점수와 등급, 도감 기록, 실제 미생물 보러가기(영어 위키피디아)
5. 도감에 등록하면 미니게임이 열린다: E. coli 인슐린, B. subtilis 청국장, S. cerevisiae 빵, P. chrysogenum 페니실린

## 데이터 (밥은 적힌 순서대로 배부름 +20 / 30 / 40 / 50)
| 미생물 | 배지 | 밥 | 작용하는 약 |
|---|---|---|---|
| E. coli | NA | Acetate, Lactose, Glucose, Tryptone | Ampicillin, Meropenem |
| B. subtilis | NA | Acetate, Malate, Sucrose, Glucose | Ampicillin, Meropenem, Rifampicin, Vancomycin |
| C. glutamicum | NA | Acetate, Fructose, Sucrose, Glucose | Ampicillin, Meropenem, Rifampicin, Vancomycin |
| S. marcescens | NA | Citrate, Sucrose, Glucose, Tryptone | Meropenem |
| P. chrysogenum | YPDA | Acetate, Lactose, Sucrose, Glucose | Caspofungin, Amphotericin B, Cycloheximide |
| S. cerevisiae | YPDA | Maltose, Sucrose, Fructose, Glucose | Caspofungin, Amphotericin B, Cycloheximide |
| A. niger | YPDA | Fructose, Maltose, Starch, Sucrose | Caspofungin, Amphotericin B, Cycloheximide |
| K. phaffii | YPDA | Sorbitol, Methanol, Glucose, Glycerol | Caspofungin, Amphotericin B, Cycloheximide |

침입자는 내 친구를 다치게 하지 않고 없앨 수 있는 약이 있는 균 중에서 나온다. 기준값은 모두 `data/game.json`에 있다.

## 규칙
- 시작: 크기 10, 배부름 40(최대 100), 하트 3
- 하루 경과: 배부름 40 이상이면 그만큼 성장, 미만이면 하트 −1. 이후 배부름 −40
- 첫날 배지를 뒤집지 않으면 절반만 성장
- 같은 밥 2일 연속: 30% 덜 자라고 절반 확률로 추가 침입. 3일 연속: 반드시 추가 침입, 최고 등급 A
- 침입: 2일째와 4일째, 서로 다른 균(앞의 균이 남아 있으면 추가 등장 없음)
- 약: 내 친구에게 작용하면 하트 −1·크기 −30, 침입 균에만 작용하면 제거, 그 밖은 효과 없음
- 방치: 10초마다 크기 −10(최소 10), 하루를 넘기면 하트 −1
- 점수 = 최종 크기. S 450 이상, A 350 이상, D 350 미만, 하트 0이면 실패

## 미생물 만들기
- 조립: 몸 모양, 색, 눈, 입, 꼬리, 털, 머리, 무늬. 표정은 조립한 모습에 맞춰 자동으로 바뀐다
- 입력: 이름, 배지, 밥 4개(배부름 +20 / 30 / 40 / 50 순서), 작용하는 항미생물제 1개 이상(기본 약에서 고르거나 직접 3개까지)
- 적용: 기본 8종과 같은 확률로 분양되고 침입자로도 나온다. 점수와 등급 규칙은 같다. 직접 적은 약은 그 미생물이 나오는 판에만 보인다
- 제한: 한 기기에 15개까지. 밥 이름은 20자까지. 약을 너무 많이 골라 침입자를 없앨 수 없게 되면 저장하지 않는다
- 제한 값은 `data/game.json`의 `custom`에 있다

## 2026-12-29에 더한 것
- 효과음: 밥, 침입자 제거, 결과, 배양기, 나의 미생물 만나기, 미니게임. 소리 파일 없이 브라우저에서 만든다
- 미니게임 '방향키로 지키기'의 점수: 처음 초록 칸에 들어간 뒤부터 세고, 그 뒤 75% 이상 지키면 100점(사람의 요청으로 고침)
- 결과 공유: 결과 화면에서 미생물 이름, 등급, 점수와 게임 주소를 공유 창이나 복사로 보낸다
- 배포: Vercel(https://colony-pet.vercel.app). 자세한 것은 `docs/5-spec/spec.md`
- 배경음: 처음 누른 때부터 일정한 크기로 계속 깔린다. 효과음보다 작다. 첫 화면에서 끌 수 있다
- 손과 배경 꾸미기: 만나기 화면에서 손 9종, 배경 18종 가운데 고른다. 도감을 한 종 채울 때마다 손이, 도전 과제를 하나 끝낼 때마다 배경이 하나씩 열린다
- 글꼴: 도트 글꼴을 글자가 다 든 원본으로 바꿔 깨져 보이던 글자를 고쳤다

## 저장
이 컴퓨터의 브라우저에만 저장한다(localStorage). `colonyDex`는 최근 50판 기록, `colonyMini`는 미니게임 최고 점수, `colonyMicrobes`는 내가 만든 미생물, `colonyHand`는 손에 올린 친구, `colonyDecor`는 꾸미기, `colonyOpened`는 도감에 가장 많이 등록했던 종 수(열린 손이 다시 잠기지 않게), `colonyMusic`은 배경음을 켰는지.

## 작업 원칙
- 도트 육성(키우기) 콘셉트 유지
- 게임 규칙과 데이터는 요청이 있을 때만 변경
- 게임을 바꾸면 이 문서와 PRD.md도 함께 수정

## 확인 상태와 남은 일
- 예전 게임과 같은 선택 5,000판의 점수, 등급, 기록이 같음(`npm test`)
- 실제 휴대폰 터치와 Safari는 미확인
- 약의 작용은 게임용 단순화로, 선생님 또는 문헌 검토 필요(미확인)
