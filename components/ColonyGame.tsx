"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import * as G from "@/lib/game";
import type { Challenge as Task } from "@/lib/challenge";
import { INCUBATE_SOUND, resultSound, soundFor } from "@/lib/sound";
import { newlyOpen } from "@/lib/decor";
import { addRecord, finishChallenge, loadCustom, loadEarned } from "@/lib/storage";
import Challenge from "./Challenge";
import Dex from "./Dex";
import Home from "./Home";
import { FlipQuestion, Incubate } from "./Incubator";
import Maker from "./maker/Maker";
import Meet from "./meet/Meet";
import MiniGame from "./mini/MiniGame";
import Note from "./Note";
import Play from "./Play";
import Smear from "./Smear";
import { musicOn, setMusicOn, startMusic, stopMusic, watchMusic } from "./music";
import { play, unlock } from "./sound";
import { useClickSound } from "./useClickSound";
import { useFit } from "./useFit";
import WrongNote from "./WrongNote";
import { spriteNames } from "./Sprite";

type Screen = { at: "home" } | { at: "dex" } | { at: "challenge" } | { at: "maker" } | { at: "meet" } | { at: "play" } | { at: "mini"; id: string };
type Overlay = { at: "smear"; keyboard: boolean } | { at: "flip" } | { at: "incubate"; next: number } | null;

