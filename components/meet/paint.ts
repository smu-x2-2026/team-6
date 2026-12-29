// 꾸미기 그림(lib/decor.ts가 숫자로 그린 것)을 화면의 캔버스로 옮긴다.
import { DECOR, dressHand, drawHat, handFile, type Pic, type View } from "@/lib/decor";

/** 숫자 그림을 캔버스에 그린다. 캔버스 크기는 그림 크기에 맞춘다 */
export function show(c: HTMLCanvasElement, p: Pic) {
  c.width = p.w; c.height = p.h;
  c.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(p.d), p.w, p.h), 0, 0);
}
const cache = new Map<string, Promise<Pic>>();
/** 큰 손 그림 파일을 숫자 그림으로 읽는다. 한 번 읽으면 다시 받지 않는다 */
function readHand(file: string): Promise<Pic> {
  let got = cache.get(file);
  if (!got) {
    got = (async () => {
      const i = new Image();
      i.src = `/hand/${file}`;
      await i.decode();
      const c = document.createElement("canvas");
      c.width = i.width; c.height = i.height;
      const g = c.getContext("2d", { willReadFrequently: true })!;
      g.drawImage(i, 0, 0);
      return { w: i.width, h: i.height, d: g.getImageData(0, 0, i.width, i.height).data };
    })();
    got.catch(() => cache.delete(file)); // 못 읽었으면 다음에 다시 시도한다
    cache.set(file, got);
  }
  return got;
}
/** 장갑을 낀 큰 손. 원래 그림은 고치지 않는다 */
export async function glovedHand(view: View, glove: string): Promise<Pic> {
  const base = await readHand(handFile(glove, view));
  return dressHand({ w: base.w, h: base.h, d: new Uint8ClampedArray(base.d) }, glove, view);
}
/** 검지 끝에 씌운 모자와 그 자리(손 그림의 왼쪽 위에서 센 칸). 모자가 없으면 null */
export function hatOn(view: View, hat: string): { pic: Pic; x: number; y: number } | null {
  const [cx, top, width] = DECOR.hand[view].finger, made = drawHat(hat, width);
  return made && { pic: made.pic, x: Math.round(cx - made.ax), y: Math.round(top - made.ay) };
}
/** 그림 위에 다른 그림을 얹는다(빈 칸은 그대로 둔다). 미리보기를 만들 때 쓴다 */
export function stamp(to: Pic, from: Pic, x0: number, y0: number) {
  for (let y = 0; y < from.h; y++)
    for (let x = 0; x < from.w; x++) {
      const i = (y * from.w + x) * 4, X = x + x0, Y = y + y0;
      if (from.d[i + 3] && X >= 0 && Y >= 0 && X < to.w && Y < to.h) to.d.set(from.d.subarray(i, i + 4), (Y * to.w + X) * 4);
    }
}
