// The swarm: thin DOM/event shell over Blood WASM insect seating, physics, hit-testing, and GPU packing.
import { createScene } from "./scene.js";
import { alloc, wasm } from "./wasm.js";

const BUG_STRIDE = 16, GPU_STRIDE = 9, NEST_STRIDE = 5;
const rows = [...document.querySelectorAll(".tile")];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

// The shelves are laid out once at full size before they may be skipped, so chapter links land where they should.
let settling = 0, settledWidth = 0;
function settle() {
  if (innerWidth === settledWidth) return;
  settledWidth = innerWidth;
  document.documentElement.classList.remove("settled");
  clearTimeout(settling);
  settling = setTimeout(() => document.documentElement.classList.add("settled"), 400);
}
document.fonts.ready.then(settle);
addEventListener("resize", settle);

const canvas = document.getElementById("swarm");
const hero = canvas.parentElement;
const label = document.getElementById("swarm-label");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const chapterLinks = [...hero.querySelectorAll("a[data-chapter]")];
const chapterIds = new Map(chapterLinks.map((a, i) => [a.dataset.chapter, i]));
let w = 0, h = 0, visible = true, frame = 0, last = 0, start = 0, calm = 0;
const pointer = { x: 0, y: 0, startle: false }, lean = { tx: 0, ty: 0 };

const bugs = rows
  .map((tile) => {
    const svg = tile.querySelector(".specimen"), love = Number(tile.dataset.love);
    const get = (q) => [...svg.querySelectorAll(q)].map((p) => [new Path2D(p.getAttribute("d")), p.getAttribute("class")]);
    return {
      tile, love, name: tile.dataset.name, chapter: tile.dataset.chapter, href: tile.querySelector("a").href,
      hue: getComputedStyle(tile).getPropertyValue("--hue").trim(), art: { wings: get(".wings path"), body: get(":scope > path") },
      tier: love >= 30 ? 0 : love >= 3 ? 1 : 2,
    };
  })
  .sort((a, b) => b.love - a.love);
const drawn = [...bugs].reverse();

// Allocate WASM state buffers once: 16 f64/bug, 5 f64/nest, 12 f64 params, 9 f32/bug GPU instances.
const bugsBuf = alloc(Float64Array, Math.max(1, bugs.length) * BUG_STRIDE);
const nestsBuf = alloc(Float64Array, Math.max(1, chapterLinks.length) * NEST_STRIDE);
const paramsBuf = alloc(Float64Array, 12);
const gpuBuf = alloc(Float32Array, Math.max(1, bugs.length) * GPU_STRIDE);
{
  const bv = bugsBuf.view();
  bugs.forEach((b, i) => {
    const [r, g, bl] = rgb(b.hue);
    bv.set([Math.random(), Math.random(), 0, 0, 0, 0, 1, b.tier, Math.random() * 9, 0, 1, 0, chapterIds.get(b.chapter) ?? 0, r, g, bl], i * BUG_STRIDE);
  });
  paramsBuf.view()[10] = (Math.random() * 0xffffffff) >>> 0 || 1337;
}

function layout() {
  const box = hero.getBoundingClientRect(), nw = box.width, nh = box.height;
  const nv = nestsBuf.view();
  const nests = chapterLinks.map((a, i) => {
    const r = a.querySelector(".nest").getBoundingClientRect();
    const n = { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height, hue: getComputedStyle(document.getElementById(a.dataset.chapter)).getPropertyValue("--hue").trim() };
    nv.set([n.x, n.y, n.w, n.h, i], i * NEST_STRIDE);
    return n;
  });
  wasm.necro_swarm_layout(bugsBuf.ptr, bugs.length * BUG_STRIDE, nestsBuf.ptr, nests.length * NEST_STRIDE, w, h, nw, nh, (Math.random() * 0xffffffff) >>> 0 || 42);
  w = nw; h = nh;
  return nests;
}

let scene = createScene(canvas);
if (!scene) canvas.classList.add("unlit");

const pace = { quality: 1, times: [], before: 0, done: false };
function sizeCanvas() {
  const density = Math.min(devicePixelRatio || 1, 2) * pace.quality;
  canvas.width = Math.round(w * density);
  canvas.height = Math.round(h * density);
}
function keepPace(ms) {
  if (pace.done || pace.times.push(ms) < 90) return;
  const typical = pace.times.sort((a, b) => a - b)[45];
  pace.times = [];
  if (pace.before && typical > pace.before * 0.88) { pace.quality /= 0.7; pace.done = true; sizeCanvas(); return; }
  if (typical < 9.5 || pace.quality < 0.5) { pace.done = true; return; }
  pace.before = typical;
  pace.quality *= 0.7;
  sizeCanvas();
}

