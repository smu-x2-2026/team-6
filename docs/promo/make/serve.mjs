// 홍보 영상 그림을 그리는 작은 서버. 내 컴퓨터에서만 열린다. 쓰는 법: node docs/promo/make/serve.mjs → http://localhost:4180
// 게임 코드(TypeScript)를 브라우저가 바로 읽게 바꿔 주고, 그린 그림을 docs/promo/ 안에만 저장한다.
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { homedir } from "node:os";
import { extname, join, normalize } from "node:path";

const ROOT = join(import.meta.dirname, "../../..");
const OPEN = ["/public/", "/lib/", "/data/", "/components/", "/docs/promo/", "/docs/app-demo/"]; // 이 폴더만 보여 준다
const FONT = process.env.JUA_FONT ?? join(homedir(), "Library/Fonts/BMJUA_ttf.ttf");
const TYPE = { ".html": "text/html", ".js": "text/javascript", ".ts": "text/javascript", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".ttf": "font/ttf" };

createServer((req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, "http://x").pathname));
  const head = { "Access-Control-Allow-Origin": "http://localhost:3000", "Access-Control-Allow-Headers": "content-type", "Cache-Control": "no-store" };
  const end = (code, body = "", type = "text/plain") => { res.writeHead(code, { ...head, "Content-Type": `${type}; charset=utf-8` }); res.end(body); };
  if (req.method === "OPTIONS") return end(204);
  if (req.method === "POST") {
    const m = /^\/save\/(storyboard|shots|frames|audio)\/([a-z0-9-]+\.(?:png|f32))$/.exec(path), parts = [];
    if (!m) return end(400, "저장할 수 없는 이름");
    req.on("data", (d) => parts.push(d)).on("end", () => {
      const dir = join(ROOT, "docs/promo", { storyboard: "storyboard", shots: "make/shots", frames: "make/out/frames", audio: "make/out" }[m[1]]);
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, m[2]), Buffer.concat(parts));
      end(200, "저장함");
    });
    return;
  }
  if (path === "/") return end(200, readFileSync(join(import.meta.dirname, "index.html")), "text/html");
  if (path === "/jua.ttf") return existsSync(FONT) ? end(200, readFileSync(FONT), "font/ttf") : end(404, "주아 글꼴이 없다");
  const file = join(ROOT, path);
  if (!OPEN.some((o) => path.startsWith(o)) || path.includes("/.") || !existsSync(file)) return end(404, "없음");
  const body = readFileSync(file);
  end(200, extname(file) === ".ts" ? stripTypeScriptTypes(body.toString(), { mode: "transform" }) : body, TYPE[extname(file)] ?? "application/octet-stream");
}).listen(4180, "localhost", () => console.log("http://localhost:4180"));
