# context.md: 미생물 배양 실험실

## 제품
- 연구원이 되어 미생물 배양 실험을 직접 해 보는 웹 게임
- 목적: 쉽고 재미있게 생명공학에 대한 접근성 향상
- 대상: 생명공학에 관심이 있는 10~20대 학생
- 현재 파일: `microbe_game.html` (단일 HTML, 외부 라이브러리 없음, 한국어 UI)

## 모드
- 일반버전: 중학생 이하 추천, 한국어 이름, 연구원 노트(힌트) 제공
- 하드버전: 고등학생 이상 추천, 균·시약 이름만 영어, 노트 없음

## 플레이 흐름
1. 모드 선택 → 미생물 1종 랜덤 배정 → 실험실 입장
2. 선반의 배지(NA/YPDA)를 실험대로 옮김
3. 밥 4종 중 1개를 넣음 → 스프레더로 도말
4. 배양기 문 열기 → 접시 넣기 → 닫기 → 배양(덜덜 소리) → 열기 → 꺼내기
5. 콜로니 직경 확인 → 새 접시에 도말 → 항미생물제 디스크 4개 중 1개 올리기
6. 4번과 같이 배양 → 억제대 확인 → 결과

## 정답 데이터 (뒤에 적힌 것일수록 고득점)
| 미생물 | 배지 | 밥 | 효과 있는 약 | 무효과 약 |
|---|---|---|---|---|
| E. coli | NA | Acetate, Lactose, Glucose, Tryptone | Ampicillin, Meropenem | Vancomycin, Amphotericin B |
| B. subtilis | NA | Acetate, Malate, Sucrose, Glucose | Rifampicin, Vancomycin | Amphotericin B, Caspofungin |
| P. chrysogenum | YPDA | Acetate, Lactose, Sucrose, Glucose | Caspofungin, Amphotericin B | Ampicillin, Vancomycin |
| S. cerevisiae | YPDA | Maltose, Sucrose, Fructose, Glucose | Cycloheximide, Amphotericin B | Ampicillin, Meropenem |

## 점수
- 콜로니 직경: 밥 순위대로 20 / 30 / 40 / 50 mm
- 억제대 직경: 무효과 0, 효과 낮음 30, 효과 높음 40 mm
- 최종 = 콜로니 + 억제대 − 배지 오답 25 (1 mm = 1점, 도말은 점수에 영향 없음)
- 70점 이상 Success “최고의 연구원, 생명공학의 미래!”
- 70점 미만 Fail “최악의 연구원, 신중하게 한 번 더!”

## 화면과 연출
- 가로 화면의 실험실 한 장면 (세로 휴대폰은 회전 안내)
- 끌어서 옮기기(눌러도 이동), 지금 조작할 물건은 노란 빛
- 귀여운 연구원·미생물 그림, 스프레더 커서
- 결과: 큰 SUCCESS/FAIL·점수·멘트, 작은 연구원, 세부 계산은 접어 둠
- 효과음: 배양기 덜덜, 환호, 야유 (Web Audio 합성)

## 코드 구조
`MICS`(정답 데이터), `KO`(한국어 이름), `lab()`(실험실 장면), `drag()`, `shelf()`, `spread()`, `incubate()`, `result()`, `sound()`

## 작업 원칙
- 퀴즈처럼 보기를 고르는 방식이 아니라, 실험 동작을 직접 하는 방식 유지
- 받기·쏘기 같은 아케이드 방식과 대화형 스토리 방식은 채택하지 않음
- 점수 규칙과 정답 데이터는 요청이 있을 때만 변경
- 수정 후에는 마우스와 터치로 처음부터 결과까지 확인

## 확인 상태와 남은 일
- Chromium에서 마우스·터치 진행 확인. Safari, 실제 기기, 소리는 미확인
- 무효과 약, 점수 수치는 AI가 제안한 게임용 값
- 항미생물제 순위와 힌트 문구는 교수님·선생님 또는 문헌 검토 필요
- 24시간 배양은 연출 (실제 P. chrysogenum은 며칠 걸림)
