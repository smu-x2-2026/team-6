import { useEffect } from "react";
import { CLICK_SOUND } from "@/lib/sound";
import { play, playCount } from "./sound";

/**
 * 소리가 없는 버튼을 누르면 모두 같은 '똑' 소리를 낸다. 버튼마다 따로 붙이지 않고 화면 전체에서 한 번에 듣는다.
 * 누르는 동안 다른 소리(밥, 약, 배양기, 환호, 만나기, 미니게임)가 났으면 겹치지 않게 내지 않는다
 */
export function useClickSound() {
  useEffect(() => {
    let before = playCount();
    const press = () => { before = playCount(); };
    const click = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("button,a.btn")) return;
      const had = before;
      setTimeout(() => { if (playCount() === had) play(CLICK_SOUND); }); // 버튼이 하는 일이 끝난 바로 뒤에 확인한다
    };
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("keydown", press, true);
    window.addEventListener("click", click);
    return () => { window.removeEventListener("pointerdown", press, true); window.removeEventListener("keydown", press, true); window.removeEventListener("click", click); };
  }, []);
}
