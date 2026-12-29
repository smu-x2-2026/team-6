// 휴대폰에서 게임 화면을 한 화면에 맞추는 계산. 화면에 적용하는 일은 components/useFit.ts가 한다. 기준값은 data/fit.json.
import data from "../data/fit.json" with { type: "json" };

export const FIT = data;
/** scale 배율, width 배율을 곱하기 전의 폭, left 왼쪽 여백, scroll 한 화면에 안 들어가서 아래로 넘겨 보는지 */
export interface Fit { scale: number; width: number; left: number; scroll: boolean }

const place = (vw: number, scale: number, scroll: boolean): Fit => {
  const width = Math.min(FIT.max, vw / scale);
  return { scale, width, left: Math.max(0, (vw - width * scale) / 2), scroll }; // 남는 폭은 양옆에 똑같이 나눈다
};
/**
 * 화면(vw×vh)에 다 들어가는 가장 큰 배율을 찾는다. heightAt은 내용의 폭을 주면 높이를 알려 주는 함수다.
 * 작게 할수록 쓸 수 있는 폭이 넓어진다. limit은 이보다 크게 하지 않을 배율(한 화면 안에서 커졌다 작아졌다 하지 않게 한다)
 */
export function fitScreen(vw: number, vh: number, heightAt: (width: number) => number, limit = Infinity): Fit {
  const fits = (s: number) => heightAt(Math.min(FIT.max, vw / s)) * s <= vh + 0.5;
  const top = Math.min(FIT.grow, vw / FIT.base, limit);
  if (fits(top)) return place(vw, top, false);
  let lo = Math.round(FIT.shrink * 100), hi = Math.floor(top * 100);
  if (lo > hi || !fits(lo / 100)) return place(vw, Math.min(1, vw / FIT.narrow), true);
  while (lo < hi) { const m = Math.ceil((lo + hi) / 2); if (fits(m / 100)) lo = m; else hi = m - 1; }
  return place(vw, lo / 100, false);
}
