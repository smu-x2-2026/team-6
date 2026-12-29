"use client";
import { useRef, useState } from "react";
import { drugName, findProblem, KNOWN_FOODS, LIMITS, ownDrugs, tidy, type Draft, type Problem } from "@/lib/custom";
import { DRUGS, MEDIA, RULES, type Medium, type Microbe } from "@/lib/game";
import { fit } from "../fit";
import { Icon } from "../Sprite";
import LookScene from "./LookScene";

const INPUT = "h-[45px] w-full min-w-0 rounded-none border-3 border-solid border-(--ink) bg-(--white) px-[9px] font-(family-name:--jua) text-[18px] text-(--ink) placeholder:text-[#5C696E]";

interface Props { draft: Draft; others: readonly Microbe[]; onChange: (next: (d: Draft) => Draft) => void; onBack: () => void; onSave: (d: Draft) => boolean }

/** 이름, 배지, 밥, 항미생물제 적기 */
export default function Details({ draft: d, others, onChange, onBack, onSave }: Props) {
  const form = useRef<HTMLFormElement>(null);
  const [typed, setTyped] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  // 여러 칸이 한꺼번에 바뀌어도(자동 완성 등) 서로 덮어쓰지 않게, 늘 최신 값에서 바꾼다
  const change = (part: (d: Draft) => Partial<Draft>) => { setProblem(null); onChange((now) => ({ ...now, ...part(now) })); };
  const own = ownDrugs(d.killedBy);
  const toggle = (name: string) => change(({ killedBy: k }) => ({ killedBy: k.includes(name) ? k.filter((x) => x !== name) : [...k, name] }));

  // 적어 둔 약을 목록에 넣은 결과. 문제가 있으면 null
  const withTyped = (): string[] | null => {
    const name = drugName(typed);
    if (!name || d.killedBy.some((x) => x.toLowerCase() === name.toLowerCase())) return d.killedBy;
    if (ownDrugs([name]).length && own.length >= LIMITS.maxOwnDrugs) {
      setProblem({ field: "drugs", text: `직접 적는 약은 ${LIMITS.maxOwnDrugs}개까지예요.` });
      return null;
    }
    return [...d.killedBy, name];
  };
  const add = () => { const killedBy = withTyped(); if (killedBy) { setTyped(""); change(() => ({ killedBy })); } };
  const submit = () => {
    const killedBy = withTyped(); // 추가를 누르지 않고 저장해도 적은 약을 잃지 않는다
    if (!killedBy) return;
    const ready = { ...d, killedBy };
    if (tidy(typed)) { setTyped(""); onChange((now) => ({ ...now, killedBy })); }
    const found = findProblem(ready, others);
    setProblem(found);
    if (found) form.current?.querySelector<HTMLElement>(`[data-field="${found.field}"]`)?.focus();
    else if (!onSave(ready)) setProblem({ field: "name", text: "이 브라우저에 저장하지 못했어요. 저장 공간이나 시크릿 모드를 확인해 주세요." });
  };
  const bad = (field: string) => (problem?.field === field ? { "aria-invalid": true, "aria-describedby": "problem" } : {});

  return (
    <main className="scr two font-(family-name:--jua) [--dot:var(--jua)]">
      <form ref={form} className="contents" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <div className="pane">
          <div className="bar2"><button type="button" className="btn n-btn sq" onClick={onBack} aria-label="조립 화면으로"><Icon name="back" /></button><h1 className="pt2">이름과 밥 적기</h1></div>
          <div><LookScene look={d.look} mood="happy" medium={d.medium ?? "none"} label="내가 조립한 미생물" /></div>
          <label className="ask mb-0"><span className="shrink-0">이름</span><input data-field="name" className={INPUT} value={d.name} maxLength={LIMITS.nameLength} placeholder="예: 말랑이" autoComplete="off" onChange={(e) => { const name = e.target.value; change(() => ({ name })); }} {...bad("name")} /></label>
          <fieldset className="m-0 border-0 p-0">
            <legend className="ask p-0">살 집(배지)</legend>
            <div className="grid2">
              {(Object.keys(MEDIA) as Medium[]).map((m, i) => (
                <button key={m} type="button" data-field={i ? undefined : "medium"} className={`btn text-[17px] ${d.medium === m ? "n-sel" : "n-btn"}`} aria-pressed={d.medium === m} onClick={() => change(() => ({ medium: m }))}>{m} · {MEDIA[m].for}</button>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="pane">
          <fieldset className="m-0 border-0 p-0">
            <legend className="ask p-0"><Icon name="flask" /> 밥 4개 <small>뒤로 갈수록 배불러요</small></legend>
            <div className="grid2">
              {d.foods.map((food, i) => (
                <label key={i} className="flex items-center gap-[6px] font-(family-name:--jua)">
                  <span className="w-[33px] shrink-0">+{RULES.foodValues[i]}</span>
                  <input data-field={`food${i}`} className={INPUT} style={fit(food, 18, 100)} value={food} maxLength={LIMITS.foodLength} list="foods" autoComplete="off" aria-label={`배부름 ${RULES.foodValues[i]} 밥`}
                    onChange={(e) => { const typedFood = e.target.value; change((now) => ({ foods: now.foods.map((f, j) => (j === i ? typedFood : f)) })); }} {...bad(`food${i}`)} />
                </label>
              ))}
            </div>
            <datalist id="foods">{KNOWN_FOODS.map((f) => <option key={f} value={f} />)}</datalist>
          </fieldset>
          <fieldset className="m-0 border-0 p-0">
            <legend className="ask p-0"><Icon name="vial" /> 작용하는 항미생물제</legend>
            <div className="grid grid-cols-2 gap-[3px]">
              {[...DRUGS.map((x) => x.name), ...own].map((name, i) => {
                const on = d.killedBy.includes(name);
                return <button key={name} type="button" data-field={i ? undefined : "drugs"} className={`btn min-h-[45px] text-[17px] ${on ? "n-sel" : "n-btn"}`} style={fit(name, 17, 125)} aria-pressed={on} onClick={() => toggle(name)}>{on && <span aria-hidden="true">✓</span>}{name}</button>;
              })}
            </div>
            <div className="mt-[6px] flex gap-[6px]">
              <input className={INPUT} value={typed} maxLength={LIMITS.drugLength} placeholder="다른 약 직접 적기" aria-label="다른 약 직접 적기" autoComplete="off"
                onChange={(e) => { setProblem(null); setTyped(e.target.value); }}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); add(); } }} />
              <button type="button" className="btn n-btn w-[84px] shrink-0 text-[17px]" onClick={add}>추가</button>
            </div>
          </fieldset>
          <p id="problem" role="alert" className={problem ? "msg n-alert min-h-0" : "hidden"}>{problem?.text}</p>
          {!problem && <p className="nd">내가 정하는 게임용 설정이라 실제와 다를 수 있어요. 이 기기의 브라우저에만 저장돼요.</p>}
          <div className="push" />
          <button type="submit" className="btn n-go cta">{d.id ? "고친 내용 저장하기" : "저장하기"}</button>
        </div>
      </form>
    </main>
  );
}
