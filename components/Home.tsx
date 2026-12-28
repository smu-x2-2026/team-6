import { MICROBES } from "@/lib/game";
import { Icon, Sprite } from "./Sprite";

export default function Home({ onStart, onDex, onMaker, onChallenge }: { onStart: (hard: boolean) => void; onDex: () => void; onMaker: () => void; onChallenge: () => void }) {
  return (
    <main className="scr">
      <div className="hello">
        <h1 className="logo">Pet your<br />colony pet!</h1>
        <p>미생물 친구를 분양받아<br />5일 동안 지켜 주세요</p>
      </div>
      <div className="cast">
        {MICROBES.map((m) => (
          <div key={m.id} className="castc">
            <Sprite name={`blots-${m.wash}`} x={56} y={63} />
            <Sprite name={`${m.id}-s`} x={56} y={63} label={m.name} />
            <span className="castn">{m.name}</span>
          </div>
        ))}
      </div>
      <div className="push" />
      <button className="btn n-go cta" onClick={() => onStart(false)}>일반 모드 · 노트와 설명</button>
      <button className="btn n-blue cta" onClick={() => onStart(true)}>하드 모드 · 도움말 없음</button>
      <button className="btn n-btn" onClick={onChallenge}><Icon name="spark" /> 도전 과제</button>
      <div className="grid2">
        <button className="btn n-btn" onClick={onMaker}><Icon name="flask" /> 미생물 만들기</button>
        <button className="btn n-btn" onClick={onDex}><Icon name="book" /> 도감</button>
      </div>
    </main>
  );
}
