// Draws the hero on the GPU: a blood moon, spires in moving fog, a cathedral with six lit windows,
// embers, and the swarm. Geometry, cloud noise, and per-frame swarm physics run in Blood WASM.
import { alloc, wasm } from "./wasm.js";

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const seeded = (n) => () => ((n = (n * 1664525 + 1013904223) % 4294967296) / 4294967296);
const lancetOut = alloc(Float64Array, 3);

/** How far each side of a pointed window is from its middle, `y` pixels below the tip (computed in Blood WASM). */
export function lancet(w, h) {
  wasm.necro_lancet_params(w, h, lancetOut.ptr, 3);
  const rise = lancetOut.view()[0];
  return { rise, half: (y) => wasm.necro_lancet_half(w, h, y) };
}

function lancetPath(x, y, w, h, grow = 0) {
  const { rise, half } = lancet(w, h), p = new Path2D(), mid = x + w / 2, steps = 40;
  const k = (w / 2 + grow) / (w / 2), top = (rise + grow * 1.6) / rise;
  p.moveTo(mid - w / 2 - grow, y + h + grow);
  for (let i = steps; i >= 0; i--) { const d = (rise * i) / steps; p.lineTo(mid - half(d) * k, y + rise - (rise - d) * top); }
  for (let i = 0; i <= steps; i++) { const d = (rise * i) / steps; p.lineTo(mid + half(d) * k, y + rise - (rise - d) * top); }
  p.lineTo(mid + w / 2 + grow, y + h + grow);
  p.closePath();
  return p;
}

const sheet = (w, h, scale) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const c = canvas.getContext("2d");
  c.scale(canvas.width / w, canvas.height / h);
  return [canvas, c];
};

function spire(c, x, base, half, tall, roof) {
  c.fillRect(x - half, base - tall, half * 2, tall + 400);
  c.beginPath();
  c.moveTo(x - half - 2, base - tall);
  c.quadraticCurveTo(x - half * 0.35, base - tall - roof * 0.35, x, base - tall - roof);
  c.quadraticCurveTo(x + half * 0.35, base - tall - roof * 0.35, x + half + 2, base - tall);
  c.fill();
  // Crockets up the roof, then a cross
  for (let i = 1; i < 6; i++) {
    const t = i / 6, r = half * (1 - t) ** 1.7 + 0.6, y = base - tall - roof * t;
    c.fillRect(x - r - 1.6, y, 1.6, 2.4);
    c.fillRect(x + r, y, 1.6, 2.4);
  }
  const s = Math.max(5, roof * 0.13), y = base - tall - roof;
  c.fillRect(x - 0.7, y - s, 1.4, s + 3);
  c.fillRect(x - s * 0.32, y - s * 0.72, s * 0.64, 1.4);
}

function paintSkyline(w, h, eaves, scale, seed, ink, step, reach, lamp) {
  const [canvas, c] = sheet(w, h, scale), random = seeded(seed);
  for (let x = -20; x < w + 40; x += step * (0.45 + random() * 0.8)) {
    const half = 7 + random() * 15, tall = random() * eaves * 0.32 * reach, roof = half * (2.6 + random() * 2.8) * (reach + 0.3);
    const g = c.createLinearGradient(0, eaves - tall - roof, 0, eaves + 20);
    g.addColorStop(0, ink[0]);
    g.addColorStop(1, ink[1]);
    c.fillStyle = g;
    spire(c, x, eaves + 16, half, tall, roof);
    // Pinnacles at the shoulders of the wider towers
    if (half > 14) for (const s of [-1, 1]) spire(c, x + s * half, eaves + 16, 2.2, tall + 4, 16);
    if (random() < 0.5 && tall > 14) {
      c.save();
      c.shadowColor = lamp;
      c.shadowBlur = 10 * scale;
      c.fillStyle = lamp;
      c.fill(lancetPath(x - 1.8, eaves + 22 - tall, 3.6, 9));
      c.restore();
    }
  }
  return canvas;
}

