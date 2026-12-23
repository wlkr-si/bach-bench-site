export type GlassShape = { width: number; height: number; x?: number; y?: number; paths: readonly string[]; flat?: string }
export type GlassSun = readonly [x: number, y: number]
export type GlassPlace = { width: number; height: number; scale: number; left: number; top: number; fade?: readonly [left: number, bottom: number, right: number, top: number] }
export type GlassLight = NonNullable<Awaited<ReturnType<typeof createLight>>>

type Point = [number, number]
type Cubic = [Point, Point, Point, Point]
type Node = { p: Point; n: Point; deep: number }
type Target = { texture: WebGLTexture; frame: WebGLFramebuffer; width: number; height: number }
type Value = number | boolean | readonly number[] | Target | WebGLTexture
type Program = { id: WebGLProgram; set: Map<string, (value: Value) => void> }
type Space = "srgb" | "display-p3"

export const cut = {
  half: 12.75,
  bevel: 15.5,
  depth: 1,
  back: 0.5,
  round: 0.5,
  gap: 11,
  ior: 1.52,
  spread: 0.25,
  split: 0.12,
  disc: 0.012,
  blur: 0.09,
  rim: 1,
  day: { glow: 0.25, pure: 0.75, stain: [0.013, 0.0046, 0.0036], burn: 0.2, sun: 0.92, gain: 1.05, shade: 0.5 },
  night: { glow: 0.22, pure: 0.85, stain: [0.002, 0.001, 0.0005], tint: [0.42, 0.47, 0.56] },
}

const passes = {
  exact: { mesh: 0, rows: 24, low: 0.04, turns: 3, stride: 12, shade: 20, bands: 9, hops: 4, steps: 14 },
  still: { mesh: 1, rows: 9, low: 0.1, turns: 3, stride: 7, shade: 8, bands: 8, hops: 3, steps: 8 },
  quick: { mesh: 1, rows: 8, low: 0.12, turns: 2, stride: 6, shade: 8, bands: 8, hops: 3, steps: 8 },
}
const colours = [14, 8]
const golden = 0.618034
const plastic = [0.7548776662466927, 0.5698402909980532]
let pace = 0

const FULL = "#version 300 es\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }"
const HEAD = "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n"
const GLASS = HEAD + `
uniform sampler2D H, W; uniform vec2 R; uniform vec3 L; uniform float gap, bevel, depth, ior, back; uniform int hops, steps;
struct Cut { vec3 n; vec2 g; float h, d; };
Cut cut(vec2 p) {
  vec4 f = textureLod(H, p / R, 0.); float e = clamp(f.z / bevel, .3 / bevel, 1.), k = 1. - e, r = sqrt(1. - k * k);
  vec2 g = f.xy * depth * k / r; return Cut(normalize(vec3(-g, 1.)), g, f.z > 0. ? bevel * depth * r : 0., f.z);
}
float inside(vec3 x, vec3 d, out float slope) {
  Cut c = cut(x.xy); if (c.d <= 0.) { slope = 0.; return -bevel; } float top = c.h - x.z, low = x.z + back * c.h, run = dot(c.g, d.xy);
  slope = top < low ? run - d.z : back * run + d.z; return min(top, low);
}
int through(inout vec3 x, inout vec3 d, float i, inout float left) {
  for (int hop = 0; hop < hops; hop++) {
    float far = (d.z < 0. ? x.z + (back + .02) * bevel * depth : bevel * depth * 1.02 - x.z) / max(abs(d.z), .2), a = 0., b = far, s, f = 1.; bool hit = false;
    for (int k = 1; k <= steps; k++) { b = far * float(k) / float(steps); f = inside(x + d * b, d, s); if (f < 0.) { hit = true; break; } a = b; }
    if (!hit) return -1;
    float t = b;
    for (int k = 0; k < 6; k++) { float m = t - f / s; t = s != 0. && m > a && m < b ? m : .5 * (a + b); f = inside(x + d * t, d, s); if (f < 0.) b = t; else a = t; if (abs(f) < .002) break; }
    x += d * t; Cut c = cut(x.xy); vec3 n = x.z > c.h * (1. - back) * .5 ? c.n : normalize(vec3(-c.g * back, -1.)), o = refract(d, -n, i);
    if (dot(o, o) > .1) { float f0 = pow((i - 1.) / (i + 1.), 2.); left *= 1. - f0 - (1. - f0) * pow(1. - max(dot(o, n), 0.), 5.); d = o; return hop; }
    d = reflect(d, -n); x -= n * .05;
  }
  return -1;
}
float ground() { return gap + back * bevel * depth; }
`

const EDGE_V = HEAD + `
layout(location = 0) in vec4 ends; layout(location = 1) in vec4 sides; uniform vec2 R; uniform float reach;
flat out vec4 e, n;
void main() {
  float s = float(gl_VertexID & 1), t = float(gl_VertexID >> 1) * 2. - 1.; e = ends; n = sides;
  vec2 p = ends.xy == ends.zw ? ends.xy + vec2(s * 2. - 1., t) * reach : mix(ends.xy, ends.zw, s) + mix(sides.xy, sides.zw, s) * t * reach;
  gl_Position = vec4(p / R * 2. - 1., 0., 1.);
}`
const EDGE_F = HEAD + `
uniform float reach; uniform bool other; uniform sampler2D A; flat in vec4 e, n; out vec4 c;
void main() {
  vec2 p = gl_FragCoord.xy, b = e.zw - e.xy; float w = dot(b, b); bool point = w == 0.; float t = point ? 0. : clamp(dot(p - e.xy, b) / w, 0., 1.);
  vec2 v = p - mix(e.xy, e.zw, t), m = normalize(mix(n.xy, n.zw, t)); float l = length(v); if (l >= reach) discard;
  float s = dot(v, m) < 0. ? -1. : 1.; c = vec4(point && l > 0. ? v / l * s : m, l * s, 1.); gl_FragDepth = l / reach;
  if (other && dot(c.xy, texelFetch(A, ivec2(p), 0).xy) > .5) discard;
}`
const JOIN = HEAD + `
uniform sampler2D A, B; uniform float reach, soft; out vec4 c;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); c = texelFetch(A, p, 0); vec4 b = texelFetch(B, p, 0); if (c.w == 0.) discard;
  if (b.w > 0. && c.z > 0.) { float h = max(soft - abs(c.z - b.z), 0.) / soft; c = vec4(mix(c.xy, b.xy, h * .5), c.z - h * h * soft * .25, 1.); }
  gl_FragDepth = .5 - .5 * c.z / reach;
}`

