// 게임(첫 화면 "/")을 HTML 파일 하나로 묶는다. 인터넷이나 서버 없이 파일을 열기만 하면 된다.
// 쓰는 법: npm run build 를 먼저 돌린 뒤  node scripts/make-html.mjs  →  dist/colony-pet.html
// 새 패키지 없이 Node만 쓴다. 빌드 결과(.next)와 public 폴더의 그림·글꼴을 모두 파일 안에 넣는다.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";

const NEXT = ".next";
const PAGE = join(NEXT, "server/app/index.html");
const OUT = "dist/colony-pet.html";
const ASSET_DIRS = ["sprites", "hand"]; // 게임이 실행 중에 주소로 부르는 그림 폴더 (public 아래)
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2" };

if (!existsSync(PAGE)) {
  console.error("빌드 결과가 없어요. 먼저 npm run build 를 돌려 주세요.");
  process.exit(1);
}

const dataUrl = (file) => {
  const type = MIME[extname(file)];
  if (!type) throw new Error(`모르는 파일 종류: ${file}`);
  return `data:${type};base64,${readFileSync(file).toString("base64")}`;
};
const count = (text, part) => text.split(part).length - 1;

// 1. 실행 중에 부르는 그림: 주소 → 파일 내용
const assets = {};
for (const dir of ASSET_DIRS) {
  for (const name of readdirSync(join("public", dir))) {
    if (MIME[extname(name)]) assets[`/${dir}/${name}`] = dataUrl(join("public", dir, name));
  }
}

let html = readFileSync(PAGE, "utf8");

// 2. 처음부터 그려져 있는 그림 주소를 파일 내용으로 바꾼다
html = html.replace(/url\((\/(?:sprites|hand)\/[^)]+)\)/g, (all, path) => (assets[path] ? `url(${assets[path]})` : all));
html = html.replace(/src="(\/(?:sprites|hand)\/[^"]+)"/g, (all, path) => (assets[path] ? `src="${assets[path]}"` : all));