function paintWall(w, h, eaves, nests, scale) {
  const [canvas, c] = sheet(w, h, scale), random = seeded(77);
  const g = c.createLinearGradient(0, eaves, 0, h);
  g.addColorStop(0, "#17101a");
  g.addColorStop(0.25, "#100b13");
  g.addColorStop(1, "#0b080d");
  c.fillStyle = g;
  c.fillRect(0, eaves - 10, w, h);
  // Courses of stone
  for (let y = eaves - 10, row = 0; y < h; y += 17, row++) {
    for (let x = row % 2 ? -26 : 0; x < w; ) {
      const bw = 38 + random() * 30, tone = random();
      c.fillStyle = tone > 0.5 ? `rgb(255 214 200 / ${(tone - 0.5) * 0.045})` : `rgb(0 0 0 / ${(0.5 - tone) * 0.5})`;
      c.fillRect(x + 0.5, y + 0.5, bw - 1, 16);
      c.fillStyle = "rgb(255 190 180 / 0.028)";
      c.fillRect(x + 0.5, y + 0.5, bw - 1, 1);
      x += bw;
    }
  }
  // Parapet
  c.fillStyle = "#17101a";
  for (let x = 4; x < w; x += 18) c.fillRect(x, eaves - 19, 10, 10);
  c.fillStyle = "#4a2a33";
  c.fillRect(0, eaves - 10, w, 1);
  for (let x = 4; x < w; x += 18) c.fillRect(x, eaves - 19, 10, 1);

  // Buttresses between the windows
  const top = nests.filter((n) => Math.abs(n.y - eaves) < 2);
  const gap = top.length > 1 ? top[1].x - top[0].x - top[0].w : 20;
  for (let i = 0; i <= top.length; i++) {
    const x = i < top.length ? top[i].x - gap / 2 : top[i - 1].x + top[i - 1].w + gap / 2, r = Math.min(9, gap * 0.42);
    const side = c.createLinearGradient(x - r, 0, x + r, 0);
    side.addColorStop(0, "#0a070b");
    side.addColorStop(0.55, "#1d141f");
    side.addColorStop(0.86, "#3a2029");
    side.addColorStop(1, "#120b10");
    c.fillStyle = side;
    spire(c, x, eaves, r, 30, 58);
    c.fillRect(x - r, eaves - 30, r * 2, h);
    for (let y = eaves + 60; y < h; y += 150) { c.fillStyle = "#00000066"; c.fillRect(x - r, y, r * 2, 3); c.fillStyle = "#5a353f55"; c.fillRect(x - r, y + 3, r * 2, 1); }
  }

  // Carved surrounds: nested mouldings, lit from the moon's side
  for (const n of nests) {
    for (const [grow, dark, light] of [[9, "#0a070b", "#3b2530"], [6.5, "#251720", "#6b4450"], [3.5, "#0c080d", "#472d38"]]) {
      const lit = c.createLinearGradient(n.x - grow, n.y, n.x + n.w + grow, n.y + n.h * 0.5);
      lit.addColorStop(0, dark);
      lit.addColorStop(1, light);
      c.fillStyle = lit;
      c.fill(lancetPath(n.x, n.y, n.w, n.h, grow));
    }
    const sill = c.createLinearGradient(0, n.y + n.h, 0, n.y + n.h + 9);
    sill.addColorStop(0, "#7a4f58");
    sill.addColorStop(0.2, "#38232c");
    sill.addColorStop(1, "#0c080d");
    c.fillStyle = sill;
    c.fillRect(n.x - 9, n.y + n.h, n.w + 18, 9);
  }
  return canvas;
}

