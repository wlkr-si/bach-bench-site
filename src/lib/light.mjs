export const light = (() => {
  const V = '#version 300 es\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }'
  const COMMON = '#version 300 es\nprecision highp float; precision highp sampler2D;\n' + `
uniform vec2 R; uniform vec3 L; uniform float gap, reach, back, dapple, time, disp, lift;
uniform sampler2D H;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float height(vec2 p) { return texture(H, p / R).r; }
float away(vec2 p) { return gap + reach * texture(H, p / R).g; }
vec2 slope(vec2 p) { float e = 1.2; vec2 g = vec2(height(p + vec2(e, 0.)) - height(p - vec2(e, 0.)), height(p + vec2(0., e)) - height(p - vec2(0., e))) / (2. * e); float l = length(g); return l > 5. ? g * 5. / l : g; }
float leaf(vec2 p, vec2 c, float a, float l, float w, float s) { p -= c; float k = cos(a), m = sin(a); p = vec2(k * p.x + m * p.y, -m * p.x + k * p.y); p.x -= l; float r = (l * l + w * w) / (2. * w); float d = max(length(p - vec2(0., w - r)), length(p + vec2(0., w - r))) - r; return smoothstep(s, -s, d); }
float leaves(vec2 p) {
  if (dapple <= 0.) return 1.;
  vec2 q = vec2(p.x, p.y - R.y) / max(R.y, R.x * .5); float m = 1.;
  for (int b = 0; b < 4; b++) {
    float f = float(b); vec2 o = vec2(-.12 + f * .62 + .1 * hash(vec2(f, 9.)), .10 + .05 * hash(vec2(f, 4.))); float a = -.75 - .5 * hash(vec2(f, 6.)) + .018 * sin(time * .42 + f * 2.1), s = .010 + .022 * hash(vec2(f, 2.)); vec2 d = vec2(cos(a), sin(a));
    if (length(q - o - d * .34) > .62) continue;
    for (int i = 0; i < 9; i++) { float t = float(i), e = mod(t, 2.) * 2. - 1.; vec2 c = o + d * (.10 + t * .062) + vec2(-d.y, d.x) * .02 * sin(t * .8); float w = .02 * sin(time * .7 + t * 1.3 + f); m *= 1. - .62 * leaf(q, c, a + e * (.62 + .2 * hash(vec2(t, f))) + w, .058 + .02 * hash(vec2(t, f + 3.)), .019, s); }
  }
  return 1. - (1. - m) * dapple;
}
bool bend(vec2 p, vec3 I, float ior, out vec2 q, out vec3 o) {
  vec2 g = slope(p); vec3 n = normalize(vec3(-g, 1.)); float h = height(p); vec3 d = refract(I, n, 1. / ior); float t = h * (1. + back); q = p + d.xy / max(-d.z, .2) * t;
  vec2 b = back > .5 ? slope(height(q) > .01 ? q : p) : vec2(0.); o = refract(d, normalize(vec3(b, 1.)), ior); return dot(o, o) > .1 && o.z < -.05;
}
`
  const DROPS = COMMON + `uniform vec4 D[64]; uniform int N; uniform float blend; out vec4 c;
void main() { vec2 p = gl_FragCoord.xy; float q = -1e6, far = 0.; for (int i = 0; i < 64; i++) { if (i >= N) break; vec2 d = p - D[i].xy; float r = D[i].z; if (abs(d.x) > r * 2.5 + 8. || abs(d.y) > r * 3. + 8.) continue; d.y /= d.y < 0. ? D[i].w : 1.; float v = r * r - dot(d, d); if (v > q) far = r; float k = blend * r + 1.; float m = max(k - abs(q - v), 0.) / k; q = max(q, v) + m * m * k * .25; } c = vec4(sqrt(max(q, 0.)), far, 0., 1.); }`
  const PHOTON = COMMON + `uniform ivec2 G; uniform vec4 box; uniform float ps, fan; out vec4 tint;
void main() {
  ivec2 c = ivec2(gl_VertexID % G.x, gl_VertexID / G.x); vec2 cell = box.zw / vec2(G); vec2 p = box.xy + (vec2(c) + (.25 + .5 * vec2(hash(vec2(c) + .5), hash(vec2(c) + 7.7)))) * cell; gl_PointSize = ps; gl_Position = vec4(9., 9., 0., 1.); tint = vec4(0.);
  if (height(p) < .3) return; int w = gl_InstanceID; float far = away(p), unit = cell.x * cell.y / (ps * ps); if (w == 6) { gl_Position = vec4((p + L.xy / -L.z * far) / R * 2. - 1., 0., 1.); tint = vec4(0., 0., 0., unit); return; } float ior = 1.45 + fan * (float(w) - 2.5) / 5.; vec2 q; vec3 o; if (!bend(p, L, ior, q, o)) return;
  vec2 g = q + o.xy / -o.z * far; gl_Position = vec4(g / R * 2. - 1., 0., 1.);
  vec3 s = w == 0 ? vec3(1.02, .02, .10) : w == 1 ? vec3(.98, .42, .0) : w == 2 ? vec3(.62, .92, .06) : w == 3 ? vec3(.06, .92, .52) : w == 4 ? vec3(.04, .50, 1.16) : vec3(.28, .22, 1.16);
  tint = vec4(s / 3. * unit * leaves(p), 0.);
}`
  const DOT = '#version 300 es\nprecision highp float; in vec4 tint; out vec4 c; void main() { c = tint; }'
  const BLUR = COMMON + 'uniform sampler2D A; uniform vec2 dir; out vec4 c; void main() { vec4 s = vec4(0.); float t = 0.; for (int i = -4; i < 5; i++) { float w = exp(-float(i * i) / 7.); s += texture(A, (gl_FragCoord.xy + dir * float(i)) / R) * w; t += w; } c = s / t; }'
  const FINAL = COMMON + `uniform sampler2D W, C, S; uniform vec3 stain; uniform float sun, glow, airy, night; uniform vec4 band; out vec4 c;
vec3 lin(vec3 v) { return pow(v, vec3(2.2)); }
vec3 arc(float t) { return clamp(vec3(1.15 - abs(t - .16) * 3.4 + max(0., t - .84) * 2.6, 1.1 - abs(t - .47) * 3.3, 1.15 - abs(t - .78) * 3.2), 0., 1.); }
vec3 wall(vec2 p) {
  vec4 k0 = texture(C, p / R); float sh = clamp(k0.a, 0., 1.) * .8; vec3 k = k0.rgb * .8 + texture(S, p / R).rgb * .6 * glow; vec3 base = lin(texture(W, vec2(p.x, R.y - p.y) / R).rgb);
  vec3 air = mix(vec3(.972, .988, 1.), vec3(1.03, 1.005, .965), smoothstep(1.25, 0., length(p / R - vec2(.10, .98)))); air = mix(vec3(1.), air, airy); float lv = leaves(p);
  vec2 u = (p - band.xy * R) / R.y; float c0 = cos(band.z), s0 = sin(band.z); u = vec2(c0 * u.x + s0 * u.y, -s0 * u.x + c0 * u.y); float t = u.y / .15 + .5 + .05 * sin(u.x * 3.); vec3 pr = arc(t) * smoothstep(-.08, .14, t) * smoothstep(1.08, .86, t) * smoothstep(-.5, .1, u.x) * smoothstep(1.15, .2, u.x) * band.w * lv;
  if (night > .5) return base + (max(k0.rgb - .07, 0.) * 1.15 + max(texture(S, p / R).rgb - .03, 0.) * .8 * glow) * vec3(.34, .40, .52) * sun * 1.6 * smoothstep(0., .16, p.x / R.x) * smoothstep(1., .84, p.x / R.x) * smoothstep(0., .16, p.y / R.y) * smoothstep(1., .84, p.y / R.y);
  return base * air * ((1. - sun) + sun * ((1. - sh) * lv + k) + vec3(.012, .02, .03) * sh) + base * pr * .42 - base * (band.w * .10) * smoothstep(-.08, .14, t) * smoothstep(1.08, .86, t) * smoothstep(-.5, .1, u.x) * smoothstep(1.15, .2, u.x);
}
vec3 sky(vec3 d) { vec3 a = night > .5 ? mix(vec3(.004, .006, .009), vec3(.12, .15, .20), smoothstep(-.1, .95, d.y)) : mix(vec3(.34, .45, .47), vec3(.95, .98, .99), smoothstep(-.6, .7, d.y)); vec3 s = normalize(-L); vec3 u = normalize(cross(s, vec3(0., 1., 0.))), v = cross(u, s); float z = dot(d, s); vec2 q = vec2(dot(d, u), dot(d, v)) / max(z, .01); float pane = z > 0. ? smoothstep(.36, .30, abs(q.x)) * smoothstep(.46, .40, abs(q.y)) * smoothstep(.012, .035, abs(q.x)) * smoothstep(.012, .035, abs(q.y - .08)) : 0.; return a + pane * (night > .5 ? vec3(.75, .86, 1.) * 1.7 : vec3(2.6)); }
void main() {
  vec2 p = gl_FragCoord.xy; float h = height(p); vec3 col;
  if (h < .02) col = wall(p); else {
    vec2 g = slope(p); vec3 n = normalize(vec3(-g, 1.)); vec3 I = vec3(0., 0., -1.), r; vec2 q; vec3 o; r = vec3(0.); vec3 tot = vec3(0.);
    for (int k = 0; k < 9; k++) { float m = float(k) / 8.; vec3 s = max(vec3(1. - abs(m - .12) * 2.6, 1. - abs(m - .5) * 2.6, 1. - abs(m - .88) * 2.6), 0.); float ior = 1.45 + disp * (m - .5); vec3 x; if (bend(p, I, ior, q, o)) { vec2 w = q + o.xy / -o.z * away(p) * lift; x = wall(clamp(w, vec2(2.), R - 2.)); float far = smoothstep(.5, 1.7, length(o.xy) / -o.z); x = mix(x, sky(vec3(o.xy, .25)) * .86, far * .8); } else x = sky(vec3(-n.xy * .8, .5)) * mix(.74, .95, n.z); r += x * s; tot += s; }
    r /= tot;
    float F = .025 + .975 * pow(1. - n.z, 4.2); vec3 e = sky(reflect(I, n)); col = r * exp(-stain * h) * (1. - F) + e * F * .82; col += max(e - 1.2, 0.) * .32; float a = smoothstep(.02, 2.2, h); col = mix(wall(p), col, a);
  }
  col /= max(1., max(col.r, max(col.g, col.b))); col = pow(clamp(col, 0., 1.), vec3(1. / 2.2)); c = vec4(col + (hash(p + fract(time)) - .5) / 200. * step(max(abs(col.r - 1.), abs(col.b - 1.)) , 1.) * step(.004, abs(1. - min(col.r, min(col.g, col.b)))) * step(.02, max(col.r, max(col.g, col.b))), 1.);
}`
  let g, P, view, fine, held, buf = {}
  const build = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(p, x) } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); const u = {}; return { p, at: (n) => u[n] ??= g.getUniformLocation(p, n) } }
  const start = () => {
    view = document.createElement('canvas'); g = view.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false }); if (!g || !g.getExtension('EXT_color_buffer_float')) { g = null; return } fine = !!g.getExtension('OES_texture_float_linear');
    g.bindVertexArray(g.createVertexArray()); P = { drops: build(V, DROPS), photon: build(PHOTON, DOT), blur: build(V, BLUR), final: build(V, FINAL) }
  }
  const target = (key, w, h, half = 1) => { const W = Math.max(1, w / half | 0), Q = Math.max(1, h / half | 0); let b = buf[key]; if (b && b.w === W && b.h === Q) return b; if (b) { g.deleteTexture(b.t); g.deleteFramebuffer(b.f) } b = buf[key] = { w: W, h: Q, t: g.createTexture(), f: g.createFramebuffer() }; g.bindTexture(g.TEXTURE_2D, b.t); g.texImage2D(g.TEXTURE_2D, 0, key === 'h' && fine ? g.RGBA32F : g.RGBA16F, W, Q, 0, g.RGBA, key === 'h' && fine ? g.FLOAT : g.HALF_FLOAT, null); for (const [a, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, v); g.bindFramebuffer(g.FRAMEBUFFER, b.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, b.t, 0); return b }
  const cast = (draw, w, h, bevel, flat = 0) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); draw(x, w, h); const a = x.getImageData(0, 0, w, h).data, INF = 1e9, d = new Float32Array(w * h)
    for (let i = 0; i < w * h; i++) d[i] = a[i * 4 + 3] > 127 ? INF : 0
    const n = Math.max(w, h), f = new Float32Array(n), v = new Int32Array(n), z = new Float32Array(n + 1)
    const pass = (off, step, len) => { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 0; q < len; q++) f[q] = d[off + q * step]; for (let q = 1; q < len; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r) } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const r = v[k]; d[off + q * step] = (q - r) * (q - r) + f[r] } }
    for (let i = 0; i < w; i++) pass(i, w, h); for (let j = 0; j < h; j++) pass(j * w, 1, w)
    let o = new Float32Array(w * h); for (let i = 0; i < w * h; i++) { const e = Math.min(Math.sqrt(d[i]), bevel) / bevel; o[i] = bevel * Math.sqrt(1 - (1 - e) * (1 - e)) * (1 - flat) }
    for (let s = 0; s < Math.round(bevel * .5) + 4; s++) { const t = new Float32Array(w * h); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i; t[k] = d[k] ? (o[k] * 4 + o[k - 1] + o[k + 1] + o[k - w] + o[k + w]) / 8 : 0 } o = t }
    const r = new Float32Array(w * h); for (let j = 0; j < h; j++) r.set(o.subarray((h - 1 - j) * w, (h - j) * w), j * w); return r
  }
  let wt, ht
  const upload = (t, src, w, h) => { t ||= g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); if (src instanceof Float32Array) g.texImage2D(g.TEXTURE_2D, 0, fine ? g.R32F : g.R16F, w, h, 0, g.RED, g.FLOAT, src); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); for (const [a, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, v); return t }
  const light = (canvas, o) => {
    if (g === undefined) start()
    const s = o.scale ?? Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * s), h = Math.round(canvas.clientHeight * s), x = canvas.getContext('2d'); if (!w || !h) return
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    if (!g) { x.drawImage(o.wall, 0, 0, w, h); return }
    if (view.width < w || view.height < h) { view.width = Math.max(view.width, w); view.height = Math.max(view.height, h) }
    const sd = o.sun ?? [.5, -.62], len = Math.hypot(sd[0], sd[1], 1), L = [sd[0] / len, sd[1] / len, -1 / len], H = target('h', w, h), C = target('c', w, h), A = target('a', w, h), B1 = target('b1', w, h, 4), B2 = target('b2', w, h, 4)
    const use = (p, W = w, Q = h) => { g.useProgram(p.p); g.uniform2f(p.at('R'), W, Q); g.uniform3fv(p.at('L'), L); g.uniform1f(p.at('gap'), (o.gap ?? (o.height ? 60 : 0)) * s); g.uniform1f(p.at('reach'), o.height ? 0 : o.reach ?? 1.05); g.uniform1f(p.at('back'), o.back ?? 1); g.uniform1f(p.at('dapple'), o.dapple ?? 0); g.uniform1f(p.at('time'), o.time ?? 0); g.uniform1f(p.at('disp'), o.disp ?? .15); g.uniform1f(p.at('lift'), o.lift ?? (o.height ? 1 : 2.1)); g.uniform1i(p.at('H'), 0) }
    const bind = (i, t) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t) }, to = (b) => { g.bindFramebuffer(g.FRAMEBUFFER, b ? b.f : null); g.viewport(0, 0, b ? b.w : w, b ? b.h : h) }
    g.disable(g.BLEND); let ho = H.t
    if (o.height) { g.activeTexture(g.TEXTURE0); g.pixelStorei(g.UNPACK_ALIGNMENT, 4); ho = ht = upload(ht, o.height, w, h) }
    else { bind(0, A.t); to(H); use(P.drops); const d = new Float32Array(256), list = o.drops ?? []; list.slice(0, 64).forEach((q, i) => { d[i * 4] = q.x * s; d[i * 4 + 1] = h - q.y * s; d[i * 4 + 2] = q.r * s; d[i * 4 + 3] = q.sag ?? 1.12 }); g.uniform4fv(P.drops.at('D'), d); g.uniform1i(P.drops.at('N'), Math.min(64, list.length)); g.uniform1f(P.drops.at('blend'), (o.blend ?? 6) * s); g.drawArrays(g.TRIANGLES, 0, 3) }
    bind(0, ho); to(C); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); use(P.photon); let bx = [0, 0, w, h]; if (!o.height && o.drops?.length) { let a = w, b = h, c = 0, d = 0; for (const q of o.drops) { const r = q.r * s * 1.05 + 2, X = q.x * s, Y = h - q.y * s; a = Math.min(a, X - r); c = Math.max(c, X + r); b = Math.min(b, Y - r * 1.4); d = Math.max(d, Y + r) } a = Math.max(0, a); b = Math.max(0, b); bx = [a, b, Math.max(1, Math.min(w, c) - a), Math.max(1, Math.min(h, d) - b)] } const den = o.density ?? 1.5, G = [Math.ceil(bx[2] / den), Math.ceil(bx[3] / den)]; g.uniform4fv(P.photon.at('box'), bx); g.uniform1f(P.photon.at('fan'), o.fan ?? (o.height ? .3 : .4)); g.uniform2iv(P.photon.at('G'), G); g.uniform1f(P.photon.at('ps'), 2); g.drawArraysInstanced(g.POINTS, 0, G[0] * G[1], 7); g.disable(g.BLEND)
    const blur = (from, into, dx, dy) => { to(into); use(P.blur, into.w, into.h); bind(1, from.t); g.uniform1i(P.blur.at('A'), 1); g.uniform2f(P.blur.at('dir'), dx, dy); g.drawArrays(g.TRIANGLES, 0, 3) }
    const soft = (o.soft ?? .45) * s; blur(C, A, soft, 0); blur(A, C, 0, soft); blur(C, B1, 1.6, 0); blur(B1, B2, 0, 1.6); blur(B2, B1, 2.6, 0); blur(B1, B2, 0, 2.6)
    to(null); use(P.final); bind(0, ho); g.activeTexture(g.TEXTURE1); if (held !== o.wall || o.fresh) { wt = upload(wt, o.wall, w, h); held = o.wall } else g.bindTexture(g.TEXTURE_2D, wt); bind(2, C.t); bind(3, B2.t); g.uniform1i(P.final.at('W'), 1); g.uniform1i(P.final.at('C'), 2); g.uniform1i(P.final.at('S'), 3); g.uniform3fv(P.final.at('stain'), (o.stain ?? [.0012, .0004, .0005]).map((v) => v / s)); g.uniform4fv(P.final.at('band'), o.band ?? [0, 0, 0, 0]); g.uniform1f(P.final.at('airy'), o.air ?? 0); g.uniform1f(P.final.at('night'), o.night ? 1 : 0); g.uniform1f(P.final.at('sun'), o.strength ?? .36); g.uniform1f(P.final.at('glow'), o.glow ?? .6); g.drawArrays(g.TRIANGLES, 0, 3)
    x.drawImage(view, 0, view.height - h, w, h, 0, 0, w, h)
  }
  return Object.assign(light, { cast, page: (w, h, draw, ground = '#ffffff') => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = ground; x.fillRect(0, 0, w, h); draw?.(x, w, h); return c } })
})();
