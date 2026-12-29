import { drugsIn, gradeOf, isOver, microbe, RULES, type Game, type Medium } from "@/lib/game";
import type { Challenge } from "@/lib/challenge";
import { DECOR, type Kind } from "@/lib/decor";
import { learned, usageOf } from "@/lib/learn";
import { fit } from "./fit";
import Pips from "./Pips";
import QuitButton from "./QuitButton";
import Scene from "./Scene";
import { Icon, Sprite } from "./Sprite";
import ShareButton from "./ShareButton";

interface Props {
  game: Game;
  won: Challenge | null;
  /** 이번 판으로 새로 열린 꾸미기의 이름 */
  opened: Record<Kind, string[]> | null;
  onMedium: (m: Medium, keyboard: boolean) => void;
  onFeed: (index: number) => void;
  onDrug: (name: string) => void;
  onTab: (tab: Game["tab"]) => void;
  onNext: () => void;
  onAgain: () => void;
  onNote: () => void;
  onDex: () => void;
  onHome: () => void;
}

function Message({ game: g }: { game: Game }) {
  return (
    <p id="msg" className={`msg ${g.bug || g.hp <= 0 ? "n-alert" : "n-msg"}`} aria-live="polite">
      {g.msg.map((line, i) => (
        <span key={i}>
          {i > 0 && <br />}
          {line.map((s, j) => (s.warn ? <Icon key={j} name="warn" /> : s.small ? <small key={j}>{s.text}</small> : s.text))}
        </span>
      ))}
    </p>
  );
}

function TopBar({ game: g, onNote, onHome }: Props) {
  const over = isOver(g);
  const label = !g.day ? "분양" : over ? (g.hp > 0 ? "5일 완료" : "키우기 실패") : `${g.day}일째`;
  return (
    <>
      {!over && <QuitButton onQuit={onHome} />}
      <div className="top">
        <span className="day">{label}</span>
        <Pips total={RULES.days} now={g.day} all={over && g.hp > 0} label={`5일 중 ${Math.min(g.day, RULES.days)}일째`} />
        <span className="hearts" role="img" aria-label={`하트 ${Math.max(g.hp, 0)}개`}>
          {Array.from({ length: RULES.startHearts }, (_, i) => <Icon key={i} name={i < g.hp ? "heart" : "heart0"} />)}
        </span>
        {!g.hard && <button className="btn n-btn sq" onClick={onNote} aria-label="연구원 노트 열기"><Icon name="note" /></button>}
      </div>
    </>
  );
}

function Gauge({ game: g }: { game: Game }) {
  return (
    <div className="gauge">
      <span className="gl">배부름</span>
      <span className="bar" role="img" aria-label={`배부름 ${g.full}, 40부터 자람`}>
        <i className={`fill ${g.full >= RULES.growFrom ? "" : "low"}`} style={{ width: `${g.full}%` }} />
        <i className="mk" /><em className="mkt">40부터 자라요</em>
      </span>
      <span className="gv">{g.full}</span>
      <span className="gl sz">크기</span>
      <span className="gv">{g.size}</span>
    </div>
  );
}

function Result(p: Props) {
  const g = p.game, grade = gradeOf(g), me = microbe(g.me), alive = g.hp > 0, use = usageOf(g.me);
  const scale = [["D", "350점 미만"], ["A", "350점 이상"], ["S", "450점 이상"]];
  return (
    <main className="scr two play end">
      <div className="pane">
        <TopBar {...p} /><Scene game={g} />
        <div className="res">
          <p className="resh">{alive ? `도감 등록! ${grade}등급` : "키우기 실패"}</p>
          <p>최종 {g.size}점 (콜로니 크기)</p>
          <div className="scale" role="img" aria-label={`D는 350점 미만, A는 350점 이상, S는 450점 이상. ${alive ? `내 등급 ${grade}` : "이번에는 실패"}`}>
            {scale.map(([k, t]) => <i key={k} className={k === grade ? "on" : ""}>{k}<em>{t}</em></i>)}
          </div>
        </div>
      </div>
      <div className="pane">
        {!alive && <Message game={g} />}
        {p.won && (
          <p className="won n-msg" role="status">
            <Icon name="spark" /><span>오늘의 도전 과제 달성!<small>{p.won.sticker.name} 스티커를 받았어요</small></span>
          </p>
        )}
        {p.opened && p.opened.hand.length + p.opened.wall.length > 0 && (
          <p className="won n-msg" role="status">
            <Icon name="spark" /><span>{DECOR.text.opened}<small>{[...p.opened.hand.map((n) => `${DECOR.text.openedHand}: ${n}`), ...p.opened.wall.map((n) => `${DECOR.text.openedWall}: ${n}`)].join(" · ")}</small></span>
          </p>
        )}
        <section className="learn n-panel">
          <h2 className="ask">{g.day > RULES.days ? `${RULES.days}일 동안 알게 된 것` : "이번 판에서 알게 된 것"}</h2>
          <ol>{learned(g).map((line, i) => <li key={i}><b>{i + 1}</b>{line}</li>)}</ol>
        </section>
        <div className="push" />
        {use && <p className="use"><b>쓰이는 곳</b>{use}</p>}
        {me.wiki ? (
          <a className="btn n-blue wiki" href={`https://en.wikipedia.org/wiki/${me.wiki}`} target="_blank" rel="noopener noreferrer">
            <Icon name="lens" /><span>실제 미생물 보러가기<small>{me.name} 위키피디아 (영어)</small></span>
          </a>
        ) : <p className="nd">내가 만든 상상의 미생물이에요.</p>}
        <button className="btn n-go cta" onClick={p.onAgain}>새로 분양받기</button>
        <div className="grid3">
          <ShareButton game={g} />
          <button className="btn n-btn" onClick={p.onDex}><Icon name="book" /> 도감 보기</button>
          <button className="btn n-btn" onClick={p.onHome}>처음 화면</button>
        </div>
      </div>
    </main>
  );
}