function paintGlass(w, h, nests, scale) {
  const [canvas, c] = sheet(w, h, scale), random = seeded(5150);
  for (const n of nests) {
    const hue = rgb(n.hue), shape = lancetPath(n.x, n.y, n.w, n.h), { rise } = lancet(n.w, n.h), mid = n.x + n.w / 2;
    c.save();
    c.clip(shape);
    c.fillStyle = "#050305";
    c.fillRect(n.x, n.y, n.w, n.h);
    // Diamond quarries, each its own piece of glass
    const qw = n.w > 120 ? n.w / 12 : n.w / 9, qh = qw * 1.55;
    for (let j = -1; j * qh * 0.5 < n.h + qh; j++) for (let i = -1; i <= n.w / qw + 1; i++) {
      const x = n.x + (i + (j & 1 ? 0.5 : 0)) * qw, y = n.y + n.h - j * qh * 0.5;
      const near = Math.max(0, 1 - Math.hypot((x - mid) / n.w, (y - n.y - n.h * 0.6) / n.h) * 1.5);
      const lit = 0.1 + near * 0.24 + random() * 0.09, odd = random();
      const tint = odd > 0.95 ? [255, 196, 107] : odd < 0.05 ? [244, 228, 207] : hue;
      c.fillStyle = `rgb(${tint.map((q) => Math.round(q * lit * (odd > 0.95 || odd < 0.05 ? 0.75 : 1)))})`;
      c.beginPath();
      c.moveTo(x, y - qh / 2 + 0.7);
      c.lineTo(x + qw / 2 - 0.6, y);
      c.lineTo(x, y + qh / 2 - 0.7);
      c.lineTo(x - qw / 2 + 0.6, y);
      c.fill();
    }
    // Stone tracery: three lights under a rose
    if (n.w > 60) {
      const bar = Math.max(2, n.w * 0.022), sub = n.w / 3, spring = n.y + rise * 0.98, r = n.w * 0.2, ry = n.y + rise * 0.6;
      c.strokeStyle = "#0b070b";
      c.lineWidth = bar;
      for (const m of [1, 2]) { c.beginPath(); c.moveTo(n.x + sub * m, n.y + n.h); c.lineTo(n.x + sub * m, spring); c.stroke(); }
      for (let m = 0; m < 3; m++) {
        const a = n.x + sub * m, b = a + sub, p = spring - sub * 0.72;
        c.beginPath();
        c.moveTo(a, spring);
        c.quadraticCurveTo(a, spring - sub * 0.45, (a + b) / 2, p);
        c.quadraticCurveTo(b, spring - sub * 0.45, b, spring);
        c.stroke();
      }
      const rose = c.createRadialGradient(mid, ry, 0, mid, ry, r);
      rose.addColorStop(0, `rgb(${hue.map((q) => Math.round(q * 0.95))})`);
      rose.addColorStop(1, `rgb(${hue.map((q) => Math.round(q * 0.3))})`);
      c.fillStyle = rose;
      c.beginPath(); c.arc(mid, ry, r, 0, 7); c.fill(); c.stroke();
      c.lineWidth = bar * 0.7;
      for (let k = 0; k < 6; k++) {
        const t = (k * Math.PI) / 3 + Math.PI / 6;
        c.beginPath(); c.arc(mid + Math.cos(t) * r * 0.58, ry + Math.sin(t) * r * 0.58, r * 0.31, 0, 7); c.stroke();
      }
      c.fillStyle = "#ffc46b";
      c.beginPath(); c.arc(mid, ry, r * 0.2, 0, 7); c.fill(); c.stroke();
    }
    c.restore();
    c.strokeStyle = "#050305";
    c.lineWidth = 2.5;
    c.stroke(shape);
  }
  return canvas;
}

