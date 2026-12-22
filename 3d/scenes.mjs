import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { TextGeometry } from "three/addons/geometries/TextGeometry.js";
import { FontLoader } from "three/addons/loaders/FontLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { NAME, ROLE, BOARD, BAGS } from "./data.mjs";

const post = (p, body) => fetch(p, { method: "POST", body });
addEventListener("error", (e) => post("/log", "ERROR " + e.message + " " + e.filename + ":" + e.lineno));
addEventListener("unhandledrejection", (e) => post("/log", "ERROR " + (e.reason?.stack ?? e.reason)));

const INK = "#16181C", CREAM = "#F5F0E4", YELLOW = "#FFC917", RED = "#D9482B", DIM = "#6B675C";
const SANS = "'Segoe UI', Helvetica, Arial, sans-serif", TAU = Math.PI * 2;
const params = new URLSearchParams(location.search), PREVIEW = +params.get("preview");
const ICONS = await (await fetch("/icons.json")).json();
const FONT = new FontLoader().parse(await (await fetch("/3d/node_modules/three/examples/fonts/helvetiker_bold.typeface.json")).json());

for (const g of Object.values(FONT.data.glyphs)) g.ha += 75; // the bevel needs looser letter spacing

/* ---------- helpers ---------- */
const mat = (color, rough = 0.55, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const glow = (color, k = 1.6) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.6 });
const mesh = (geo, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent?.add(o); return o; };
const rbox = (w, h, d, r = 0.1) => new RoundedBoxGeometry(w, h, d, 5, r);
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function letters(s, size, depth, m, width) {
  const g = new TextGeometry(s, { font: FONT, size, depth, curveSegments: 8, bevelEnabled: true, bevelThickness: size * 0.03, bevelSize: size * 0.02, bevelSegments: 3 });
  g.computeBoundingBox(); if (width) { const k = width / (g.boundingBox.max.x - g.boundingBox.min.x); g.scale(k, k, 1); g.computeBoundingBox(); }
  g.translate(-g.boundingBox.min.x, 0, 0); const o = mesh(g, m); o.userData.w = g.boundingBox.max.x - g.boundingBox.min.x; return o;
}
function canvasTex(w, h, draw) {
  const c = Object.assign(document.createElement("canvas"), { width: w, height: h }); draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const write = (g, s, x, y, size, color, weight = 700, align = "left") => { g.font = `${weight} ${size}px ${SANS}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); };
const glowTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.3, "rgba(255,255,255,.35)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const halo = (color, s, x, y, z, parent) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); o.scale.setScalar(s); o.position.set(x, y, z); parent.add(o); return o; };
function cloud(parent, s = 1, m = mat("#ffffff", 0.95)) {
  const g = new THREE.Group(); for (const [x, y, z, r] of [[-0.75, 0, 0, 0.42], [-0.2, 0.22, 0.05, 0.6], [0.45, 0.1, 0, 0.5], [0.95, -0.05, 0, 0.33], [0.1, -0.1, 0.25, 0.45]]) mesh(new THREE.SphereGeometry(r, 24, 16), m, x, y, z, g);
  g.scale.setScalar(s); parent.add(g); return g;
}
function plane3d() { // nose points to +x, about 3.6 long
  const g = new THREE.Group(), white = mat("#FBFAF5", 0.35), red = mat(RED, 0.45), grey = mat("#C5CBD8", 0.45), dark = mat("#26304A", 0.25);
  const prof = [[0, -1.85], [0.1, -1.8], [0.22, -1.35], [0.4, -0.7], [0.43, 0.2], [0.42, 1.0], [0.34, 1.42], [0.2, 1.66], [0.08, 1.75], [0, 1.76]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(50).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 40), white, 0, 0, 0, g); body.rotation.z = -Math.PI / 2;
  const slab = (pts, d, m) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3 }); };
  for (const side of [1, -1]) {
    const w = mesh(slab([[0.55, 0.2], [-0.35, 0.2], [-0.85, 1.95], [-0.5, 1.95]], 0.05), grey, 0, -0.12, 0, g); w.rotation.x = (Math.PI / 2) * 1; w.scale.y = side; w.rotation.x = Math.PI / 2 - side * 0.06;
    const h = mesh(slab([[-1.15, 0.08], [-1.6, 0.08], [-1.85, 0.75], [-1.62, 0.75]], 0.04), red, 0, 0.1, 0, g); h.rotation.x = Math.PI / 2; h.scale.y = side;
    const e = mesh(new THREE.CapsuleGeometry(0.13, 0.36, 6, 20), red, 0.12, -0.33, side * 0.85, g); e.rotation.z = Math.PI / 2; mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.02, 20), dark, 0.42, -0.33, side * 0.85, g).rotation.z = Math.PI / 2;
    for (let i = 0; i < 9; i++) mesh(new THREE.SphereGeometry(0.045, 10, 8), dark, 0.95 - i * 0.2, 0.1, side * 0.405, g);
  }
  mesh(slab([[-1.05, 0.25], [-1.65, 0.12], [-1.95, 1.05], [-1.6, 1.05]], 0.06), red, 0, 0, -0.03, g);
  const cock = mesh(new THREE.SphereGeometry(0.27, 24, 14), dark, 1.32, 0.16, 0, g); cock.scale.set(0.85, 0.62, 1);
  return g;
}
function lights(scene, { sun = 2.6, sunColor = "#FFF1DC", at = [5, 9, 8], size = 9, hemi = 0.5, sky = "#ffffff", ground = "#8890a0" } = {}) {
  const d = new THREE.DirectionalLight(sunColor, sun); d.position.set(...at); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); d.shadow.radius = 6; d.shadow.bias = -0.0004; d.shadow.normalBias = 0.03;
  Object.assign(d.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 50 }); scene.add(d, new THREE.HemisphereLight(sky, ground, hemi));
}
const cam = (fov, w, h, pos, look) => { const c = new THREE.PerspectiveCamera(fov, w / h, 0.1, 200); c.position.set(...pos); c.lookAt(...look); return c; };
const even = (sec, fps) => Array.from({ length: Math.round(sec * fps) }, (_, i) => ({ t: i / fps, d: Math.round(1000 / fps) }));

/* ---------- scenes ---------- */
const S = {};
S.hero = () => {
  const w = 1000, h = 460, T = 6, scene = new THREE.Scene(), camera = cam(23.5, w, h, [0, 5.2, 25], [0, 2.75, 0]);
  scene.background = canvasTex(1000, 460, (g) => { const s = g.createLinearGradient(0, 0, 0, 215); [["#141F45", 0], ["#46508C", 0.45], ["#D0747C", 0.78], ["#FFBD75", 1]].forEach(([c, o]) => s.addColorStop(o, c)); g.fillStyle = s; g.fillRect(0, 0, 1000, 460); });
  scene.fog = new THREE.Fog("#C88080", 34, 75);
  lights(scene, { sun: 2.3, sunColor: "#FFD3A3", at: [9, 10, 12], size: 14, hemi: 1.1, sky: "#A9B4F0", ground: "#8A5A5A" });
  const asphalt = mesh(new THREE.PlaneGeometry(160, 60), mat("#31364A", 0.95), 0, 0, -8, scene); asphalt.rotation.x = -Math.PI / 2;
  const run = mesh(new THREE.BoxGeometry(80, 0.06, 2.6), mat("#1F2330", 0.9), 0, 0, 5, scene); run.castShadow = false;
  for (let i = 0; i < 16; i++) mesh(new THREE.BoxGeometry(1.2, 0.02, 0.14), mat("#F1F1EC", 0.8), -18 + i * 2.4, 0.04, 5, scene);
  const sun = mesh(new THREE.SphereGeometry(3, 48, 32), new THREE.MeshBasicMaterial({ color: "#FFE0A0", fog: false }), 13.5, 1.9, -24, scene); halo("#FF9E5A", 17, 13.5, 1.9, -24.5, scene); sun.castShadow = false;
  for (const [x, z, r, sy] of [[-22, -28, 9, 0.45], [-6, -32, 12, 0.36], [6, -30, 8, 0.4], [25, -30, 10, 0.42]]) { const o = mesh(new THREE.SphereGeometry(r, 40, 20), mat("#5B4A78", 1), x, 0, z, scene); o.scale.y = sy; o.castShadow = false; }
  const tw = []; for (let i = 0; i < 38; i++) { const s = halo("#ffffff", 0.22 + rnd() * 0.3, -22 + rnd() * 44, 9.5 + rnd() * 6, -26, scene); s.material.fog = false; tw.push([s, rnd()]); }
  // terminal and name
  const term = new THREE.Group(); term.position.set(-2.9, 0, -0.6); scene.add(term);
  mesh(rbox(11.4, 1.9, 3, 0.18), mat("#3A4166", 0.6), 0, 0.95, 0, term); mesh(rbox(12.2, 0.34, 3.7, 0.16), mat("#E9E4D8", 0.5), 0, 2.05, 0, term); mesh(rbox(11.8, 0.14, 3.3, 0.06), mat("#C9C4B8", 0.6), 0, 0.07, 0.15, term);
  for (let i = 0; i < 14; i++) mesh(rbox(0.56, 0.78, 0.08, 0.05), rnd() > 0.2 ? glow("#FFC868", 0.9) : mat("#5A6390", 0.3), -5.07 + i * 0.78, 0.6, 1.5, term);
  mesh(rbox(5.9, 0.62, 0.22, 0.1), mat(YELLOW, 0.4), 0, 1.48, 1.62, term); const role = letters(ROLE, 0.34, 0.06, mat(INK, 0.5), 5.1); role.position.set(-2.55, 1.35, 1.74); term.add(role);
  const name = letters(NAME, 1.2, 0.42, mat("#FFF7E4", 0.35, { emissive: "#FFB765", emissiveIntensity: 0.16 }), 11.2); name.position.set(-5.6, 2.62, 0.35); term.add(name);
  for (let i = 0; i < 9; i++) mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 8), mat("#8189A8", 0.5), -5.1 + i * 1.28, 2.42, 0.5, term);
  // tower
  const tower = new THREE.Group(); tower.position.set(6.3, 0, -1.4); scene.add(tower);
  mesh(new THREE.CylinderGeometry(0.5, 0.78, 3.7, 40), mat("#ECE6D8", 0.6), 0, 1.85, 0, tower); mesh(new THREE.CylinderGeometry(0.565, 0.6, 0.35, 40), mat(RED, 0.5), 0, 2.9, 0, tower); mesh(new THREE.CylinderGeometry(1.05, 0.62, 0.35, 40), mat("#E9E4D8", 0.5), 0, 3.8, 0, tower);
  mesh(new THREE.CylinderGeometry(1.2, 0.98, 0.72, 12), mat("#7FD0EA", 0.15, { emissive: "#58B6D8", emissiveIntensity: 0.35, flatShading: true }), 0, 4.3, 0, tower); mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.16, 40), mat("#3A4166", 0.5), 0, 4.74, 0, tower); mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.8, 8), mat("#3A4166"), 0, 5.2, 0, tower);
  const beacon = mesh(new THREE.SphereGeometry(0.11, 16, 12), glow("#FF4A38", 2), 0, 5.65, 0, tower), bh = halo("#FF4A38", 1.6, 0, 5.65, 0.1, tower);
  const radar = mesh(rbox(1, 0.28, 0.08, 0.03), mat("#F5F0E4", 0.5), 0.55, 4.98, 0, tower);
  for (const [x, z, s] of [[8.6, 0.4, 1], [9.6, -1.3, 1.35], [10.7, 0.2, 0.9], [-9.9, 0.9, 1.1], [-10.9, -0.8, 1.4]]) { mesh(new THREE.CylinderGeometry(0.08 * s, 0.1 * s, 0.5 * s, 10), mat("#6B4A3A"), x, 0.25 * s, z, scene); mesh(new THREE.SphereGeometry(0.55 * s, 24, 18), mat("#3F7F6B", 0.9), x, 0.95 * s, z, scene).scale.y = 1.2; }
  const lamps = []; for (let i = 0; i < 22; i++) for (const z of [3.45, 6.55]) { const x = -12.6 + i * 1.2; const b = mesh(new THREE.SphereGeometry(0.06, 12, 8), glow(YELLOW, 1), x, 0.1, z, scene); lamps.push([b, halo("#FFB52E", 0.9, x, 0.12, z + 0.02, scene), i]); }
  const clouds = [[-9.5, 7.6, -9, 1], [2.2, 8.2, -12, 1.2], [12, 7.6, -10, 0.9]].map(([x, y, z, s]) => [cloud(scene, s, mat("#F3B9B4", 1)), x, y, z]);
  const p = plane3d(); p.scale.setScalar(1.02); scene.add(p);
  return { w, h, scene, camera, frames: even(T, 15), radius: 26, update(t) {
    const u = t / T, x = -17 + 36 * (0.35 * u + 0.65 * u * u), k = Math.max(0, x - 0.5), y = 0.78 + 0.036 * k * k;
    p.position.set(x, y, 5); p.rotation.set(0, 0, Math.atan(0.072 * k) * smooth(k / 2 + 0.05) + 0.12 * smooth((x + 1.5) / 2) * (1 - smooth((x - 3) / 5)));
    camera.position.x = Math.sin(u * TAU) * 1.5; camera.position.y = 5.2 + Math.cos(u * TAU) * 0.25; camera.lookAt(0, 2.75, 0); radar.rotation.y = u * TAU * 2; radar.position.set(0.0, 4.98, 0);
    const on = Math.sin(u * TAU * 4) > 0 ? 1 : 0.12; beacon.material.emissiveIntensity = 2 * on; bh.material.opacity = on;
    for (const [b, hl, i] of lamps) { const f = 1 - ((((u * 6 - i / 22) % 1) + 1) % 1); const v = 0.2 + 0.8 * f * f * f; b.material.emissiveIntensity = 0.5 + 1.8 * v; hl.material.opacity = v; }
    for (const [s, f] of tw) s.material.opacity = 0.55 + 0.45 * Math.sin((u * 2 + f) * TAU); clouds.forEach(([c, cx, cy, cz], i) => c.position.set(cx + Math.sin((u + i / 3) * TAU) * 0.5, cy, cz));
  } };
};
S.pass = async () => {
  const w = 1000, h = 460, T = 5, scene = new THREE.Scene(), camera = cam(24, w, h, [0, 0, 10.6], [0, 0, 0]);
  lights(scene, { sun: 2.4, at: [-3, 5, 9], size: 6, hemi: 0.9 });
  let svg = await (await fetch("/3d/boarding-pass.svg")).text();
  svg = svg.replace(/<g><g transform="rotate\(90\) translate.*?<\/animateMotion><\/g>|<g><g transform="rotate\(90\) translate.*?<animateMotion[^>]*\/><\/g>/s, "").replace(/<text[^>]*>(IDEA|PROD)<\/text>/g, "").replace(/<mask[\s\S]*?<\/mask>/, "").replace('mask="url(#m)"', "").replace('width="900" height="346" role', 'width="2250" height="865" role');
  const img = new Image(); img.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })); await img.decode();
  const tex = canvasTex(2250, 865, (g) => g.drawImage(img, 0, 0, 2250, 865));
  const W = 9, H = 3.46, r = 0.24, s = new THREE.Shape(), nx = 6.68 - W / 2, n = 0.17, x = W / 2, y = H / 2;
  s.moveTo(-x + r, -y); s.lineTo(nx - n, -y); s.absarc(nx, -y, n, Math.PI, 0, true); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(nx + n, y); s.absarc(nx, y, n, 0, -Math.PI, true); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  const card = new THREE.Group(); card.scale.setScalar(0.94); scene.add(card);
  const back = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: false, curveSegments: 20 }), mat("#D8CFB8", 0.7), 0, 0, -0.11, card); back.castShadow = false;
  const fg = new THREE.ShapeGeometry(s, 20), uv = fg.attributes.uv, pos = fg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / W + 0.5, pos.getY(i) / H + 0.5);
  mesh(fg, mat("#ffffff", 0.6, { map: tex }), 0, 0, 0, card).castShadow = false;
  const a = letters("IDEA", 0.52, 0.16, mat(INK, 0.95, { envMapIntensity: 0.4 })); a.position.set(-4.12, 0.03, 0); card.add(a); const b = letters("PROD", 0.52, 0.16, mat(INK, 0.95, { envMapIntensity: 0.4 })); b.position.set(1.9 - b.userData.w, 0.03, 0); card.add(b);
  const x0 = -4.12 + a.userData.w + 0.25, x1 = 1.9 - b.userData.w - 0.25, p = plane3d(); card.add(p);
  return { w, h, scene, camera, frames: even(T, 15), update(t) {
    const u = t / T, k = smooth(u), sc = 0.2 * smooth(u * 9) * smooth((1 - u) * 9), sl = Math.cos(k * Math.PI);
    card.rotation.set(-0.1 + Math.cos(u * TAU) * 0.09, Math.sin(u * TAU) * 0.3, Math.sin(u * TAU) * 0.012);
    p.scale.setScalar(Math.max(0.001, sc)); p.position.set(x0 + (x1 - x0) * k, 0.2 + Math.sin(k * Math.PI) * 0.62, 0.3 + Math.sin(k * Math.PI) * 0.75); p.rotation.set(0.75, 0, sl * 0.6);
  } };
};
S.board = () => {
  const w = 1000, h = 500, scene = new THREE.Scene(), camera = cam(24, w, h, [-0.9, -0.55, 12], [0, 0.1, 0]); const CW = 0.28, N = 12, FLIP = 0.15, PASS = 3, HOLD = 1.9, FPS = 20;
  lights(scene, { sun: 2.5, at: [-4, 6, 9], size: 6, hemi: 0.8 });
  const H = 4.22, px = (x) => (x - 450) / 100, py = (y) => (211 - y) / 100, g0 = new THREE.Group(); scene.add(g0);
  mesh(rbox(9.3, H + 0.3, 0.5, 0.16), mat("#1C1F26", 0.45), 0, 0, -0.3, g0); mesh(rbox(9.5, 0.12, 0.62, 0.05), mat("#3A3F4B", 0.35, { metalness: 0.6 }), 0, H / 2 + 0.16, -0.28, g0);
  for (const x of [-3.2, 3.2]) mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 16), mat("#8F96A5", 0.3, { metalness: 0.8 }), x, H / 2 + 0.75, -0.3, g0);
  const face = canvasTex(2700, 1266, (g) => { g.scale(3, 3); write(g, "Departures", 84, 53, 32, "#fff"); write(g, "All terminals open", 876, 50, 16, "#A3A7AF", 400, "right"); write(g, "Terminal", 24, 97, 14, YELLOW, 400); write(g, "Now boarding", 220, 97, 14, YELLOW, 400); write(g, "What I do there", 584, 97, 14, YELLOW, 400);
    BOARD.forEach(([, n, what], r) => { const y = 108 + r * 74; g.fillStyle = "#3A3F48"; g.fillRect(24, y, 852, 1); write(g, n, 80, y + 45, 23, "#fff"); write(g, what, 584, y + 43, 18, "#D5D8DE", 400); }); });
  const f = mesh(new THREE.PlaneGeometry(9, H), new THREE.MeshBasicMaterial({ map: face, transparent: true, toneMapped: false }), 0, 0, -0.045, g0); f.castShadow = f.receiveShadow = false;
  const badge = (x, y) => mesh(rbox(0.44, 0.44, 0.16, 0.06), mat(YELLOW, 0.4), px(x), py(y), 0, g0);
  badge(46, 42); const ip = mesh(new THREE.PlaneGeometry(0.36, 0.36), mat("#fff", 0.5, { transparent: true, map: canvasTex(192, 192, (g) => { g.translate(96, 96); g.rotate(Math.PI / 4); g.scale(8, 8); g.translate(-11.5, -12); g.fillStyle = INK; g.fill(new Path2D("M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z")); }) }), px(46), py(42), 0.085, g0); ip.castShadow = false;
  const cache = {}, half = (ch, col, top) => (cache[ch + col + top] ??= mat("#ffffff", 0.5, { side: THREE.FrontSide, map: canvasTex(104, 88, (g) => { g.fillStyle = top ? "#343943" : "#2B2F38"; g.fillRect(0, 0, 104, 88); g.font = "700 122px Consolas, monospace"; g.textAlign = "center"; g.fillStyle = col; g.fillText(ch, 52, top ? 130 : 42); }) }));
  const geo = new THREE.PlaneGeometry(CW - 0.02, 0.215), cells = [];
  BOARD.forEach(([gate, , , skills], r) => {
    const y = 108 + r * 74 + 37, col = r % 2 ? "#ffffff" : YELLOW; badge(45, y); const l = letters(gate, 0.24, 0.03, mat(INK, 0.5)); l.position.set(px(45) - l.userData.w / 2, py(y) - 0.12, 0.08); g0.add(l);
    for (let i = 0; i < N; i++) {
      const c = new THREE.Group(); c.position.set(px(220 + i * 28 + 13), py(y), 0.02); g0.add(c); mesh(rbox(CW - 0.005, 0.47, 0.06, 0.02), mat("#101216", 0.7), 0, 0, -0.045, c);
      const top = mesh(geo, null, 0, 0.1115, 0, c), bot = mesh(geo, null, 0, -0.1115, 0, c), leaf = new THREE.Group(); c.add(leaf); leaf.position.z = 0.006;
      const front = mesh(geo, null, 0, 0.1115, 0.003, leaf), rear = mesh(geo, null, 0, 0.1115, -0.003, leaf); rear.rotation.x = Math.PI;
      cells.push({ top, bot, leaf, front, rear, r, i, col, skills });
    }
  });
  const AB = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", at = (c, k) => c.skills[k % c.skills.length][c.i] ?? " ";
  const K = BOARD[0][3].length, move = PASS * FLIP + (N - 1) * 0.035 + 3 * 0.12 + 0.05, step = HOLD + move, frames = [];
  for (let k = 0; k < K; k++) { frames.push({ t: k * step, d: HOLD * 1000 }); for (let q = 1; q <= Math.ceil(move * FPS); q++) frames.push({ t: k * step + HOLD + q / FPS - 0.001, d: 1000 / FPS }); }
  return { w, h, scene, camera, frames, update(t) {
    const k = Math.floor(t / step), m = t - k * step - HOLD;
    for (const c of cells) {
      const from = at(c, k), to = at(c, k + 1), seq = [from]; if (from !== to || from !== " ") for (let j = 1; j < PASS; j++) seq.push(AB[(c.i * 7 + k * 5 + c.r * 3 + j * 9) % 26]); seq.push(to); if (from === " " && to === " ") seq.splice(0, seq.length, " ", " ");
      const v = Math.min(seq.length - 1 - 1e-6, Math.max(0, (m - c.i * 0.035 - c.r * 0.12) / FLIP)), n = Math.floor(v), ang = seq.length < 3 ? 0 : v >= seq.length - 1 - 2e-6 ? Math.PI : Math.PI * (v - n) ** 1.5;
      c.top.material = half(seq[n + 1], c.col, true); c.bot.material = half(seq[n], c.col, false); c.front.material = half(seq[n], c.col, true); c.rear.material = half(seq[n + 1], c.col, false); c.leaf.rotation.x = ang;
    }
  } };
};
const bagScene = (row) => () => {
  const bags = BAGS[row], rows = Math.max(...bags.map((b) => Math.ceil(b.items.length / b.cols))), w = 1000, bh = rows * 1.04 + 0.34, h = row ? 420 : 530, T = 5, scene = new THREE.Scene();
  const camera = cam(20, w, h, [0, bh / 2 + 1.1, row ? 12.9 : 16], [0, bh / 2 + 0.02, 0]); lights(scene, { sun: 2.6, at: [-4, 9, 10], size: 7, hemi: 0.85 });
  mesh(rbox(9.35, 0.42, 1.9, 0.2), mat("#2B2F38", 0.6), 0, -0.37, 0, scene); const slats = []; for (let i = 0; i < 16; i++) slats.push(mesh(rbox(0.5, 0.05, 1.7, 0.02), mat("#454B59", 0.55), 0, -0.155, 0, scene));
  for (let i = 0; i < 15; i++) mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.05, 20), mat(YELLOW, 0.4), -4.2 + i * 0.6, -0.37, 0.96, scene).rotation.x = Math.PI / 2;
  const list = bags.map((b, bi) => {
    const W = b.w / 100, g = new THREE.Group(), piv = new THREE.Group(), D = 1.15; g.position.set(b.x / 100 - 4.5 + W / 2, 0.02, 0); g.add(piv); scene.add(g);
    mesh(rbox(W, bh, D, 0.3), mat(b.shell, 0.42), 0, bh / 2 + 0.1, 0, piv); for (let x = -W / 2 + 0.4; x < W / 2 - 0.3; x += 0.4) mesh(rbox(0.12, bh - 0.36, 0.1, 0.05), mat(b.rib, 0.5), x, bh / 2 + 0.1, D / 2, piv);
    for (const x of [-1, 1]) for (const z of [-0.35, 0.35]) mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 20), mat("#15171B", 0.5), x * (W / 2 - 0.55), 0.03, z, piv).rotation.x = Math.PI / 2;
    const top = bh + 0.1, cv = new THREE.CatmullRomCurve3([[-0.6, -0.05], [-0.6, 0.3], [-0.45, 0.46], [0, 0.48], [0.45, 0.46], [0.6, 0.3], [0.6, -0.05]].map(([x, y]) => new THREE.Vector3(x, top + y, 0))); mesh(new THREE.TubeGeometry(cv, 60, 0.075, 14), mat("#8E95A3", 0.3, { metalness: 0.7 }), 0, 0, 0, piv);
    const tw = b.title.length * 0.15 + 0.52, tag = new THREE.Group(); tag.position.set(0, top + 0.47, 0.1); piv.add(tag); mesh(rbox(tw, 0.42, 0.09, 0.04), mat(YELLOW, 0.4), 0, -0.24, 0, tag); mesh(new THREE.TorusGeometry(0.1, 0.02, 10, 24), mat("#8E95A3", 0.3, { metalness: 0.7 }), 0, 0, -0.04, tag).rotation.y = Math.PI / 2;
    const tl = letters(b.title, 0.2, 0.03, mat(INK, 0.5)); tl.position.set(-tl.userData.w / 2, -0.33, 0.045); tag.add(tl);
    const n = Math.ceil(b.items.length / b.cols), cw = (W - 0.24) / b.cols, ch = (bh - 0.18) / n;
    b.items.forEach(([ic, name, c], i) => {
      const round = (i + Math.floor(i / b.cols)) % 2 === 0, tex = canvasTex(320, 320, (q) => {
        q.fillStyle = round ? c : CREAM; q.fillRect(0, 0, 320, 320); if (round) { q.lineWidth = 16; q.strokeStyle = "#fff"; q.beginPath(); q.arc(160, 160, 152, 0, 7); q.stroke(); } else { q.strokeStyle = c; q.lineWidth = 6; q.setLineDash([16, 12]); q.strokeRect(22, 22, 276, 276); }
        q.save(); const k = 5.1; q.translate(160 - 12 * k, 122 - 12 * k); q.scale(k, k); q.fillStyle = round ? "#fff" : c; q.fill(new Path2D(ICONS[ic]), "evenodd"); q.restore(); write(q, name, 160, 250, name.length > 9 ? 40 : 46, round ? "#fff" : c, 700, "center"); });
      const st = new THREE.Group(); st.position.set(-W / 2 + 0.12 + cw * ((i % b.cols) + 0.5), 0.1 + bh - 0.09 - ch * (Math.floor(i / b.cols) + 0.5), D / 2 + 0.09); st.rotation.z = -(((i * 37 + row * 11 + bi * 5) % 17) - 8) * 0.0174; piv.add(st);
      const m = mat("#fff", 0.35, { map: tex }), edge = mat(round ? "#fff" : "#E4DCC8", 0.5);
      if (round) { const o = mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.1, 56), edge, 0, 0, 0, st); o.rotation.x = Math.PI / 2; mesh(new THREE.CircleGeometry(0.47, 56), m, 0, 0, 0.052, st); }
      else { mesh(rbox(0.9, 0.9, 0.1, 0.045), edge, 0, 0, 0, st); mesh(new THREE.PlaneGeometry(0.84, 0.84), m, 0, 0, 0.053, st); }
    });
    return { g, piv, tag, bi };
  });
  return { w, h, scene, camera, frames: even(T, 15), update(t) {
    const u = t / T; slats.forEach((s, i) => { const x = ((i * 0.6 + u * 2.4) % 9.6) - 4.8; s.position.x = x; s.visible = Math.abs(x) < 4.3; });
    for (const { piv, tag, bi } of list) { const p = (u + bi * 0.37) % 1, hop = Math.max(0, Math.sin(((p - 0.1) / 0.16) * Math.PI)) * (p > 0.1 && p < 0.26 ? 1 : 0); piv.rotation.y = Math.sin((u + bi * 0.25) * TAU) * 0.13; piv.position.y = hop * 0.13; piv.rotation.z = hop * 0.012 * (bi ? 1 : -1); tag.rotation.z = Math.sin((u * 2 + bi * 0.3) * TAU) * 0.09; }
  } };
};
S.bags1 = bagScene(0); S.bags2 = bagScene(1);
S.windows = () => {
  const w = 1000, h = 300, T = 6, scene = new THREE.Scene(), camera = cam(6.9, w, h, [0, 0, 24], [0, 0, 0]); scene.background = new THREE.Color("#EDE6D6"); lights(scene, { sun: 2.2, at: [-4, 5, 8], size: 7, hemi: 0.9 });
  const pill = (P, x, W, H) => { const r = W / 2, q = new P(); q.moveTo(x - r, -H / 2 + r); q.lineTo(x - r, H / 2 - r); q.absarc(x, H / 2 - r, r, Math.PI, 0, true); q.lineTo(x + r, -H / 2 + r); q.absarc(x, -H / 2 + r, r, 0, -Math.PI, true); return q; };
  const wall = new THREE.Shape([[-8, -3], [8, -3], [8, 3], [-8, 3]].map(([x, y]) => new THREE.Vector2(x, y))), xs = [0.35, 2.05, 3.75]; xs.forEach((x) => wall.holes.push(pill(THREE.Path, x, 1.2, 1.9)));
  mesh(new THREE.ExtrudeGeometry(wall, { depth: 0.3, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 5, curveSegments: 40 }), mat("#EFE8D9", 0.65), 0, 0, -0.35, scene);
  xs.forEach((x) => { const fr = pill(THREE.Shape, x, 1.42, 2.12); fr.holes.push(pill(THREE.Path, x, 1.1, 1.8)); mesh(new THREE.ExtrudeGeometry(fr, { depth: 0.07, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 5, curveSegments: 40 }), mat("#FFFDF7", 0.4), 0, 0, 0.03, scene); });
  const ink = mat(INK, 0.9), l1 = letters("Thanks for", 0.33, 0.1, ink), l2 = letters("flying with me", 0.33, 0.1, ink); l1.position.set(-4.35, 0.2, 0); l2.position.set(-4.35, -0.38, 0); scene.add(l1, l2);
  const movers = [];
  [["#F2805F", "#FFDCA6"], ["#2F8EDB", "#C5E9FB"], ["#0C1434", "#46508F"]].forEach(([a, b], i) => {
    const x = xs[i], clip = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -(x - 0.83)), new THREE.Plane(new THREE.Vector3(-1, 0, 0), x + 0.83)];
    const sky = mesh(new THREE.PlaneGeometry(1.7, 3), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(170, 300, (g) => { const s = g.createLinearGradient(0, 40, 0, 260); s.addColorStop(0, a); s.addColorStop(1, b); g.fillStyle = s; g.fillRect(0, 0, 170, 300); if (i === 2) for (let k = 0; k < 40; k++) { g.fillStyle = "#fff"; g.globalAlpha = 0.4 + rnd() * 0.6; g.fillRect(rnd() * 170, 40 + rnd() * 150, 1.3, 1.3); } }) }), x, 0, -1.6, scene); sky.receiveShadow = false;
    if (i === 0) { mesh(new THREE.SphereGeometry(0.27, 40, 24), new THREE.MeshBasicMaterial({ color: "#FFF3CF" }), x, -0.28, -1.3, scene).castShadow = false; }
    if (i === 2) { mesh(new THREE.SphereGeometry(0.18, 32, 20), mat("#FFF3D0", 0.9, { emissive: "#FFE9B0", emissiveIntensity: 0.55 }), x + 0.16, 0.42, -1.2, scene); }
    const cm = () => { const m = mat(["#FFE3D3", "#ffffff", "#6C76B5"][i], 1, { clippingPlanes: clip, emissive: ["#F2A184", "#9CC8E8", "#2A3370"][i], emissiveIntensity: 0.35 }); return m; };
    for (const [y, z, s, f] of [[-0.62, -0.95, 0.34, 0], [0.1, -1.15, 0.2, 0.45], [-0.35, -1.05, 0.24, 0.72]]) movers.push({ o: cloud(scene, s, cm()), x, y, z, f, dir: -1 });
    if (i === 1) { const p = plane3d(); p.scale.setScalar(0.2); p.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = clip; } }); scene.add(p); p.rotation.set(0.35, -0.25, 0.12); movers.push({ o: p, x, y: 0.34, z: -0.8, f: 0.3, dir: 1 }); }
  });
  return { w, h, scene, camera, frames: even(T, 15), radius: 26, clip: true, update(t) { const u = t / T; for (const m of movers) { const v = (u + m.f) % 1; m.o.position.set(m.x + m.dir * (v * 2.8 - 1.4), m.y + (m.dir > 0 ? v * 0.25 : 0), m.z); } camera.position.x = Math.sin(u * TAU) * 1.1; camera.position.y = Math.cos(u * TAU) * 0.3; camera.lookAt(0, 0, 0); } };
};
const sign = (name, sub) => () => {
  const w = 420, h = 140, T = 3, scene = new THREE.Scene(), camera = cam(20, w, h, [0, 0, 4.75], [0, 0, 0]); lights(scene, { sun: 2.4, at: [-3, 5, 8], size: 4, hemi: 0.9 }); const g = new THREE.Group(); scene.add(g);
  mesh(rbox(4, 1.18, 0.24, 0.1), mat(YELLOW, 0.4), 0, 0, 0, g); const ink = mat(INK, 0.4), l = letters(name, 0.34, 0.09, ink); l.position.set(-1.72, 0.04, 0.12); g.add(l);
  const s = mesh(new THREE.PlaneGeometry(2.6, 0.36), mat("#fff", 0.5, { transparent: true, map: canvasTex(780, 108, (q) => write(q, sub, 4, 76, 70, "#4A3D0A", 600)) }), -0.42, -0.26, 0.125, g); s.castShadow = false;
  const a = mesh(new THREE.ExtrudeGeometry(new THREE.Shape([[-0.34, -0.07], [0.02, -0.07], [-0.12, -0.21], [-0.02, -0.31], [0.3, 0], [-0.02, 0.31], [-0.12, 0.21], [0.02, 0.07], [-0.34, 0.07]].map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02 }), ink, 1.42, 0, 0.12, g);
  return { w, h, scene, camera, frames: even(T, 12), update(t) { const u = t / T; g.rotation.set(Math.cos(u * TAU) * 0.06, Math.sin(u * TAU) * 0.2, 0); a.position.x = 1.38 + Math.sin(u * TAU * 2) * 0.07; } };
};
S["sign-email"] = sign("Email", "Say hello"); S["sign-linkedin"] = sign("LinkedIn", "Work with me"); S["sign-repos"] = sign("All repos", "See the hangar");

/* ---------- render loop: 2x supersampled, then scaled down ---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
const gl = renderer.getContext(), info = gl.getExtension("WEBGL_debug_renderer_info"); await post("/log", "GPU: " + gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
const env = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
for (const id of params.get("scenes").split(",")) {
  const s = await S[id](); s.scene.environment = env; s.scene.environmentIntensity = 0.38; renderer.localClippingEnabled = !!s.clip; renderer.setPixelRatio(1); renderer.setSize(s.w * 2, s.h * 2, false); renderer.setClearColor(0, 0);
  const frames = PREVIEW ? Array.from({ length: PREVIEW }, (_, i) => s.frames[Math.floor((i * s.frames.length) / PREVIEW)]) : s.frames, c = new OffscreenCanvas(s.w, s.h), g = c.getContext("2d"); g.imageSmoothingQuality = "high";
  for (let i = 0; i < frames.length; i++) {
    s.update(frames[i].t); renderer.render(s.scene, s.camera); g.clearRect(0, 0, s.w, s.h); g.save(); if (s.radius) { g.beginPath(); g.roundRect(0, 0, s.w, s.h, s.radius); g.clip(); } g.drawImage(renderer.domElement, 0, 0, s.w, s.h); g.restore();
    await post(`/frame/${id}/${i}`, await c.convertToBlob({ type: "image/png" }));
  }
  await post(`/scene/${id}`, JSON.stringify(frames.map((f) => Math.round(f.d))));
  s.scene.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => { m?.map?.dispose?.(); m?.dispose?.(); }); });
}