export default function ColonyGame() {
  const [screen, setScreen] = useState<Screen>({ at: "home" });
  const [game, setGame] = useState<G.Game | null>(null);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [note, setNote] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [won, setWon] = useState<Task | null>(null); // 이번 판으로 달성한 오늘의 도전 과제
  const [opened, setOpened] = useState<ReturnType<typeof newlyOpen> | null>(null); // 이번 판으로 새로 열린 꾸미기
  const [hard, setHard] = useState(false); // 미니게임 설명도 마지막에 고른 모드를 따른다
  const music = useSyncExternalStore(watchMusic, musicOn, () => true); // 배경음. 끈 적이 있으면 꺼진 채로 시작한다
  const current = useRef<G.Game | null>(null);

  const put = useCallback((g: G.Game | null) => { current.current = g; setGame(g); }, []);
  const act = useCallback((change: (g: G.Game) => G.Game) => {
    const before = current.current;
    if (!before) return;
    const after = change(before);
    const sound = soundFor(before, after); // 밥을 먹었을 때, 침입자를 없앴을 때
    if (sound) play(sound);
    if (!G.isOver(before) && G.isOver(after)) { // 한 판이 끝나는 순간 한 번만 저장
      const had = loadEarned();
      addRecord(after);
      setWon(finishChallenge(after));
      setOpened(newlyOpen(had, loadEarned()));
    }
    put(after);
  }, [put]);

  const go = (to: Screen) => { put(null); setOverlay(null); setNote(false); setWrong(false); setWon(null); setOpened(null); setScreen(to); };
  const home = () => go({ at: "home" });
  const start = (mode: boolean, id?: string) => { setHard(mode); setOverlay(null); setWon(null); setOpened(null); put(G.newGame(mode, Math.random, id)); setScreen({ at: "play" }); };

  // 이 기기에 저장된 내 미생물을 게임에 넣는다
  useEffect(() => G.setCustomMicrobes(loadCustom()), []);
  // 그림을 미리 받아 두어 표정이 바뀔 때 깜빡이지 않게 한다
  useEffect(() => { spriteNames.forEach((n) => { new Image().src = `/sprites/${n}.png`; }); }, []);

  // 오염된 동안 1초마다 확인. 도말, 뒤집기, 배양 화면이 떠 있으면 멈춘다
  const paused = !game?.bug || overlay !== null || G.isOver(game);
  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => {
      const size = current.current?.size ?? 0;
      act(G.sickTick);
      // 아파하는 표정은 2초 뒤에 돌아온다
      if ((current.current?.size ?? 0) < size) setTimeout(() => act(G.settle), 2000);
    }, 1000);
    return () => clearInterval(t);
  }, [paused, act]);

  // 결과 화면이 보이는 순간 한 번: A등급 이상은 환호, 그 아래는 야유
  const ended = game !== null && overlay === null && G.isOver(game);
  useEffect(() => {
    const sound = ended && current.current ? resultSound(current.current) : null;
    if (sound) play(sound);
  }, [ended]);
  // 브라우저는 사용자가 한 번 누른 뒤에만 소리를 허락한다. 첫 누름에 효과음을 준비하고 배경음을 켠다
  useEffect(() => {
    const first = () => { unlock(); if (musicOn()) startMusic(); };
    window.addEventListener("pointerdown", first, { once: true });
    window.addEventListener("keydown", first, { once: true });
    return () => { window.removeEventListener("pointerdown", first); window.removeEventListener("keydown", first); stopMusic(); };
  }, []);

  useClickSound();

  const closeOverlay = useCallback(() => setOverlay(null), []);
  const closeNote = useCallback(() => setNote(false), []);
  const closeWrong = useCallback(() => setWrong(false), []);
  const smeared = useCallback(() => { setOverlay(null); act(G.finishSmear); }, [act]);
  const pass = useCallback((flip?: boolean) => {
    const g = current.current;
    if (!g) return;
    setOverlay({ at: "incubate", next: g.day + 1 });
    play(INCUBATE_SOUND); // 배양기가 덜덜 떨리는 소리
    act((x) => G.nextDay(x, Math.random, flip ?? x.flip));
  }, [act]);

  // 휴대폰: 다른 화면으로 갈 때마다 화면 크기를 다시 맞춘다
  useFit(`${screen.at} ${game ? (G.isOver(game) ? "end" : game.day ? "day" : "start") : ""} ${overlay?.at ?? ""}`);

  const medium = game && G.microbe(game.me).medium;
  return (
    <>
      <div id="frame" inert={overlay !== null || note || wrong}>
        {screen.at === "home" && <Home onStart={start} onDex={() => go({ at: "dex" })} onMaker={() => go({ at: "maker" })} onChallenge={() => go({ at: "challenge" })} music={music} onMusic={() => setMusicOn(!music)} />}
        {screen.at === "maker" && <Maker onHome={home} onPlay={(id) => start(false, id)} />}
        {screen.at === "dex" && <Dex onHome={home} onMini={(id) => go({ at: "mini", id })} onWrong={() => setWrong(true)} onMeet={() => go({ at: "meet" })} />}
        {screen.at === "meet" && <Meet onDex={() => go({ at: "dex" })} />}
        {screen.at === "challenge" && <Challenge onHome={home} onStart={start} onMaker={() => go({ at: "maker" })} />}
        {screen.at === "mini" && <MiniGame id={screen.id} hard={hard} onDex={() => go({ at: "dex" })} />}
        {screen.at === "play" && game && (
          <Play
            game={game}
            won={won}
            opened={opened}
            onMedium={(m, keyboard) => (m === medium ? setOverlay({ at: "smear", keyboard }) : act(G.wrongMedium))}
            onFeed={(i) => act((g) => G.feed(g, i))}
            onDrug={(d) => act((g) => G.giveDrug(g, d))}
            onTab={(t) => act((g) => G.setTab(g, t))}
            onNext={() => (game.day === 1 && game.flip === undefined ? setOverlay({ at: "flip" }) : pass())}
            onAgain={() => start(hard)}
            onNote={() => setNote(true)}
            onDex={() => go({ at: "dex" })}
            onHome={home}
          />
        )}
      </div>
      {game && medium && overlay?.at === "smear" && <Smear me={game.me} medium={medium} keyboard={overlay.keyboard} onDone={smeared} onQuit={home} />}
      {game && medium && overlay?.at === "flip" && <FlipQuestion me={game.me} medium={medium} onAnswer={pass} onQuit={home} />}
      {medium && overlay?.at === "incubate" && <Incubate medium={medium} next={overlay.next} onDone={closeOverlay} />}
      {note && <Note onClose={closeNote} />}
      {wrong && <WrongNote onClose={closeWrong} />}
    </>
  );
}