/** Every insect in two cells, body and wings, one texel per drawn pixel. */
function paintAtlas(bugs, columns) {
  const canvas = document.createElement("canvas");
  canvas.width = columns * 64;
  canvas.height = Math.max(1, Math.ceil(bugs.length / columns)) * 20;
  const c = canvas.getContext("2d");
  bugs.forEach((b, i) => {
    const x = (i % columns) * 64, y = Math.floor(i / columns) * 20;
    for (const [dx, layer] of [[0, b.art.body], [32, b.art.wings]]) {
      c.setTransform(1, 0, 0, 1, x + dx, y);
      for (const [path, kind] of layer) { c.fillStyle = kind === "b" ? b.hue : kind === "c" ? "#ffc46b" : "#f4e4cf"; c.fill(path); }
    }
  });
  return canvas;
}

function cloudPixels(n) {
  const buf = alloc(Uint8Array, n * n);
  wasm.necro_cloud_pixels(n, buf.ptr, buf.n);
  const pixels = buf.view().slice();
  buf.free();
  return pixels;
}

const FULL = `#version 300 es
uniform float flip; out vec2 uv;
void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0; uv = vec2(p.x, flip > 0.0 ? 1.0 - p.y : p.y); gl_Position = vec4(p * 2.0 - 1.0, 0, 1); }`;

// Sky and moon. Costly, so it is baked once.
const SKY = `#version 300 es
precision highp float;
uniform vec2 size; uniform float eaves; uniform vec3 moon; in vec2 uv; out vec4 o;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 7; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return s; }
float crater(vec2 p, vec2 at, float r) { // Shaded as a bowl: dark on the lit side, bright on the far wall
  vec2 q = (p - at) / r; float d = length(q) + (n(p * 26.0) - 0.5) * 0.16, side = dot(q, vec2(0.67, 0.74));
  return side * smoothstep(1.0, 0.75, d) * smoothstep(0.1, 0.8, d) * 0.62 - side * smoothstep(1.35, 1.0, d) * smoothstep(0.9, 1.05, d) * 0.3 - smoothstep(0.9, 0.3, d) * 0.12;
}
void main() {
  vec2 p = uv * size, q = (p - moon.xy) / moon.z;
  float d = length(q), y = clamp(p.y / (eaves + 40.0), 0.0, 1.0);
  vec3 c = mix(vec3(0.016, 0.012, 0.03), vec3(0.27, 0.045, 0.07), pow(y, 2.4));
  float cloud = fbm(vec2(p.x / 330.0, p.y / 105.0) + fbm(p / 210.0) * 1.6);
  c += vec3(0.16, 0.028, 0.045) * smoothstep(0.42, 0.85, cloud) * (0.25 + y);
  c += vec3(0.62, 0.085, 0.075) * exp(-max(d - 1.0, 0.0) * 2.1) * (0.5 + 0.5 * cloud);
  c += vec3(0.9, 0.24, 0.14) * exp(-max(d - 1.0, 0.0) * 13.0) * 0.55;
  vec2 g = floor(p / 5.0); float s = h(g + 7.0);
  c += vec3(1.0, 0.82, 0.72) * step(0.9965, s) * smoothstep(1.6, 0.3, length(fract(p / 5.0) * 5.0 - 2.5)) * (1.0 - y) * h(g) * smoothstep(1.1, 2.2, d);
  if (d < 1.02) {
    float z = sqrt(max(0.0, 1.0 - d * d));
    vec2 m = q / (0.55 + 0.45 * z) + 3.1;
    float land = fbm(m * 1.35), fine = fbm(m * 7.0);
    vec2 e = vec2(0.012, 0);
    vec2 slope = vec2(fbm((m + e.xy) * 5.0) - fbm((m - e.xy) * 5.0), fbm((m + e.yx) * 5.0) - fbm((m - e.yx) * 5.0)) * 5.0;
    float pits = crater(q, vec2(-0.38, -0.3), 0.15) + crater(q, vec2(0.34, 0.22), 0.2) + crater(q, vec2(0.02, -0.62), 0.09) + crater(q, vec2(-0.2, 0.47), 0.12) + crater(q, vec2(0.6, -0.2), 0.08) + crater(q, vec2(-0.66, 0.12), 0.07) + crater(q, vec2(0.12, 0.02), 0.06);
    vec3 normal = normalize(vec3(q - slope * 0.42, z + 0.12));
    float light = clamp(dot(normal, normalize(vec3(-0.5, -0.55, 0.75))), 0.0, 1.0);
    float sea = smoothstep(0.4, 0.62, land);
    vec3 rock = mix(vec3(1.0, 0.47, 0.31), vec3(0.62, 0.105, 0.1), sea) * (0.72 + fine * 0.55) * (1.0 + pits * 0.75);
    vec3 disc = rock * (0.16 + 1.02 * pow(light, 0.85)) + vec3(0.6, 0.12, 0.08) * pow(1.0 - z, 3.0) * 0.55;
    c = mix(c, disc, smoothstep(1.0 + 0.7 / moon.z, 1.0 - 0.7 / moon.z, d));
  }
  o = vec4(c + (h(gl_FragCoord.xy) - 0.5) / 160.0, 1);
}`;

