// 소개(랜딩) 페이지의 글과 탭. 글은 data/landing.json에 있다.
import data from "../data/landing.json" with { type: "json" };
import { LIMITS } from "./custom.ts";
import { MICROBES } from "./game.ts";

export type TabId = "intro" | "preview" | "guide";
export const LANDING = data;
export const TABS = data.tabs as { id: TabId; name: string }[];

/** 글 속의 {n}(기본 미생물 수)과 {max}(만들 수 있는 미생물 수)를 게임 데이터의 숫자로 바꾼다 */
export const fill = (text: string) =>
  text.replaceAll("{n}", String(MICROBES.length)).replaceAll("{max}", String(LIMITS.maxMicrobes));