// 3. CSS: 글꼴과 그림을 넣어 <style>로 바꾼다
const cssLinks = [...new Set([...html.matchAll(/<link rel="stylesheet" href="(\/_next\/static\/[^"]+\.css)"[^>]*>/g)].map((m) => m[1]))];
let css = "";
for (const href of cssLinks) {
  const file = join(NEXT, href.replace("/_next/", ""));
  css += readFileSync(file, "utf8").replace(/url\(([^)]+)\)/g, (all, raw) => {
    const path = raw.replace(/^["']|["']$/g, "");
    if (path.startsWith("data:")) return all;
    if (path.startsWith("../media/")) return `url(${dataUrl(join(NEXT, "static/media", path.slice(9)))})`;
    const own = join("public", path);
    if (path.startsWith("/") && existsSync(own)) return `url(${dataUrl(own)})`;
    throw new Error(`CSS에서 찾지 못한 파일: ${path}`);
  });
  // 원래 주소는 빈 CSS로 바꿔서, 화면 코드가 "이미 불러온 스타일"로 알게 한다
  html = html.replaceAll(href, "data:text/css,");
}
if (css.includes("</style")) throw new Error("CSS 안에 </style 이 있어요");

// 4. 글꼴 미리 불러오기 주소는 빈 것으로 바꾼다 (글꼴은 CSS 안에 들어 있다)
html = html.replace(/\/_next\/static\/media\/[^"'\\ )]+\.woff2/g, "data:font/woff2;base64,");

// 5. 남은 바깥 주소가 없는지 확인한다 (표시로 남긴 묶음 주소만 빼고)
const left = [...new Set(html.match(/["'(]\/(?:_next\/static\/media|sprites|hand|fonts)\/[A-Za-z0-9_.-]+/g) ?? [])];
if (left.length) console.warn("확인 필요: 파일 안에 넣지 못한 주소", left.slice(0, 5));

// 6. 자바스크립트 묶음: 주소로 부르던 것을 파일 안에 넣는다
html = html.replace(/<link rel="preload" as="script"[^>]*>/g, "");
html = html.replace(/<script src="[^"]+" noModule=""><\/script>/g, "");
const chunks = [];
html = html.replace(/<script src="(\/_next\/static\/chunks\/[^"]+\.js)" async=""><\/script>/g, (all, src) => {
  const first = !chunks.includes(src);
  if (first) chunks.push(src);
  // 주소만 남긴 표시. type이 text/plain이라 브라우저가 불러오지 않는다. 화면 코드는 이것을 보고 "이미 불러왔다"고 안다.
  return first ? `<script src="${src}" type="text/plain" async=""></script>` : "";
});
const SELF = '"object"==typeof document?document.currentScript:void 0';
let inline = "";
for (const src of chunks) {
  let code = readFileSync(join(NEXT, decodeURIComponent(src).replace("/_next/", "")), "utf8");
  // 묶음은 자기 <script>의 주소로 자기 이름을 안다. 파일 안에 넣으면 주소가 없으므로 이름을 직접 알려 준다.
  const me = `{getAttribute:function(){return ${JSON.stringify(src)}}}`;
  if (!src.includes("/turbopack-") && !code.includes(SELF)) throw new Error(`묶음 형식이 달라졌어요: ${src}`);
  code = code.replaceAll(SELF, me);
  // HTML이 <script> 끝이나 주석으로 잘못 읽지 않게 "<"를 바꿔 적는다 (자바스크립트에서는 같은 뜻)
  code = code.replace(/<(\/script|script|!--)/gi, "\\x3c$1");
  inline += `<script>${code}\n</script>`;
}
if (count(html, "</body>") !== 1) throw new Error("</body>가 하나가 아니에요");
html = html.replace("</body>", () => `${inline}</body>`);

// 7. 실행 중에 "/sprites/이름.png" 같은 주소를 쓰면 파일 안의 그림으로 바꿔 주는 코드
const shim = `(function(){
var A=${JSON.stringify(assets)};
var one=function(v){return typeof v==="string"&&A[v]?A[v]:v};
var inCss=function(v){return typeof v==="string"&&v.indexOf("url(")>=0?v.replace(/url\\((['"]?)(\\/[^)'"]+)\\1\\)/g,function(all,q,p){return A[p]?'url("'+A[p]+'")':all}):v};
// <img>.src 에 주소를 넣을 때
var src=Object.getOwnPropertyDescriptor(HTMLImageElement.prototype,"src");
Object.defineProperty(HTMLImageElement.prototype,"src",{configurable:true,enumerable:src.enumerable,get:src.get,set:function(v){src.set.call(this,one(v))}});
// el.style.backgroundImage = "url(/sprites/..)" 처럼 스타일에 주소를 넣을 때.
// 크롬은 스타일 속성을 따로 바꿔 끼울 수 없어서, el.style 전체를 감싼 것(Proxy)을 돌려준다.
var st=Object.getOwnPropertyDescriptor(HTMLElement.prototype,"style"),seen=new WeakMap();
Object.defineProperty(HTMLElement.prototype,"style",{configurable:true,enumerable:st.enumerable,
  get:function(){
    var real=st.get.call(this),p=seen.get(real);
    if(!p){p=new Proxy(real,{get:function(t,k){var v=t[k];return typeof v==="function"?v.bind(t):v},set:function(t,k,v){t[k]=inCss(v);return true}});seen.set(real,p)}
    return p},
  set:function(v){st.set.call(this,inCss(v))}});
var setP=CSSStyleDeclaration.prototype.setProperty;
CSSStyleDeclaration.prototype.setProperty=function(k,v,pr){return setP.call(this,k,inCss(v),pr)};
// 미리보기 창처럼 주소가 보통 모양이 아닌 곳에서 열어도 화면이 멈추지 않게 한다
var U=window.URL;
window.URL=new Proxy(U,{construct:function(t,a){try{return Reflect.construct(t,a)}catch(e){return new t(String(a[0]),"http://localhost/")}}});
["pushState","replaceState"].forEach(function(k){var f=history[k];history[k]=function(state,title,url){try{return f.call(this,state,title,url)}catch(e){try{return f.call(this,state,title)}catch(e2){}}}});
var setA=Element.prototype.setAttribute;
Element.prototype.setAttribute=function(k,v){return setA.call(this,k,k==="src"?one(v):k==="style"?inCss(v):v)};
})();`;
const head = `<meta name="generator" content="scripts/make-html.mjs"/><script>${shim}</script><style>${css}</style>`;
if (count(html, "<head>") !== 1) throw new Error("<head>가 하나가 아니에요");
html = html.replace("<head>", () => `<head>${head}`);

mkdirSync("dist", { recursive: true });
writeFileSync(OUT, html);
console.log(`${OUT} 만들었어요: ${(html.length / 1024 / 1024).toFixed(1)}MB, 그림 ${Object.keys(assets).length}장, 묶음 ${chunks.length}개`);