export default function Play(p: Props) {
  const g = p.game, drugs = drugsIn(g);
  if (isOver(g)) return <Result {...p} />;
  if (g.day === 0)
    return (
      <main className="scr two play">
        <div className="pane"><TopBar {...p} /><Scene game={g} /></div>
        <div className="pane">
          <Message game={g} />
          <div className="push" />
          <p className="ask">어떤 집이 좋을까요?</p>
          <div className="grid2">
            {(["NA", "YPDA"] as const).map((m) => (
              <button key={m} className="btn n-btn choice" onClick={(e) => p.onMedium(m, e.detail === 0)}>
                <i className="ph"><Sprite name={`plate-${m}`} x={54} y={54} /></i>{m} 배지
              </button>
            ))}
          </div>
          {!g.hard && <button className="btn n-btn" onClick={p.onNote}><Icon name="note" /> 연구원 노트에서 힌트 보기</button>}
        </div>
      </main>
    );
  return (
    <main className="scr two play">
      <div className="pane"><TopBar {...p} /><Scene game={g} /><Gauge game={g} /></div>
      <div className="pane">
        <Message game={g} />
        <div className="tabs">
          <button className={`btn ${g.tab === "food" ? "n-sel" : "n-btn"}`} aria-pressed={g.tab === "food"} onClick={() => p.onTab("food")}><Icon name="flask" /> 밥 주기</button>
          <button className={`btn ${g.tab === "drug" ? "n-sel" : "n-btn"}`} aria-pressed={g.tab === "drug"} onClick={() => p.onTab("drug")}>
            <Icon name="vial" /> 항미생물제{g.bug && g.tab !== "drug" && <><i className="dotred" /><span className="vh">침입 있음</span></>}
          </button>
        </div>
        <div className="grps">
        <div className={`grp ${g.tab === "food" ? "on" : ""}`}>
          <p className="ask gh"><Icon name="flask" /> 밥 주기 <small>하루 한 번</small></p>
          <div className="grid2">
            {g.foods.map(([name], i) => <button key={name} style={fit(name, 19, 145)} className={`btn ${g.fed ? "n-off" : "n-btn"}`} disabled={g.fed} onClick={() => p.onFeed(i)}>{name}</button>)}
          </div>
        </div>
        <div className={`grp ${g.tab === "drug" ? "on" : ""}`}>
          <p className="ask gh"><Icon name="vial" /> 항미생물제 <small>오염됐을 때 열려요</small></p>
          <div className="grid2 drugs">
            {drugs.map((name, i) => <button key={name} style={{ ...fit(name, 17, 145), ...(i === drugs.length - 1 && drugs.length % 2 === 0 ? { gridColumn: "auto" } : {}) }} className={`btn ${g.bug ? "n-btn" : "n-off"}`} disabled={!g.bug} onClick={() => p.onDrug(name)}>{name}</button>)}
          </div>
        </div>
        </div>
        <div className="push" />
        <button className={`btn ${g.bug ? "n-btn" : "n-go"} cta`} onClick={p.onNext}>{g.day < RULES.days ? "다음 날로 넘어가기" : "마지막 날 마치기"}</button>
      </div>
    </main>
  );
}