const BEAM_V = GLASS + `
layout(location = 0) in vec4 ends; layout(location = 1) in vec4 sides; layout(location = 2) in vec2 deep; uniform float rows, slip, phase, spread, weight, low; uniform int bands;
out vec2 from; out float hop; flat out vec3 tint;
void main() {
  float band = float(gl_InstanceID % bands), s = float(gl_VertexID & 1) + fract(slip * 7.31 + band * .7548777) - .5, v = clamp((float(gl_VertexID >> 1) - fract(slip + band * .618034)) / rows, 0., 1.), t = mix(deep.x, deep.y, s);
  float rest = max(t - bevel, 0.), split = rest > 0. ? .8 : 1., arc = acos(1. - min(t / bevel, 1.)) * min(v / split, 1.);
  from = mix(ends.xy, ends.zw, s) + normalize(mix(sides.xy, sides.zw, s)) * (bevel * (1. - cos(arc)) + rest * max(v - split, 0.) / .2);
  vec4 w = textureLod(W, vec2((band + phase) / float(bands), .5), 0.); tint = w.rgb / float(bands) * weight; hop = -99.;
  float i = ior + spread * w.a, left = 1.; Cut a = cut(from); float face = dot(vec3(-a.g, 1.), -L); gl_Position = vec4(uintBitsToFloat(0x7fc00000u)); if (face <= 0. || a.d < -.5) return;
  vec3 x = vec3(from, a.h), d = refract(L, a.n, 1. / i); int n = through(x, d, i, left); if (n < 0 || d.z > -low) return; hop = float(n);
  float f0 = pow((i - 1.) / (i + 1.), 2.), F = f0 + (1. - f0) * pow(1. - max(dot(a.n, -L), 0.), 5.); tint *= (1. - F) * left * face / -L.z * smoothstep(low, low * 1.6, -d.z);
  gl_Position = vec4((x.xy + d.xy / -d.z * (x.z + ground())) / R * 2. - 1., 0., 1.);
}`
const BEAM_F = HEAD + `
uniform float fine; in vec2 from; in float hop; flat in vec3 tint; out vec4 c;
void main() { vec2 x = dFdx(from), y = dFdy(from); if (fwidth(hop) > 1e-4) discard; c = vec4(tint * min(abs(x.x * y.y - x.y * y.x) * fine, hop > .5 ? 5. : 12.), 0.); }`
const SHADE = GLASS + `
uniform float fine, weight, phase, soft; out vec4 c;
void main() {
  vec2 p = gl_FragCoord.xy * fine, k = L.xy / -L.z; float s = 0., t = bevel * depth;
  for (int i = 0; i < steps; i++) { float z = mix(-back * t, t, (float(i) + phase) / float(steps)); Cut a = cut(p - k * (z + ground())); s = max(s, smoothstep(-soft, soft, a.d) * smoothstep(-1.4, 0., min(a.h - z, z + back * a.h))); }
  c = vec4(0., 0., 0., s * weight);
}`
const FADE = HEAD + "out vec4 c; void main() { c = vec4(0.); }"
const DOWN = HEAD + `
uniform sampler2D A; uniform vec2 R; uniform float weight; out vec4 c;
vec3 a(vec2 o) { return max(texture(A, gl_FragCoord.xy / R + o / vec2(textureSize(A, 0))).rgb, -1.); }
void main() { c = vec4((a(vec2(0.)) * 4. + a(vec2(-2., -2.)) + a(vec2(2., -2.)) + a(vec2(-2., 2.)) + a(vec2(2.)) + 2. * (a(vec2(0., 2.)) + a(vec2(0., -2.)) + a(vec2(2., 0.)) + a(vec2(-2., 0.))) + 4. * (a(vec2(-1.)) + a(vec2(1.)) + a(vec2(-1., 1.)) + a(vec2(1., -1.)))) / 32. * weight, 1.); }`
const RISE = HEAD + `
uniform sampler2D A; uniform vec2 R; uniform float weight; out vec4 c;
vec3 a(vec2 o) { return texture(A, gl_FragCoord.xy / R + o / vec2(textureSize(A, 0))).rgb; }
void main() { c = vec4((a(vec2(0.)) * 4. + 2. * (a(vec2(1., 0.)) + a(vec2(-1., 0.)) + a(vec2(0., 1.)) + a(vec2(0., -1.))) + a(vec2(1.)) + a(vec2(-1.)) + a(vec2(1., -1.)) + a(vec2(-1., 1.))) / 16. * weight, 1.); }`

