import { useEffect, useLayoutEffect } from "react";
import { FIT, fitScreen } from "@/lib/fit";

/** 지금 맞춰 둔 화면과 배율 */
const now = { root: null as Element | null, look: "", vw: 0, vh: 0, scale: Infinity, scroll: false };
const set = (el: HTMLElement, v: Record<string, string>) => { for (const k in v) el.style.setProperty(k, v[k]); };

/** 게임 화면을 맞춘다. fresh면 처음부터 다시 재고, 아니면 내용이 넘칠 때만 더 줄인다 */
function fitFrame(fresh: boolean) {
  const frame = document.getElementById("frame"), root = frame?.firstElementChild as HTMLElement | null;
  if (!frame || !root) return;
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  if (window.innerWidth >= FIT.wide) { frame.removeAttribute("style"); now.root = null; return; }
  const same = !fresh && now.root === root && now.look === root.className && now.vw === vw && now.vh === vh;
  if (same && (now.scroll || root.offsetHeight * now.scale <= vh + 1)) return;
  const heightAt = (width: number) => { set(frame, { "--lw": `${width}px`, "--lh": "0px" }); return root.offsetHeight; };
  const f = fitScreen(vw, vh, heightAt, same ? now.scale : Infinity);
  set(frame, { "--lw": `${f.width}px`, "--lh": `${vh / f.scale}px`, "--left": `${f.left}px`, "--fit": f.scale === 1 ? "none" : `scale(${f.scale})` });
  set(frame, { "--rest": `${frame.offsetHeight * (f.scale - 1)}px` }); // 줄어든 만큼 아래에 남는 빈자리를 없앤다
  Object.assign(now, { root, look: root.className, vw, vh, scale: f.scale, scroll: f.scroll });
}
/** 겹쳐 뜨는 화면(도말, 뒤집기, 배양기)은 가운데에 두고 화면보다 크면 줄인다 */
function fitOverlay() {
  const col = document.querySelector<HTMLElement>(".ov.dim>.col");
  if (!col) return;
  const s = window.innerWidth >= FIT.wide ? 1 : Math.min(1, document.documentElement.clientWidth / FIT.base, window.innerHeight / col.offsetHeight);
  col.style.transform = s === 1 ? "" : `scale(${s})`;
}

/** 휴대폰에서 화면이 가운데에 오고 한 화면에 들어가게 한다. key가 바뀌면(다른 화면으로 가면) 처음부터 다시 맞춘다 */
export function useFit(key: string) {
  useLayoutEffect(() => { fitFrame(true); fitOverlay(); }, [key]);
  useEffect(() => {
    const changed = () => { fitFrame(false); fitOverlay(); };
    const resized = () => {
      // 글을 적는 동안에는 자판이 올라와 화면이 낮아져도 그대로 둔다
      if (document.activeElement?.matches("input,textarea,select") && now.vw === document.documentElement.clientWidth) return;
      fitFrame(true); fitOverlay();
    };
    // 화면을 돌린 직후에는 높이가 아직 옛 값인 기기가 있어서, 잠시 뒤 한 번 더 잰다
    let later: ReturnType<typeof setTimeout>;
    const turned = () => { resized(); clearTimeout(later); later = setTimeout(resized, 250); };
    const watch = new MutationObserver(changed);
    watch.observe(document.body, { childList: true, subtree: true, characterData: true });
    window.addEventListener("resize", turned);
    void document.fonts?.ready.then(resized); // 글꼴이 늦게 오면 글의 길이가 달라진다
    return () => { watch.disconnect(); clearTimeout(later); window.removeEventListener("resize", turned); };
  }, []);
}