function stepAndDraw(t, dt, isStill) {
  const pv = paramsBuf.view();
  pv[0] = t; pv[1] = dt; pv[2] = calm; pv[3] = pointer.startle ? 1 : 0;
  pv[4] = pointer.x; pv[5] = pointer.y; pv[6] = lean.tx; pv[7] = lean.ty; pv[11] = isStill ? 1 : 0;
  pointer.startle = false;
  wasm.necro_swarm_step(bugsBuf.ptr, bugs.length * BUG_STRIDE, paramsBuf.ptr, 12, gpuBuf.ptr, bugs.length * GPU_STRIDE);
  const outP = paramsBuf.view();
  scene.draw(isStill ? 40 : t / 1000, outP[8], outP[9], gpuBuf.view().subarray(0, bugs.length * GPU_STRIDE));
}

function tick(t) {
  frame = 0;
  if (!visible || !scene) return;
  const ms = last ? t - last : 0, dt = Math.min(3, ms / 16.7);
  last = t;
  start ||= t;
  calm = Math.min(1, Math.max(0, (t - start - 900) / 2200));
  stepAndDraw(t, dt, false);
  if (calm === 1 && ms) keepPace(ms);
  wake();
}
const wake = () => { if (!frame && visible && scene && !still.matches) frame = requestAnimationFrame(tick); };

function refresh() {
  const nests = layout();
  if (!scene) return;
  sizeCanvas();
  scene.paint(w, h, nests, drawn, Math.min(devicePixelRatio || 1, 2));
  last = 0;
  stepAndDraw(performance.now(), 0, still.matches);
  wake();
}

let shown = -1;
const nearest = (e) => {
  const box = hero.getBoundingClientRect();
  pointer.x = e.clientX - box.left;
  pointer.y = e.clientY - box.top;
  return wasm.necro_swarm_pick(bugsBuf.ptr, bugs.length * BUG_STRIDE, pointer.x, pointer.y);
};
const aimed = (e) => (e.target === canvas || (e.pointerType !== "touch" && e.target.closest(".nest, a[data-chapter]")) ? nearest(e) : -1);
if (scene) {
  hero.addEventListener("pointermove", (e) => {
    lean.tx = (e.clientX / innerWidth - 0.5) * -26;
    lean.ty = (e.clientY / innerHeight - 0.5) * -12;
    const idx = aimed(e);
    canvas.style.cursor = idx >= 0 ? "pointer" : "";
    label.hidden = idx < 0;
    if (idx < 0) { shown = -1; return; }
    const b = bugs[idx];
    if (idx !== shown) {
      shown = idx;
      label.textContent = b.name + (b.love ? `, ${b.love} ${b.love === 1 ? "star" : "stars"}` : "");
      label.className = "swarm-label " + b.chapter;
      const picture = b.tile.querySelector(".picture").cloneNode(true);
      const img = picture.querySelector("img");
      if (picture.matches(".cover:not(.in)")) img.remove(); else img.removeAttribute("loading");
      label.append(picture);
    }
    const bv = bugsBuf.view(), bx = bv[idx * BUG_STRIDE], by = bv[idx * BUG_STRIDE + 1];
    const x = Math.max(8, Math.min(hero.clientWidth - label.offsetWidth - 8, bx + 14));
    const y = Math.max(8, Math.min(hero.clientHeight - label.offsetHeight - 8, by - label.offsetHeight - 14));
    label.style.transform = `translate(${x}px, ${y}px)`;
  });
  hero.addEventListener("pointerleave", () => { label.hidden = true; });
  hero.addEventListener("click", (e) => {
    const idx = e.detail && !e.ctrlKey && !e.metaKey && !e.shiftKey ? aimed(e) : -1;
    if (idx >= 0) { e.preventDefault(); location.href = bugs[idx].href; return; }
    if (e.target !== canvas) return;
    nearest(e);
    pointer.startle = true;
    wake();
  });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); scene = null; });
  canvas.addEventListener("webglcontextrestored", () => { scene = createScene(canvas); refresh(); });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; last = 0; wake(); }).observe(canvas);
  new ResizeObserver(refresh).observe(hero);
  still.addEventListener("change", refresh);
  document.fonts.ready.then(refresh);
}