const LEAVE = `
uniform float split;
vec4 leave(vec2 p, Cut a, float shade) {
  float i = ior + split * shade, left = 1.; vec3 x = vec3(p, a.h), d = refract(vec3(0., 0., -1.), a.n, 1. / i); int n = through(x, d, i, left);
  if (n >= 0 && d.z < -.05) return vec4(x.xy + d.xy / -d.z * (x.z + ground()) - p, d.xy);
  vec3 s = n < 0 ? normalize(vec3(-a.n.xy * .8, .5)) : d; return vec4(0., 0., s.x + 4., s.y);
}
`
const KEEP = GLASS + LEAVE + `
uniform float fine; layout(location = 0) out vec4 red; layout(location = 1) out vec4 blue;
void main() { vec2 p = gl_FragCoord.xy * fine; Cut a = cut(p); red = blue = vec4(0.); if (a.d < -1.) return; red = leave(p, a, -.5); blue = leave(p, a, .5); }`
const LOOK = GLASS + LEAVE + `
uniform sampler2D C, B, P, Q; uniform vec2 slip; uniform vec3 stain, tint; uniform float count, phase, sun, gain, shade, glow, fine, pure, burn, rim; uniform vec4 fade; uniform bool night; uniform int bands; out vec4 c;
vec3 wall(vec2 p) {
  vec4 m = clamp(vec4(p, R - p) / max(fade, vec4(.001)), 0., 1.); m *= m * (3. - 2. * m); float open = m.x * m.y * m.z * m.w; vec4 k = texture(C, p / R) / count * open; vec3 b = texture(B, p / R).rgb * open;
  return night ? (k.rgb + b * glow) * tint : vec3(1. - sun) + sun * (1. - k.a * shade + k.rgb * gain + b * glow);
}
vec3 sky(vec3 d) {
  vec3 a = night ? mix(vec3(.004, .006, .009), vec3(.12, .15, .20), smoothstep(-.1, .95, d.y)) + rim * vec3(.30, .36, .46) * (smoothstep(.35, .95, -d.x * .6 + d.y * .8) + .5 * smoothstep(.6, 1., d.x * .9 - d.y * .3)) : mix(vec3(.22, .31, .34), vec3(.96, .985, .995), smoothstep(-.7, .6, d.y));
  vec3 s = normalize(-L), u = normalize(cross(s, vec3(0., 1., 0.))), v = cross(u, s); float z = dot(d, s); vec2 q = vec2(dot(d, u), dot(d, v)) / max(z, .01);
  float pane = z > 0. ? smoothstep(.36, .30, abs(q.x)) * smoothstep(.46, .40, abs(q.y)) * smoothstep(.012, .035, abs(q.x)) * smoothstep(.012, .035, abs(q.y - .08)) : 0.;
  return a + pane * (night ? vec3(.75, .86, 1.) * 1.7 : vec3(2.6));
}
vec3 tone(vec3 v) {
  float y = dot(v, vec3(.2290, .6917, .0793)), low = min(v.r, min(v.g, v.b)); if (low < 0.) v = mix(vec3(y), v, y / (y - low));
  float m = max(v.r, max(v.g, v.b)); low = min(v.r, min(v.g, v.b)); float q = 1. - low / max(m, 1e-5); if (q > pure) { float t = (1. - pure) * .6; v = mix(vec3(m), v, (pure + t * (1. - exp(-(q - pure) / t))) / q); }
  if (!night) return mix(v / max(1., m), min(v, 1.), burn);
  float k = m < .6 ? m : 1. - .4 * exp(-(m - .6) / .4); v *= k / max(m, 1e-5); return mix(v, vec3(k), smoothstep(1., 6., m) * .6);
}
vec3 shine(Cut a) { vec3 e = sky(reflect(vec3(0., 0., -1.), a.n)); return e * (.025 + .975 * pow(1. - a.n.z, 4.2)) * .82 + max(e - 1.2, 0.) * .32; }
void main() {
  vec2 p = (gl_FragCoord.xy + slip) * fine; Cut a = cut(p); float edge = smoothstep(-.5, .5, a.d); vec3 base = edge < 1. ? tone(wall(p)) : vec3(0.);
  if (edge == 0.) { c = vec4(base, 1.); return; }
  vec3 r = vec3(0.), t = vec3(0.); vec4 red, blue;
  if (KIND == 1) { red = leave(p, a, -.5); blue = leave(p, a, .5); } else if (KIND == 2) { red = texelFetch(P, ivec2(gl_FragCoord.xy), 0); blue = texelFetch(Q, ivec2(gl_FragCoord.xy), 0); }
  for (int j = 0; j < bands; j++) {
    vec4 w = textureLod(W, vec2((float(j) + phase) / float(bands), .5), 0.), e; float u = w.a + .5; vec3 v;
    if (KIND == 0) e = leave(p, a, w.a); else e = (red.z > 2.) == (blue.z > 2.) ? mix(red, blue, u) : red;
    bool up = e.z > 2.; if (up) e.z -= 4.; float z = sqrt(max(1. - dot(e.zw, e.zw), 1e-4));
    if (up) v = sky(vec3(e.zw, z)) * mix(.74, .95, a.n.z); else v = mix(wall(clamp(p + e.xy, vec2(2.), R - 2.)), sky(vec3(e.zw, .25)) * .86, smoothstep(.5, 1.7, length(e.zw) / z) * .8);
    r += v * w.rgb; t += w.rgb;
  }
  vec3 s = vec3(0.); if (KIND == 2) for (int j = 0; j < 4; j++) s += shine(cut(p + (vec2(j & 1, j >> 1) - .5) * fine)) * .25; else s = shine(a);
  vec3 v = r / t * exp(-stain * a.h) * (.975 - .975 * pow(1. - a.n.z, 4.2)) + s;
  c = vec4(mix(base, tone(v), edge), 1.);
}`
const SHOW = HEAD + `
uniform sampler2D A; uniform vec2 R; uniform bool night; out vec4 c;
float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  vec3 v = clamp(texture(A, gl_FragCoord.xy / R).rgb, 0., 1.); v = mix(v * 12.92, 1.055 * pow(v, vec3(1. / 2.4)) - .055, step(.0031308, v));
  float n = (hash(gl_FragCoord.xy) - .5) / 255.;
  if (night) { v = max(v + n * step(.5 / 255., v), 0.); c = vec4(v, max(v.r, max(v.g, v.b))); } else { v = min(v + n * step(v, vec3(1. - .5 / 255.)), 1.); float m = min(v.r, min(v.g, v.b)); c = vec4(max(v - m - 1.5 / 255., 0.), 1. - m); }
}`

const bump = (x: number, mean: number, low: number, high: number) => Math.exp(-0.5 * ((x - mean) * (x < mean ? low : high)) ** 2)
const matrices = {
  srgb: [3.2406, -1.5372, -0.4986, -0.9689, 1.8758, 0.0415, 0.0557, -0.204, 1.057],
  "display-p3": [2.4935, -0.9314, -0.4027, -0.8295, 1.7627, 0.0236, 0.0358, -0.0762, 0.9569],
}