// One frame: the painted layers with fog between them and light behind the glass.
const COMPOSE = `#version 300 es
precision highp float;
uniform sampler2D sky, far, near, wall, glass, cloud;
uniform vec2 size, lean; uniform float eaves, time; uniform vec3 moon; in vec2 uv; out vec4 o;
void over(inout vec3 c, vec4 a) { c = a.rgb + c * (1.0 - a.a); }
void main() {
  vec2 p = uv * size;
  vec3 c = texture(sky, uv - lean * 0.25 / size).rgb;
  float slow = texture(cloud, p / vec2(1500, 560) + vec2(time * 0.0045, 0)).r;
  float quick = texture(cloud, p / vec2(760, 330) + vec2(-time * 0.008, time * 0.0016)).r;
  if (p.y < eaves + 4.0) {
    float moonlit = exp(-max(distance(p, moon.xy) / moon.z - 0.9, 0.0) * 1.15);
    float mist = smoothstep(0.34, 0.72, slow * 0.55 + quick * 0.5) * smoothstep(eaves * 0.25, eaves, p.y);
    vec3 fog = mix(vec3(0.17, 0.035, 0.06), vec3(0.72, 0.2, 0.15), moonlit);
    c = mix(c, fog, smoothstep(0.42, 0.8, slow) * 0.2 * moonlit);
    over(c, texture(far, uv - lean * 0.6 / size));
    c = mix(c, fog, mist * 0.62);
    over(c, texture(near, uv - lean / size));
    c = mix(c, fog * 0.62, mist * 0.42 * smoothstep(eaves - 110.0, eaves, p.y));
  }
  over(c, texture(wall, uv));
  float sway = texture(cloud, vec2(p.x / size.x * 0.9 + time * 0.012, time * 0.03)).r;
  float candle = 0.7 + sway * 0.75;
  vec4 g = texture(glass, uv);
  c = mix(c, g.rgb / max(g.a, 0.001) * candle * (0.82 + 0.5 * quick), g.a);
  vec3 bloom = textureLod(glass, uv, 4.0).rgb + textureLod(glass, uv, 5.2).rgb + textureLod(glass, uv, 6.4).rgb;
  c += bloom * 0.2 * candle;
  vec2 v = uv - 0.5;
  c *= 1.0 - dot(v, v) * 0.42;
  o = vec4(c + (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) - 0.5) / 255.0, 1);
}`;

