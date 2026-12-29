"use client";

import Link from "next/link";
import { useState } from "react";
import { MICROBES } from "@/lib/game";
import { LANDING, TABS, fill, type TabId } from "@/lib/landing";
import { Icon, Sprite } from "../Sprite";
import { useClickSound } from "../useClickSound";

const { intro, shots, guide } = LANDING;

function Intro() {
  return (
    <div className="lintro">
      <div className="lhead">
        <h2 className="lh2">{intro.head}</h2>
        <p>{intro.lead}</p>
        <p className="lwho"><Icon name="heart" /> {intro.who}</p>
      </div>
      <div className="lcast">
        {MICROBES.map((m) => (
          <div key={m.id} className="lcastc">
            <Sprite name={`blots-${m.wash}`} x={54} y={60} />
            <Sprite name={`${m.id}-s`} x={54} y={60} label={m.name} />
            <span className="lcastn">{m.name}</span>
          </div>
        ))}
      </div>
      <p className="lwhy n-msg"><b>{intro.whyTitle}</b>{intro.why}</p>
      <ul className="lpoints">
        {intro.points.map((p) => (
          <li key={p.title} className="n-panel">
            <h3 className="lh3"><Icon name={p.icon} /> {p.title}</h3>
            <p>{fill(p.text)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Preview() {
  const [at, setAt] = useState(0);
  const shot = shots[at];
  return (
    <div className="lprev">
      <div className="lpicks" role="group" aria-label="볼 화면 고르기">
        {shots.map((s, i) => (
          <button key={s.file} className={`btn ${i === at ? "n-sel" : "n-btn"}`} aria-pressed={i === at} onClick={() => setAt(i)}>{s.name}</button>
        ))}
      </div>
      <figure className="lshot" aria-live="polite">
        {/* eslint-disable-next-line @next/next/no-img-element -- 게임 화면을 찍은 그림을 그대로 보여 준다 */}
        <img key={shot.file} src={`/landing/${shot.file}.webp`} alt={`${shot.name} 화면`} />
        <figcaption><b>{shot.name}</b>{shot.text}</figcaption>
      </figure>
    </div>
  );
}

function Guide() {
  return (
    <div className="lguide">
      <ol className="lsteps">
        {guide.steps.map((s, i) => (
          <li key={s.title}>
            <b className="lnum" aria-hidden="true">{i + 1}</b>
            <div><h3 className="lh3">{s.title}</h3><p>{fill(s.text)}</p></div>
          </li>
        ))}
      </ol>
      <ul className="ltips n-msg">
        {guide.tips.map((t) => <li key={t}>{t}</li>)}
      </ul>
    </div>
  );
}

export default function Landing() {
  const [tab, setTab] = useState<TabId>("intro");
  useClickSound();
  const name = TABS.find((t) => t.id === tab)?.name;
  return (
    <main id="frame">
      <div className="lwin">
      <header className="ltop">
        <h1 className="llogo">{LANDING.title}</h1>
        <nav className="ltabs" aria-label="소개 페이지 메뉴">
          {TABS.map((t) => (
            <button key={t.id} className={`btn ${t.id === tab ? "n-sel" : "n-btn"}`} aria-pressed={t.id === tab} onClick={() => setTab(t.id)}>{t.name}</button>
          ))}
        </nav>
      </header>
      <section className="lpage" aria-label={name}>
        {tab === "intro" ? <Intro /> : tab === "preview" ? <Preview /> : <Guide />}
      </section>
      <footer className="lbottom">
        <p className="lwarn">{LANDING.warning}</p>
        <Link className="btn n-go cta" href="/">{LANDING.start}</Link>
      </footer>
      </div>
    </main>
  );
}
