// Renders the 3D scenes to animated WebP. Usage: node render.mjs [scene ...] [--preview=4]
// Needs Edge or Chrome, and Python with Pillow. Set SOFTWARE_GL=1 on machines without a GPU, such as GitHub Actions.
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import os from "node:os";
import { spawn, spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";
import { BAGS, OWN_ICONS } from "./data.mjs";
const dir = path.dirname(fileURLToPath(import.meta.url)), args = process.argv.slice(2);
const preview = +(args.find((a) => a.startsWith("--preview="))?.split("=")[1] ?? 0);
const ALL = ["hero", "pass", "board", "xray", "city", "bags1", "bags2", "windows", "sign-email", "sign-linkedin", "sign-repos"];
const scenes = args.filter((a) => !a.startsWith("--")); if (!scenes.length) scenes.push(...ALL);
const out = path.join(dir, "frames"); fs.mkdirSync(out, { recursive: true });
const icons = !scenes.some((s) => s.startsWith("bags")) ? {} : Object.fromEntries(await Promise.all([...new Set(BAGS.flat().flatMap((b) => b.items.map((i) => i[0])))].map(async (s) => {
  if (OWN_ICONS[s]) return [s, OWN_ICONS[s]];
  const r = await fetch(`https://cdn.jsdelivr.net/npm/simple-icons@13/icons/${s}.svg`); if (!r.ok) throw new Error(`icon ${s}: ${r.status}`);
  return [s, (await r.text()).match(/ d="([^"]+)"/)[1]];
})));
const types = { ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".html": "text/html" };
const page = `<!DOCTYPE html><meta charset=utf-8><script type="importmap">{"imports":{"three":"/3d/node_modules/three/build/three.module.js","three/addons/":"/3d/node_modules/three/examples/jsm/"}}</script><script type="module" src="/3d/scenes.mjs"></script>`;
let browser, started = Date.now(); const root = path.dirname(dir), done = [];
const server = http.createServer((q, r) => {
  const url = new URL(q.url, "http://x");
  if (q.method === "POST") {
    const parts = []; q.on("data", (d) => parts.push(d)).on("end", () => {
      const body = Buffer.concat(parts), [, kind, scene, i] = url.pathname.split("/");
      r.end("ok");
      if (kind === "frame") fs.writeFileSync(path.join(out, `${scene}-${i.padStart(4, "0")}.png`), body);
      if (kind === "log") console.log(body.toString());
      if (kind === "scene") { fs.writeFileSync(path.join(out, `${scene}.json`), body); done.push(scene); console.log(`${scene}: ${JSON.parse(body).length} frames at ${((Date.now() - started) / 1000).toFixed(0)}s`); if (done.length === scenes.length) finish(); }
    }); return;
  }
  if (url.pathname === "/") { r.setHeader("content-type", "text/html"); return r.end(page); }
  if (url.pathname === "/icons.json") { r.setHeader("content-type", "application/json"); return r.end(JSON.stringify(icons)); }
  const file = path.join(root, decodeURIComponent(url.pathname));
  if (!file.startsWith(root) || !fs.existsSync(file)) { r.statusCode = 404; return r.end(); }
  r.setHeader("content-type", types[path.extname(file)] ?? "application/octet-stream"); fs.createReadStream(file).pipe(r);
}).listen(0, "127.0.0.1", () => {
  const exe = ["C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(fs.existsSync);
  if (!exe) { console.log("Edge or Chrome not found"); process.exit(1); }
  const gpu = process.env.SOFTWARE_GL ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : process.platform === "win32" ? ["--use-angle=d3d11"] : [];
  browser = spawn(exe, ["--headless=new", ...gpu, "--ignore-gpu-blocklist", "--no-first-run", `--user-data-dir=${path.join(os.tmpdir(), "profile-3d-browser")}`, `http://127.0.0.1:${server.address().port}/?scenes=${scenes}&preview=${preview}`], { stdio: "ignore" });
});
const guard = setTimeout(() => { console.log("timed out"); browser?.kill(); process.exit(1); }, 540000);
function finish() {
  clearTimeout(guard); browser.kill(); server.close();
  const res = spawnSync("python", [path.join(dir, "encode.py"), preview ? "sheet" : "webp", ...scenes], { stdio: "inherit" });
  process.exit(res.status ?? 1);
}
