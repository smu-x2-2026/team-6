"use client";
import { useState } from "react";
import { build, emptyDraft, LIMITS, toDraft, type Draft } from "@/lib/custom";
import { setCustomMicrobes, type Microbe } from "@/lib/game";
import { loadCustom, saveCustom } from "@/lib/storage";
import Assemble from "./Assemble";
import Details from "./Details";
import MyMicrobes from "./MyMicrobes";

type Step = "list" | "look" | "details";

/** 미생물 만들기: 조립 → 이름과 밥 적기 → 내 미생물 목록 */
export default function Maker({ onHome, onPlay }: { onHome: () => void; onPlay: (id: string) => void }) {
  const [mine, setMine] = useState<Microbe[]>(loadCustom);
  const [step, setStep] = useState<Step>(mine.length ? "list" : "look");
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [notice, setNotice] = useState("");

  const store = (list: Microbe[]) => {
    if (!saveCustom(list)) return false;
    setCustomMicrobes(list);
    setMine(list);
    return true;
  };
  const edit = (d: Draft) => { setNotice(""); setDraft(d); setStep("look"); };
  const save = (d: Draft) => {
    const made = build(d, `my-${Date.now().toString(36)}`);
    const list = d.id ? mine.map((m) => (m.id === d.id ? made : m)) : [...mine, made].slice(0, LIMITS.maxMicrobes);
    if (!store(list)) return false;
    setNotice(`${made.name} 저장 완료! 이제 분양받거나 침입자로 만날 수 있어요.`);
    setStep("list");
    return true;
  };

  if (step === "look")
    return <Assemble look={draft.look} onChange={(look) => setDraft({ ...draft, look })} onNext={() => setStep("details")} onQuit={() => (mine.length ? setStep("list") : onHome())} />;
  if (step === "details") return <Details draft={draft} others={mine} onChange={setDraft} onBack={() => setStep("look")} onSave={save} />;
  return (
    <MyMicrobes
      list={mine} notice={notice} onHome={onHome} onPlay={onPlay} onNew={() => edit(emptyDraft())} onEdit={(m) => edit(toDraft(m))}
      onDelete={(m) => setNotice(store(mine.filter((x) => x.id !== m.id)) ? `${m.name}을(를) 지웠어요.` : "지우지 못했어요. 다시 눌러 주세요.")}
    />
  );
}