function spectrum(space: "srgb" | "display-p3", size = 128) {
  const m = matrices[space], out = new Float32Array(size * 4), sum = [0, 0, 0], red = 1 / 690 ** 2, violet = 1 / 410 ** 2
  for (let i = 0; i < size; i++) {
    const x = (i + 0.5) / size, l = 690 - 280 * x
    const X = 1.056 * bump(l, 599.8, 0.0264, 0.0323) + 0.362 * bump(l, 442, 0.0624, 0.0374) - 0.065 * bump(l, 501.1, 0.049, 0.0382)
    const Y = 0.821 * bump(l, 568.8, 0.0213, 0.0247) + 0.286 * bump(l, 530.9, 0.0613, 0.0322)
    const Z = 1.217 * bump(l, 437, 0.0845, 0.0278) + 0.681 * bump(l, 459, 0.0385, 0.0725)
    for (let k = 0; k < 3; k++) sum[k] += out[i * 4 + k] = m[k * 3] * X + m[k * 3 + 1] * Y + m[k * 3 + 2] * Z
    out[i * 4 + 3] = (1 / l ** 2 - red) / (violet - red) - 0.5
  }
  for (let i = 0; i < size * 4; i++) if (i % 4 < 3) out[i] *= size / sum[i % 4]
  return out
}

function arc(a: Point, rx: number, ry: number, turn: number, large: number, sweep: number, b: Point): Cubic[] {
  if (!rx || !ry || (a[0] === b[0] && a[1] === b[1])) return [[a, a, b, b]]
  const s = Math.sin((turn * Math.PI) / 180), c = Math.cos((turn * Math.PI) / 180), dx = (a[0] - b[0]) / 2, dy = (a[1] - b[1]) / 2
  const x = c * dx + s * dy, y = c * dy - s * dx, over = Math.max(1, (x / rx) ** 2 + (y / ry) ** 2)
  rx = Math.abs(rx) * Math.sqrt(over)
  ry = Math.abs(ry) * Math.sqrt(over)
  const under = (rx * y) ** 2 + (ry * x) ** 2, k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * ry) ** 2 - under) / under)
  const cx = (k * rx * y) / ry, cy = (-k * ry * x) / rx, mx = c * cx - s * cy + (a[0] + b[0]) / 2, my = s * cx + c * cy + (a[1] + b[1]) / 2
  const from = Math.atan2((y - cy) / ry, (x - cx) / rx)
  let sway = Math.atan2((-y - cy) / ry, (-x - cx) / rx) - from
  if (sweep && sway < 0) sway += 2 * Math.PI
  if (!sweep && sway > 0) sway -= 2 * Math.PI
  const parts = Math.ceil(Math.abs(sway) / (Math.PI / 2) - 1e-6), step = sway / parts, h = (4 / 3) * Math.tan(step / 4)
  const place = (u: number, v: number): Point => [mx + rx * u * c - ry * v * s, my + rx * u * s + ry * v * c]
  return Array.from({ length: parts }, (_, i): Cubic => {
    const p = from + i * step, q = p + step, [cp, sp, cq, sq] = [Math.cos(p), Math.sin(p), Math.cos(q), Math.sin(q)]
    return [i ? place(cp, sp) : a, place(cp - h * sp, sp + h * cp), place(cq + h * sq, sq - h * cq), i === parts - 1 ? b : place(cq, sq)]
  })
}