const BUG = `#version 300 es
layout(location = 0) in vec4 place; layout(location = 1) in vec2 look;
uniform vec2 size; uniform float columns; out vec2 cell; flat out vec2 origin;
void main() {
  int v = gl_VertexID % 6, wings = gl_VertexID / 6;
  vec2 k = vec2(v == 1 || v == 2 || v == 4, v == 2 || v == 4 || v == 5);
  cell = k * vec2(32, 20);
  origin = vec2(mod(look.y, columns) * 64.0 + float(wings) * 32.0, floor(look.y / columns) * 20.0);
  vec2 q = cell - vec2(16.5, 10);
  if (wings == 1) q.x *= look.x;
  float s = sin(place.w), c = cos(place.w);
  vec2 p = place.xy + mat2(c, s, -s, c) * q * place.z;
  gl_Position = vec4(p.x / size.x * 2.0 - 1.0, 1.0 - p.y / size.y * 2.0, 0, 1);
}`;
const BUG_INK = `#version 300 es
precision highp float; uniform sampler2D atlas; in vec2 cell; flat in vec2 origin; out vec4 o;
void main() { o = texelFetch(atlas, ivec2(origin + clamp(floor(cell), vec2(0), vec2(31, 19))), 0); if (o.a < 0.01) discard; }`;

// Soft round light: the glow and shadow around an insect, and the embers.
const GLOW = `#version 300 es
layout(location = 0) in vec4 place; layout(location = 1) in vec2 look; layout(location = 2) in vec3 hue;
uniform vec2 size; out vec2 q; flat out vec4 ink;
void main() {
  q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  vec2 p = place.xy + q * vec2(19, 14) * place.z;
  float love = place.z > 1.5 ? 0.4 : 0.12;
  ink = vec4(hue * love, 0.7);
  gl_Position = vec4(p.x / size.x * 2.0 - 1.0, 1.0 - p.y / size.y * 2.0, 0, 1);
}`;
const EMBER = `#version 300 es
uniform vec2 size; uniform float time; out vec2 q; flat out vec4 ink;
float r(float n) { return fract(sin(n * 91.37) * 4758.54); }
void main() {
  q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  float i = float(gl_InstanceID), t = time * (0.018 + r(i) * 0.034) + r(i + 9.0), life = fract(t), id = i + floor(t) * 31.0;
  vec2 at = vec2(r(id + 3.0) * size.x + sin(time * 0.7 + i) * 18.0 + sin(time * 0.23 + i * 2.0) * 34.0, size.y * (1.05 - life * 1.15));
  float hot = 0.55 + 0.45 * sin(time * (3.0 + r(i + 5.0) * 6.0) + i);
  float fade = smoothstep(0.0, 0.08, life) * smoothstep(1.0, 0.6, life), big = 1.0 + r(i + 1.0) * r(i + 1.0) * 2.2;
  ink = vec4(mix(vec3(0.9, 0.2, 0.08), vec3(1.0, 0.66, 0.3), hot) * fade * (0.4 + hot * 0.6), 0.0);
  vec2 p = at + q * big * 5.0;
  gl_Position = vec4(p.x / size.x * 2.0 - 1.0, 1.0 - p.y / size.y * 2.0, 0, 1);
}`;
const SOFT = `#version 300 es
precision highp float; uniform float core; in vec2 q; flat in vec4 ink; out vec4 o;
void main() { float d = 1.0 - min(1.0, length(q)), f = d * d; o = vec4(ink.rgb * (f + core * smoothstep(0.76, 0.86, d) * 2.0), ink.a * f); }`;

const EMBERS = 90, COLUMNS = 32, STRIDE = 9;

