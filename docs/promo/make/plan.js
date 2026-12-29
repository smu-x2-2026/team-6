// 홍보 영상의 장면 시각(초), 글, 색. 고칠 때는 이 파일만 본다.
export const W = 1920, H = 1080, FPS = 30, LENGTH = 30; // 완성된 영상의 길이(초)
/** 영상 전체를 느리게 하는 정도. 아래의 시각은 모두 게임 배경음의 박자(한 박 0.6초, 한 마디 2.4초)로 적고, 영상에서는 SLOW를 곱한 만큼 늦어진다. 2.4초짜리 장면이 2.6초가 된다 */
export const SLOW = 2.6 / 2.4;
export const BEAT = 0.6, END = LENGTH / SLOW, MUSIC_END = 26.4;
export const COLOR = { ink: "#22314D", paper: "#F7F9EE", grid: "#E2ECDD", white: "#FFFEF7", go: "#1F8A5F", agar: "#F6D36F", red: "#D9412E" };
/** 주인공. 처음부터 끝까지 같은 친구가 나온다 */
export const HERO = "bsub";
/** 친구들: [그림 이름, 이름표, 뒤에 까는 색소 얼룩] */
export const FRIENDS = [
  ["ecoli", "E. coli", "pink"], ["bsub", "B. subtilis", "violet"], ["cglu", "C. glutamicum", "blue"], ["smar", "S. marcescens", "rose"],
  ["pen", "P. chrysogenum", "mint"], ["yeast", "S. cerevisiae", "cream"], ["anig", "A. niger", "gray"], ["kpha", "K. phaffii", "peach"],
];
/** 첫 장면의 교과서 같은 낱말들. 모두 data/game.json에 있는 말이다. *를 붙인 낱말이 주인공이 된다 */
export const WORDS = [
  "Meropenem  Acetate  NA  Sucrose  P. chrysogenum  Lactose", "YPDA  Tryptone  Caspofungin  C. glutamicum  Citrate  Malate",
  "Cycloheximide  E. coli  *B. subtilis*  Rifampicin  Glycerol", "Glucose  S. marcescens  Amphotericin B  Maltose  Starch  NA",
  "A. niger  Vancomycin  Fructose  Sorbitol  S. cerevisiae  YPDA", "Ampicillin  K. phaffii  Methanol  Tryptone  Meropenem  Citrate",
  "Lactose  Rifampicin  YPDA  C. glutamicum  Acetate  Glucose  NA",
];
/* 이야기: 글로만 배웠다 → 이제 키운다 → 분양 → 고른다 → 실패 → 다시 해서 성공 → 알고 보니 우리 곁의 친구 → 모으고 꾸민다 → 지금 하러 가기 */
// sound는 [장면이 시작한 뒤 몇 초, 게임 효과음 이름]. 움직임의 시각(draw.js)과 맞춰 둔다
export const SCENES = [
  { id: "words", from: 0, to: 2.4, sound: [[1.2, "draw"], [1.32, "draw"]], text: ["미생물,", "글로만 배웠다면?"] },
  { id: "raise", from: 2.4, to: 4.8, sound: [[0.12, "whoosh"], [0.72, "right"]], text: ["이제", "키워 보세요!"] },
  { id: "title", from: 4.8, to: 7.2, sound: [[0.6, "put"], [0.72, "put"], [0.84, "put"], [0.96, "put"], [1.08, "put"], [1.2, "put"]], text: ["Pet your", "colony pet!", "미생물 육성 게임 콜로니 키우기"] },
  { id: "adopt", from: 7.2, to: 9.6, sound: [[0.15, "up"], [0.3, "up"], [0.45, "up"], [0.6, "up"], [0.8, "up"], [1, "up"], [1.2, "right"]], text: ["랜덤 분양! 누가 올까?"] },
  { id: "feed", from: 9.6, to: 12, sound: [[1.2, "pick"], [1.55, "feed"]], text: ["뭘 먹여야", "쑥쑥 클까?"], pick: ["Acetate", "Malate", "Sucrose", "Glucose"], on: 3 },
  // 침입자와 약은 게임 규칙과 같다: Ampicillin은 내 친구만 다치게 하고, Caspofungin은 침입자만 없앤다
  { id: "invade", from: 12, to: 14.4, sound: [[0, "whoosh"], [0.2, "whoosh"], [0.4, "whoosh"], [1.9, "pick"]], text: ["침입자다!", "어떤 약을 쓸까?"], pick: ["Ampicillin", "Caspofungin"], on: -1, bug: ["anig", "침입 A. niger"] },
  { id: "ouch", from: 14.4, to: 16.8, sound: [[0, "wrong"], [0.6, "down"]], text: ["앗, 내 친구가", "다쳤어요!"], pick: ["Ampicillin"], on: 0, bug: ["anig"] },
  { id: "retry", from: 16.8, to: 19.2, sound: [[0, "clear"], [0.9, "cheer"]], text: ["다시 도전!", "이번엔 S등급"], pick: ["Caspofungin"] },
  { id: "real", from: 19.2, to: 21.6, sound: [[0.4, "put"], [0.6, "put"], [0.8, "put"], [1, "put"]], text: ["빵도 약도 이 친구들 덕분!"], made: [["yeast", "bread", "빵"], ["bsub", "cheong", "청국장"], ["pen", "vial-pen", "페니실린"], ["ecoli", "vial-ins", "인슐린"]] },
  { id: "decor", from: 21.6, to: 24, sound: [[0, "pick"], [0.6, "pick"], [1.2, "pick"], [1.8, "pick"]], text: ["모으고", "꾸미고"], looks: [["rubber", "beach"], ["lab", "sunny"], ["mitten", "snow"], ["santa", "cherry"]] },
  { id: "end", from: 24, to: END, sound: [[0.6, "right"], [2.4, "pick"]], text: ["내 첫 친구는 누구일까?", "지금 분양받기", "colony-pet.vercel.app", "설치도 로그인도 없이 무료", "경고! 현실에서 따라하지 마세요"] },
];
/** 대표 그림을 뽑을 시각 */
export const STILLS = [1.8, 4.2, 6.8, 9.2, 11.4, 13.8, 16.2, 18.6, 21, 23.4, 27.2];
/** 네모 도트로 화면을 덮으며 바뀌는 시각. 나머지는 바로 이어진다 */
export const WIPES = [4.8, 9.6, 19.2, 21.6, 24];