function contours(d: string) {
  const words = d.match(/[a-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? [], out: Cubic[][] = []
  let i = 0, code = "", at: Point = [0, 0], start: Point = [0, 0], tail: Point = [0, 0], last = ""
  const number = () => Number(words[i++])
  while (i < words.length) {
    if (/[a-z]/i.test(words[i])) code = words[i++]
    const kind = code.toUpperCase(), near = code !== kind, before = i
    const point = (): Point => [number() + (near ? at[0] : 0), number() + (near ? at[1] : 0)]
    const add = (...parts: Cubic[]) => {
      if (!out.length) out.push([])
      out[out.length - 1].push(...parts)
      at = parts[parts.length - 1][3]
    }
    const line = (to: Point) => { if (to[0] !== at[0] || to[1] !== at[1]) add([at, at, to, to]) }
    const mirror = (kinds: string): Point => (kinds.includes(last) ? [2 * at[0] - tail[0], 2 * at[1] - tail[1]] : at)
    const bow = (q: Point, to: Point) => add([at, [at[0] + ((q[0] - at[0]) * 2) / 3, at[1] + ((q[1] - at[1]) * 2) / 3], [to[0] + ((q[0] - to[0]) * 2) / 3, to[1] + ((q[1] - to[1]) * 2) / 3], to])
    if (kind === "M") {
      if (out.length) line(start)
      at = start = point()
      out.push([])
      code = near ? "l" : "L"
    } else if (kind === "Z") {
      line(start)
      at = start
    } else if (kind === "L") line(point())
    else if (kind === "H") line([number() + (near ? at[0] : 0), at[1]])
    else if (kind === "V") line([at[0], number() + (near ? at[1] : 0)])
    else if (kind === "C" || kind === "S") {
      const one = kind === "C" ? point() : mirror("CS"), two = point()
      add([at, one, two, point()])
      tail = two
    } else if (kind === "Q" || kind === "T") {
      const q = kind === "Q" ? point() : mirror("QT")
      bow(q, point())
      tail = q
    } else if (kind === "A") {
      const [rx, ry, turn, large, sweep] = [number(), number(), number(), number(), number()]
      add(...arc(at, rx, ry, turn, large, sweep, point()))
    } else break
    last = kind
    if (kind === "Z" && i < words.length && !/[a-z]/i.test(words[i])) break
    if (kind !== "Z" && before === i) break
  }
  if (out.length && (at[0] !== start[0] || at[1] !== start[1])) out[out.length - 1].push([at, at, start, start])
  return out.filter((contour) => contour.length > 0)
}

const span = (a: Point, b: Point) => Math.hypot(b[0] - a[0], b[1] - a[1])
const on = ([a, b, c, d]: Cubic, t: number): Point => {
  const u = 1 - t, w = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]
  return [w[0] * a[0] + w[1] * b[0] + w[2] * c[0] + w[3] * d[0], w[0] * a[1] + w[1] * b[1] + w[2] * c[1] + w[3] * d[1]]
}
const heading = ([a, b, c, d]: Cubic, t: number): Point => {
  const u = 1 - t, w = [u * u, 2 * u * t, t * t]
  let x = w[0] * (b[0] - a[0]) + w[1] * (c[0] - b[0]) + w[2] * (d[0] - c[0]), y = w[0] * (b[1] - a[1]) + w[1] * (c[1] - b[1]) + w[2] * (d[1] - c[1])
  if (Math.hypot(x, y) < 1e-6 * span(a, d)) [x, y] = [d[0] - a[0], d[1] - a[1]]
  const l = Math.hypot(x, y) || 1
  return [x / l, y / l]
}

const unitary = ([x, y]: Point): Point => { const l = Math.hypot(x, y) || 1; return [x / l, y / l] }

function ease(chain: Node[], loop: boolean) {
  const size = chain.length, count = size - 1, reach = 0.4 * Math.max(...chain.map(({ deep }) => deep))
  if (count < 3 || !reach) return
  const gaps = Float64Array.from({ length: count }, (_, i) => Math.max(1e-3, span(chain[i].p, chain[i + 1].p))), mean = gaps.reduce((sum, gap) => sum + gap, 0) / count, rounds = Math.min(400, Math.ceil(2 * (reach / mean) ** 2))
  const hold = Float64Array.from(chain, ({ deep }, i) => mean * 0.25 * Math.min(1, ((0.4 * deep) / reach) ** 2) * Math.min(1, gaps[(i || count) - 1] / mean, gaps[i === count ? 0 : i] / mean))
  let now = Float64Array.from(chain.flatMap(({ n, p }) => [...n, ...p])), next = now.slice()
  for (let round = 0; round < rounds; round++) {
    for (let i = loop ? 0 : 1; i < (loop ? size : count); i++) {
      const before = (i || count) - 1, after = i === count ? 0 : i, left = gaps[before], right = gaps[after]
      for (let k = 0; k < 4; k++) {
        const here = now[i * 4 + k]
        next[i * 4 + k] = here + hold[i] * ((now[(after + 1) * 4 + k] - here) / right - (here - now[before * 4 + k]) / left)
      }
    }
    ;[now, next] = [next, now]
  }
  chain.forEach((each, i) => { each.n = unitary([now[i * 4], now[i * 4 + 1]]); each.p = [now[i * 4 + 2], now[i * 4 + 3]] })
}

function outline(d: string, place: (p: Point) => Point, stride: number) {
  const rings = contours(d).map((ring) => ring.map((part) => part.map(place) as Cubic))
  const flat = rings.map((ring) => ring.flatMap((part) => [0, 0.25, 0.5, 0.75].map((t) => on(part, t))))
  const box = [Infinity, Infinity, -Infinity, -Infinity], edges: number[] = [], every = rings.flatMap((ring) => { const dense = Math.max(4, Math.ceil(64 / ring.length)); return ring.flatMap((part) => Array.from({ length: dense }, (_, i) => on(part, (i + 0.5) / dense))) })
  const node = (p: Point, n: Point): Node => {
    let least = Infinity
    for (const q of every) { const x = q[0] - p[0], y = q[1] - p[1], t = n[0] * x + n[1] * y; if (t > 1e-4) least = Math.min(least, (x * x + y * y) / (2 * t)) }
    return { p, n, deep: least === Infinity ? 0 : least }
  }
  const add = (a: Node, b: Node) => {
    edges.push(...a.p, ...b.p, ...a.n, ...b.n, a.deep, b.deep)
    for (const [x, y] of [a.p, b.p]) { box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y) }
  }
  rings.forEach((ring, index) => {
    const [x, y] = flat[index][0]
    let area = 0, depth = 0
    flat[index].forEach((p, i, all) => { const q = all[(i + 1) % all.length]; area += p[0] * q[1] - q[0] * p[1] })
    flat.forEach((other, k) => {
      if (k === index) return
      let inside = false
      other.forEach((p, i) => { const q = other[(i + 1) % other.length]; if (p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) inside = !inside })
      if (inside) depth++
    })
    const side = area > 0 === (depth % 2 === 0) ? 1 : -1
    const inward = (part: Cubic, t: number): Point => { const [u, v] = heading(part, t); return [-v * side, u * side] }
    const chains: Node[][] = [[]], corner = (one: Point, two: Point) => one[0] * two[0] + one[1] * two[1] < 0.99
    ring.forEach((part, i) => {
      const steps = part[0] === part[1] && part[2] === part[3] ? 1 : Math.min(96, Math.max(2, Math.ceil((span(part[0], part[1]) + span(part[1], part[2]) + span(part[2], part[3])) / stride)))
      const enter = inward(part, 0), before = inward(ring[(i || ring.length) - 1], 1), sharp = corner(before, enter)
      if (sharp && chains[chains.length - 1].length) chains.push([])
      const chain = chains[chains.length - 1]
      if (sharp || !i) chain.push(node(part[0], enter))
      for (let k = 1; k <= steps; k++) chain.push(node(on(part, k / steps), inward(part, k / steps)))
    })
    const closed = !corner(inward(ring[ring.length - 1], 1), inward(ring[0], 0))
    if (closed && chains.length > 1) chains[0] = [...chains.pop()!, ...chains[0].slice(1)]
    const loop = closed && chains.length === 1
    chains.forEach((chain) => ease(chain, loop))
    chains.forEach((chain, i) => {
      for (let k = 1; k < chain.length; k++) if (span(chain[k - 1].p, chain[k].p) > 0) add(chain[k - 1], chain[k])
      if (loop) return
      const last = chain[chain.length - 1], first = chains[(i + 1) % chains.length][0], fan = (last.n[0] * first.n[1] - last.n[1] * first.n[0]) * side < 0 ? 6 : 1
      const turn = (t: number): Node => node(first.p, unitary([last.n[0] + (first.n[0] - last.n[0]) * t, last.n[1] + (first.n[1] - last.n[1]) * t]))
      for (let k = 0; k < fan; k++) add(turn(fan > 1 ? k / fan : 0.5), turn(fan > 1 ? (k + 1) / fan : 0.5))
    })
  })
  return { edges: new Float32Array(edges), box }
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

export async function createLight(canvas: HTMLCanvasElement | OffscreenCanvas, { exact = false, space = "srgb", ...effort }: { exact?: boolean; space?: Space; rays?: number; views?: number } = {}) {
  let rays = effort.rays ?? (exact ? 256 : 40), views = effort.views ?? (exact ? 96 : 24)
  const found = canvas.getContext("webgl2", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" }) as WebGL2RenderingContext | null
  if (!found || !found.getExtension("EXT_color_buffer_float")) return null
  const gl = found, fine = Boolean(exact && gl.getExtension("OES_texture_float_linear") && gl.getExtension("EXT_float_blend")), later = gl.getExtension("KHR_parallel_shader_compile")

  const sources = {
    edge: [EDGE_V, EDGE_F], join: [FULL, JOIN], beam: [BEAM_V, BEAM_F], shade: [FULL, SHADE], fade: [FULL, FADE], down: [FULL, DOWN], rise: [FULL, RISE], keep: [FULL, KEEP], show: [FULL, SHOW],
    look: [FULL, LOOK.replaceAll("KIND", exact ? "0" : "1")], glance: [FULL, LOOK.replaceAll("KIND", "2")],
  }
  const linked = Object.entries(sources).map(([name, pair]) => {
    const id = gl.createProgram()
    pair.forEach((text, index) => {
      const shader = gl.createShader(index ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)
      if (!shader) return
      gl.shaderSource(shader, text)
      gl.compileShader(shader)
      gl.attachShader(id, shader)
    })
    gl.linkProgram(id)
    return [name, id] as const
  })
  while (later && !gl.isContextLost() && linked.some(([, id]) => !gl.getProgramParameter(id, later.COMPLETION_STATUS_KHR))) await wait(8)
  if (linked.some(([, id]) => !gl.getProgramParameter(id, gl.LINK_STATUS))) return null

  const setters = (id: WebGLProgram): Program["set"] => {
    let slot = 0
    return new Map(Array.from({ length: gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) }, (_, index) => {
      const { name, type } = gl.getActiveUniform(id, index)!, at = gl.getUniformLocation(id, name), unit = type === gl.SAMPLER_2D ? slot++ : 0
      return [name, (value: Value) => {
        if (type === gl.SAMPLER_2D) {
          gl.uniform1i(at, unit)
          gl.activeTexture(gl.TEXTURE0 + unit)
          gl.bindTexture(gl.TEXTURE_2D, (value as Target).texture ?? value)
        } else if (type === gl.FLOAT) gl.uniform1f(at, value as number)
        else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, value as number[])
        else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, value as number[])
        else if (type === gl.FLOAT_VEC4) gl.uniform4fv(at, value as number[])
        else gl.uniform1i(at, Number(value))
      }]
    }))
  }
  const programs = Object.fromEntries(linked.map(([name, id]) => [name, { id, set: setters(id) }])) as Record<keyof typeof sources, Program>
  const run = ({ id, set }: Program, values: Record<string, Value>) => {
    gl.useProgram(id)
    for (const name in values) set.get(name)?.(values[name])
  }

  const smooth = (texture: WebGLTexture) => {
    gl.bindTexture(gl.TEXTURE_2D, texture)
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value)
  }
  const target = (width: number, height: number): Target => {
    const texture = gl.createTexture(), frame = gl.createFramebuffer()
    smooth(texture)
    gl.texStorage2D(gl.TEXTURE_2D, 1, fine ? gl.RGBA32F : gl.RGBA16F, width, height)
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    return { texture, frame, width, height }
  }
  const drop = (targets: Target[]) => targets.forEach(({ texture, frame }) => { gl.deleteTexture(texture); gl.deleteFramebuffer(frame) })
  const aim = (to: Target | null) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.frame ?? null)
    gl.viewport(0, 0, to?.width ?? canvas.width, to?.height ?? canvas.height)
  }
  const blank = gl.createVertexArray()
  const fill = () => { gl.bindVertexArray(blank); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  const strip = (divisor: number) => {
    const array = gl.createVertexArray(), buffer = gl.createBuffer()
    const point = (start: number) => {
      gl.bindVertexArray(array)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      for (const slot of [0, 1, 2]) gl.vertexAttribPointer(slot, slot === 2 ? 2 : 4, gl.FLOAT, false, 40, start * 40 + slot * 16)
    }
    point(0)
    for (const slot of [0, 1, 2]) { gl.enableVertexAttribArray(slot); gl.vertexAttribDivisor(slot, divisor) }
    return { array, buffer, point, count: 0, load(data: Float32Array) { point(0); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); this.count = data.length / 10 } }
  }
  const edge = strip(1), meshes = colours.map(strip), rainbow = gl.createTexture()
  smooth(rainbow)
  let worn: Space | null = null
  const wear = (night: boolean) => {
    const next = exact || night ? space : "srgb", bow = next === worn ? null : spectrum(next)
    if (!bow) return
    worn = next
    if ("drawingBufferColorSpace" in gl) gl.drawingBufferColorSpace = next
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, rainbow)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, bow.length / 4, 1, 0, gl.RGBA, gl.FLOAT, bow)
  }
  wear(true)

  let field: Target | null = null, bench: { near: Target; far: Target; depths: WebGLRenderbuffer[] } | null = null, sheet: { light: Target; draft: Target; film: Target; rough: Target; red: Target; blue: Target; glow: Target[] } | null = null
  let unit = 1, fade: readonly number[] = [0, 0, 0, 0], direct = true, swift = false, parts = 1, part = 0, beams = 0, looks = 0, drafts = 0

  const glass = (sun: GlassSun, hops: number, steps: number): Record<string, Value> => {
    const length = Math.hypot(sun[0], sun[1], 1)
    return { H: field!, W: rainbow, R: [field!.width, field!.height], L: [sun[0] / length, sun[1] / length, -1 / length], gap: cut.gap * unit, bevel: cut.bevel * unit, depth: cut.depth, ior: cut.ior, back: cut.back, split: cut.split, hops, steps }
  }

  const rest = () => { part = beams = looks = 0 }

  const lay = () => {
    if (!field) return
    const { width, height } = field, cost = (pace * width * height) / 4e6
    const [light, draft, rough] = exact || cost <= 9 ? [1, 0.6, 1] : cost <= 16 ? [1, 0.5, 0.7] : [0.7, Math.max(0.2, 0.5 * Math.sqrt(Math.min(1, 28 / cost))), 0.5]
    direct = exact || cost <= 16
    parts = exact ? 1 : Math.min(48, Math.max(1, Math.ceil((cost * light) / 7)))
    if (!exact && cost > 16) [rays, views] = [28, 14]
    const size = (k: number) => target(Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k))), glow: Target[] = []
    if (sheet) drop(Object.values(sheet).flat())
    for (let k = draft < 0.4 ? 0.25 : 0.5; k * Math.min(width, height) > 8 && glow.length < 6; k /= 2) glow.push(size(k))
    sheet = { light: size(light), draft: size(draft), film: size(1), rough: size(rough), red: direct ? target(1, 1) : size(rough), blue: direct ? target(1, 1) : size(rough), glow }
    part = beams = looks = drafts = 0
    if (!direct) keep()
  }

  const keep = () => {
    const { red, blue } = sheet!
    gl.bindFramebuffer(gl.FRAMEBUFFER, red.frame)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, blue.texture, 0)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    gl.viewport(0, 0, red.width, red.height)
    run(programs.keep, { ...glass([0, 0], passes.quick.hops, passes.quick.steps), fine: field!.width / red.width })
    fill()
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, null, 0)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0])
  }

  const clearBench = () => {
    if (!bench) return
    drop([bench.near, bench.far])
    bench.depths.forEach((depth) => gl.deleteRenderbuffer(depth))
    bench = null
  }

  const shape = ({ paths, x: offX = 0, y: offY = 0 }: GlassShape, place: GlassPlace, live = false) => {
    const { width, height, scale, left, top } = place, move = ([x, y]: Point): Point => [left + (x - offX) * scale, height - top - (y - offY) * scale]
    const pieces = paths.map((d) => outline(d, move, live ? 6 : 3)).filter(({ edges }) => edges.length > 0), same = field?.width === width && field.height === height
    if (!pieces.length) return false
    let deepest = 0
    for (const { edges } of pieces) for (let i = 8; i < edges.length; i += 10) deepest = Math.max(deepest, edges[i], edges[i + 1])
    unit = deepest / cut.half
    swift = live
    fade = place.fade ?? [0, 0, 0, 0]
    if (!same || !field) {
      canvas.width = width
      canvas.height = height
      clearBench()
      if (field) drop([field])
      field = target(width, height)
    }
    bench ??= {
      near: target(width, height),
      far: target(width, height),
      depths: [0, 1, 2].map(() => {
        const depth = gl.createRenderbuffer()
        gl.bindRenderbuffer(gl.RENDERBUFFER, depth)
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, width, height)
        return depth
      }),
    }
    const { near, far, depths } = bench
    ;[near, far, field].forEach(({ frame }, index) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depths[index])
    })
    const reach = pieces.map(({ box }) => Math.min(box[2] - box[0], box[3] - box[1]) / 2 + 4), most = Math.max(...reach)
    aim(field)
    gl.disable(gl.BLEND)
    gl.clearColor(0, 0, -most, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.clearColor(0, 0, 0, 0)
    gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.SCISSOR_TEST)
    pieces.forEach(({ edges, box }, index) => {
      gl.scissor(Math.floor(box[0] - 8), Math.floor(box[1] - 8), Math.ceil(box[2] - box[0] + 16), Math.ceil(box[3] - box[1] + 16))
      edge.load(edges)
      for (const to of [near, far]) {
        aim(to)
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        run(programs.edge, { A: to === far ? near : rainbow, R: [width, height], reach: reach[index], other: to === far })
        edge.point(0)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, edge.count)
      }
      aim(field)
      run(programs.join, { A: near, B: far, reach: most * 2, soft: Math.max(3, cut.round * unit) })
      fill()
    })
    gl.disable(gl.SCISSOR_TEST)
    gl.disable(gl.DEPTH_TEST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, field.frame)
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null)
    if (!live) clearBench()
    const coarse = exact || live ? pieces : paths.map((d) => outline(d, move, Math.min(10, Math.max(4, unit * 2)))), data = new Float32Array(coarse.reduce((sum, { edges }) => sum + edges.length, 0))
    coarse.reduce((offset, { edges }) => { data.set(edges, offset); return offset + edges.length }, 0)
    meshes[exact ? 0 : 1].load(data)
    if (same && sheet) {
      rest()
      if (!direct) keep()
    } else lay()
    return true
  }

  const beam = (to: Target, sun: GlassSun, night: boolean, index: number, still: boolean) => {
    const set = passes[exact ? "exact" : still ? "still" : "quick"], bands = colours[set.mesh], mesh = meshes[set.mesh], share = still || !index ? 1 : swift ? 0.55 : 0.34, count = still ? parts : 1, slice = still ? part : 0
    const turn = ((index * plastic[1] + 0.5) % 1) * Math.PI * 2, away = still ? Math.sqrt((index * plastic[0] + 0.5) % 1) : 0
    const lean = (size: number): GlassSun => [sun[0] + away * size * Math.cos(turn), sun[1] + away * size * Math.sin(turn)]
    aim(to)
    if (!index && !slice) gl.clear(gl.COLOR_BUFFER_BIT)
    gl.enable(gl.BLEND)
    if (share < 1) {
      gl.blendColor(0, 0, 0, 1 - share)
      gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA)
      run(programs.fade, {})
      fill()
    }
    gl.blendFunc(gl.ONE, gl.ONE)
    run(programs.beam, { ...glass(lean(cut.disc), set.turns, set.stride), spread: cut.spread, weight: share, low: set.low, rows: set.rows, bands, phase: (index * golden + 0.5) % 1, slip: (index * 0.8191725) % 1, fine: (to.width / field!.width) ** 2 })
    const start = Math.floor((mesh.count * slice) / count), end = Math.floor((mesh.count * (slice + 1)) / count)
    mesh.point(start)
    if (end > start) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (set.rows + 2) * 2, (end - start) * bands)
    if (!night && slice === count - 1) {
      run(programs.shade, { ...glass(lean(cut.blur), 0, set.shade), fine: field!.width / to.width, soft: still ? 0.7 : cut.blur * (cut.gap + cut.bevel) * unit * 0.6, weight: share, phase: (index * golden) % 1 })
      fill()
    }
    gl.disable(gl.BLEND)
  }

  const bloom = ({ glow }: { glow: Target[] }, from: Target, count: number) => {
    const pass = (program: Program, a: Target, to: Target, weight: number) => {
      aim(to)
      run(program, { A: a, R: [to.width, to.height], weight })
      fill()
    }
    glow.forEach((to, i) => pass(programs.down, i ? glow[i - 1] : from, to, i ? 1 : 1 / count))
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    for (let i = glow.length - 1; i > 0; i--) pass(programs.rise, glow[i], glow[i - 1], 0.85)
    gl.disable(gl.BLEND)
  }

  const look = (to: Target, from: Target, count: number, sun: GlassSun, night: boolean, index: number, still: boolean) => {
    const { red, blue, glow } = sheet!, set = passes[exact ? "exact" : still ? "still" : "quick"], skin = cut[night ? "night" : "day"], slip = (k: number) => (still || direct ? ((index * k + 0.5) % 1) - 0.5 : 0)
    aim(to)
    if (index) {
      gl.enable(gl.BLEND)
      gl.blendColor(0, 0, 0, still ? (exact ? 1 / (index + 1) : 2 / (index + 2)) : swift ? 0.8 : 0.5)
      gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA)
    }
    const { burn, sun: strength, gain, shade } = cut.day
    run(still || direct ? programs.look : programs.glance, {
      ...glass(sun, set.hops, set.steps), C: from, B: glow[0], P: red, Q: blue, count, night, fade, bands: set.bands, rim: cut.rim, burn, sun: strength, gain, shade, tint: cut.night.tint,
      glow: skin.glow, pure: skin.pure, stain: skin.stain.map((value) => value / unit), fine: field!.width / to.width, slip: [slip(plastic[0]), slip(plastic[1])], phase: (index * golden + 0.5) % 1,
    })
    if (still && parts > 1) {
      const start = Math.floor((to.height * part) / parts)
      gl.enable(gl.SCISSOR_TEST)
      gl.scissor(0, start, to.width, Math.floor((to.height * (part + 1)) / parts) - start)
    }
    fill()
    gl.disable(gl.SCISSOR_TEST)
    gl.disable(gl.BLEND)
  }

  const show = (from: Target, night: boolean) => {
    aim(null)
    run(programs.show, { A: from, R: [canvas.width, canvas.height], night })
    fill()
  }

  return {
    shape,
    async tune(sun: GlassSun) {
      if (pace || exact || !sheet || !field) return
      const { draft, rough } = sheet
      let best = Infinity
      for (let round = 0; round < 4 && !gl.isContextLost(); round++) {
        const start = performance.now()
        for (let index = 1; index < 4; index++) {
          beam(draft, sun, true, index, false)
          bloom(sheet, draft, 1)
          look(rough, draft, 1, sun, true, index, false)
        }
        const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        gl.flush()
        while (fence && !gl.isContextLost() && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) await wait(2)
        gl.deleteSync(fence)
        const taken = (performance.now() - start) / 3
        best = Math.min(best, taken)
        if (taken > 40) break
      }
      pace = best / ((field.width * field.height) / 4e6)
      lay()
    },
    move(sun: GlassSun, night: boolean) {
      if (!sheet) return
      wear(night)
      beam(sheet.draft, sun, night, drafts, false)
      bloom(sheet, sheet.draft, 1)
      look(sheet.rough, sheet.draft, 1, sun, night, drafts++, false)
      show(sheet.rough, night)
      rest()
    },
    rest,
    settle(sun: GlassSun, night: boolean) {
      if (!sheet) return false
      wear(night)
      const warm = exact ? rays : 6
      if (beams < rays && (beams < warm || beams - warm <= looks * ((rays - warm) / views))) {
        beam(sheet.light, sun, night, beams, true)
        if (++part >= parts) { part = 0; beams++ }
      } else {
        if (!part && (!exact || !looks)) bloom(sheet, sheet.light, beams)
        look(sheet.film, sheet.light, beams, sun, night, looks, true)
        if (++part >= parts) { part = 0; looks++; if (!exact) show(sheet.film, night) }
      }
      return beams < rays || looks < views
    },
    get shown() { return looks > 0 || drafts > 0 },
    read(top: number, rows: number) {
      const out = new Float32Array(canvas.width * rows * 4)
      if (sheet) { gl.bindFramebuffer(gl.FRAMEBUFFER, sheet.film.frame); gl.readPixels(0, canvas.height - top - rows, canvas.width, rows, gl.RGBA, gl.FLOAT, out) }
      return out
    },
    status: () => ({ pace, parts, sizes: sheet && Object.fromEntries(Object.entries(sheet).map(([name, each]) => { const one = Array.isArray(each) ? each[0] : each; return [name, one.width + "x" + one.height] })), error: gl.getError() }),
    dispose() {
      if (sheet) drop(Object.values(sheet).flat())
      clearBench()
      if (field) drop([field])
      sheet = field = null
      gl.deleteTexture(rainbow)
      linked.forEach(([, id]) => gl.deleteProgram(id))
      for (const { array, buffer } of [edge, ...meshes]) { gl.deleteVertexArray(array); gl.deleteBuffer(buffer) }
      setTimeout(() => { if (!("isConnected" in canvas) || !canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext() })
    },
  }
}