/** Returns null when the browser has no WebGL 2. */
export function createScene(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const program = (vertex, fragment) => {
    const p = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const s = gl.createShader(kind);
      gl.shaderSource(s, text);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "shader failed");
    const at = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(p, i); at[name] = gl.getUniformLocation(p, name); }
    return { p, at };
  };
  const sky = program(FULL, SKY), compose = program(FULL, COMPOSE), bug = program(BUG, BUG_INK), glow = program(GLOW, SOFT), ember = program(EMBER, SOFT);
  const names = ["sky", "far", "near", "wall", "glass", "cloud", "atlas"], textures = Object.fromEntries(names.map((n) => [n, gl.createTexture()]));
  const bind = (name, unit = names.indexOf(name)) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, textures[name]); };
  const sampling = (min, mag, wrap) => {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  };
  const upload = (name, source) => {
    bind(name);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (name === "glass") gl.generateMipmap(gl.TEXTURE_2D);
    if (name === "atlas") sampling(gl.NEAREST, gl.NEAREST, gl.CLAMP_TO_EDGE);
    else sampling(name === "glass" ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
  };
  bind("cloud");
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, cloudPixels(256));
  gl.generateMipmap(gl.TEXTURE_2D);
  sampling(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT);

  const empty = gl.createVertexArray(), swarm = gl.createVertexArray(), buffer = gl.createBuffer(), target = gl.createFramebuffer();
  gl.bindVertexArray(swarm);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  [[4, 0], [2, 4], [3, 6]].forEach(([n, at], i) => {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, at * 4);
    gl.vertexAttribDivisor(i, 1);
  });
  gl.disable(gl.DITHER);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  let w = 1, h = 1, eaves = 0, moon = [0, 0, 1], bugCount = 0;
  const limit = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE));

  return {
    /** Paints everything that stands still. `bugs` are drawn in the order given. */
    paint(width, height, nests, bugs, density) {
      w = width; h = height; bugCount = bugs.length;
      eaves = Math.min(...nests.map((n) => n.y));
      const narrow = w < 660, scale = Math.min(density, limit / Math.max(w, h));
      moon = narrow ? [w * 0.84, w * 0.17, w * 0.27] : [w * 0.8, Math.max(h * 0.27, 150), Math.min(w * 0.3, h * 0.27)];
      upload("far", paintSkyline(w, h, eaves, scale / 1.5, 1928, ["#3a0f1b", "#4d1620"], narrow ? 34 : 50, 0.66, "#ff9a4d"));
      upload("near", paintSkyline(w, h, eaves, scale, 404, ["#12070d", "#1d0a12"], narrow ? 46 : 74, 0.42, "#ffb35c"));
      upload("wall", paintWall(w, h, eaves, nests, scale));
      upload("glass", paintGlass(w, h, nests, scale));
      upload("atlas", paintAtlas(bugs, COLUMNS));
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, bugCount * STRIDE * 4, gl.DYNAMIC_DRAW);

      const sw = Math.round(w * scale), sh = Math.round(h * scale);
      bind("sky");
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      sampling(gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textures.sky, 0);
      gl.viewport(0, 0, sw, sh);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(empty);
      gl.useProgram(sky.p);
      gl.uniform1f(sky.at.flip, 0);
      gl.uniform2f(sky.at.size, w, h);
      gl.uniform1f(sky.at.eaves, eaves);
      gl.uniform3fv(sky.at.moon, moon);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    draw(seconds, leanX, leanY, instances) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      gl.bindVertexArray(empty);
      gl.useProgram(compose.p);
      for (const n of names.slice(0, 6)) { bind(n); gl.uniform1i(compose.at[n], names.indexOf(n)); }
      gl.uniform1f(compose.at.flip, 1);
      gl.uniform2f(compose.at.size, w, h);
      gl.uniform2f(compose.at.lean, leanX, leanY);
      gl.uniform1f(compose.at.eaves, eaves);
      gl.uniform1f(compose.at.time, seconds);
      gl.uniform3fv(compose.at.moon, moon);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND);
      gl.useProgram(ember.p);
      gl.uniform2f(ember.at.size, w, h);
      gl.uniform1f(ember.at.time, seconds);
      gl.uniform1f(ember.at.core, 1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w < 660 ? EMBERS / 2 : EMBERS);

      gl.bindVertexArray(swarm);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, instances);
      gl.useProgram(glow.p);
      gl.uniform2f(glow.at.size, w, h);
      gl.uniform1f(glow.at.core, 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bugCount);
      gl.useProgram(bug.p);
      bind("atlas");
      gl.uniform1i(bug.at.atlas, names.indexOf("atlas"));
      gl.uniform2f(bug.at.size, w, h);
      gl.uniform1f(bug.at.columns, COLUMNS);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 12, bugCount);
    },
  };
}
