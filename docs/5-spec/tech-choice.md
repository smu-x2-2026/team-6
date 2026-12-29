# 기술 선택 기록

| 영역 | 고른 것 | 후보(버린 것) | 고른 이유·버린 이유(써 본 근거) | 막힌 점과 해결 |
|---|---|---|---|---|
| 화면 | Next.js(App Router), TypeScript, Tailwind CSS | HTML 파일 1개 | 화면과 규칙 계산을 나눠 기능을 더하기 쉬움 | macOS 14에서 Homebrew의 Node.js 설치가 오래 걸려 공식 배포본(v24 LTS)으로 설치 |
| DB·인증 | 쓰지 않음. 내 컴퓨터(브라우저)에만 저장 | 외부 DB, 로그인 | 내 컴퓨터에서만 돌리기로 함 |  |
| 배포 | Vercel (https://colony-pet.vercel.app, 2026-12-29부터) | GitHub Pages, Netlify | 처음에는 내 컴퓨터에서만 돌렸다. 배포하기로 한 뒤 Next.js를 코드 그대로 올릴 수 있어 Vercel을 골랐다. GitHub Pages는 저장소가 비공개이고 조직이 무료 요금제라 바로 쓸 수 없었다 | 첫 배포에서 첫 화면이 404 → `vercel.json`에 `"framework": "nextjs"`를 적어 해결 |
| LLM API |  |  |  |  |
