// Pathora 3D illustration system.
// One idea in every scene: the route is a wire, the person is the amber bead on it.
// Tek çizici bütün sahneleri çizer ve sonucu görünen 2B tuvallere kopyalar. Scene.jsx bu dosyayı gerektiğinde yükler.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const lerp = (a, b, k) => a + (b - a) * k;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

/* ---------- materials: matte ceramic, one lacquered accent ---------- */
const PAL = {
  light: { base: 0xf6f5f0, base2: 0xcfd6cc, line: 0x182644, deep: 0x1c2c4e, paper: 0xffffff, mark: 0xc3cac6, amber: 0xeb9f0c, teal: 0x1f9384, mute: 0xaeb8b2, shadow: .2 },
  dark: { base: 0x2b3f6b, base2: 0x1f3056, line: 0xf5f2ea, deep: 0x3a5288, paper: 0xf5f2ea, mark: 0xb9c0ca, amber: 0xf3a614, teal: 0x2fae9d, mute: 0x506695, shadow: .42 }
};
const matCache = {};
function mats(tone) {
  if (matCache[tone]) return matCache[tone];
  const p = PAL[tone], m = {};
  for (const k of ['base', 'base2', 'line', 'deep', 'paper', 'mark', 'mute'])
    m[k] = new THREE.MeshStandardMaterial({ color: p[k], roughness: k === 'line' ? .42 : .66, metalness: 0, envMapIntensity: tone === 'light' ? .56 : .72 });
  for (const k of ['amber', 'teal'])
    m[k] = new THREE.MeshPhysicalMaterial({ color: p[k], roughness: .34, clearcoat: .55, clearcoatRoughness: .28, envMapIntensity: .8 });
  m.text = new THREE.MeshStandardMaterial({ color: 0x182644, roughness: .5, envMapIntensity: .5 });
  m.paper.emissive.set(0xffffff); m.paper.emissiveIntensity = tone === 'light' ? .13 : .06;
  m.shadow = new THREE.ShadowMaterial({ opacity: p.shadow, color: tone === 'light' ? 0x14213d : 0x000000 });
  m.beam = new THREE.MeshBasicMaterial({ color: p.amber, transparent: true, opacity: .2, side: THREE.DoubleSide, depthWrite: false });
  return matCache[tone] = m;
}

/* ---------- geometry ---------- */
function crease(g, limit = .7) {
  const p = g.attributes.position, n = p.count, map = new Map(), fn = [], cos = Math.cos(limit);
  const a = V(), b = V(), c = V();
  const key = i => `${Math.round(p.getX(i) * 1e3)},${Math.round(p.getY(i) * 1e3)},${Math.round(p.getZ(i) * 1e3)}`;
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    const f = c.clone().sub(b).cross(a.clone().sub(b)), len = f.length();
    fn.push(f); f.unit = len ? f.clone().divideScalar(len) : V(0, 1, 0);
    for (let j = 0; j < 3; j++) { const k = key(i + j); map.has(k) ? map.get(k).push(f) : map.set(k, [f]); }
  }
  const out = new Float32Array(n * 3), s = V();
  for (let i = 0; i < n; i++) {
    const f = fn[(i / 3) | 0]; s.set(0, 0, 0);
    for (const o of map.get(key(i))) if (o.unit.dot(f.unit) > cos) s.add(o);
    s.normalize(); out.set([s.x, s.y, s.z], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}
// standing plate, centred on the origin, facing +z
function plate(w, h, t, r = .2, b = .05) {
  b = Math.min(b, t / 2.2); r = Math.min(r, w / 2 - .001, h / 2 - .001);
  const x = w / 2 - b, y = h / 2 - b, q = Math.max(.02, r - b), n = 9, pts = [];
  [[x - q, -y + q, -PI / 2], [x - q, y - q, 0], [-x + q, y - q, PI / 2], [-x + q, -y + q, PI]].forEach(([cx, cy, a0]) => { for (let i = 0; i <= n; i++) { const a = a0 + i / n * PI / 2, v = new THREE.Vector2(cx + Math.cos(a) * q, cy + Math.sin(a) * q), l = pts[pts.length - 1]; if (!l || l.distanceTo(v) > 1e-3) pts.push(v); } });
  const s = new THREE.Shape(pts);
  const g = new THREE.ExtrudeGeometry(s, { depth: t - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4 });
  g.translate(0, 0, -(t - 2 * b) / 2);
  return crease(g);
}
// lying slab, its top at y = 0
const slab = (w, d, h, r = .5, b = .09) => plate(w, d, h, r, b).rotateX(-PI / 2).translate(0, -h / 2, 0);

function mesh(g, m, x = 0, y = 0, z = 0, o = {}) {
  const e = new THREE.Mesh(g, m); e.position.set(x, y, z);
  e.castShadow = o.cast !== false; e.receiveShadow = o.receive !== false; return e;
}
const ball = (r, m, x, y, z) => mesh(new THREE.SphereGeometry(r, 40, 28), m, x, y, z);
const torus = (r, t, m, arc = PI * 2) => mesh(new THREE.TorusGeometry(r, t, 24, 96, arc), m);
function wire(pts, r, m, o = {}) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); c.arcLengthDivisions = 800;
  const segs = o.segs || 220, g = new THREE.Group();
  const body = mesh(new THREE.TubeGeometry(c, segs, r, 18), m); g.add(body);
  const cap = o.caps === false ? [] : [ball(r, m, ...c.getPoint(0).toArray()), ball(r, m, ...c.getPoint(1).toArray())];
  g.add(...cap);
  g.curve = c; g.body = body;
  g.reveal = u => { body.geometry.setDrawRange(0, Math.round(clamp(u) * segs) * 18 * 6); if (cap[1]) cap[1].visible = u > .995; };
  return g;
}
// Arcs from landing to landing, high enough to clear the edge of the next platform. Landing i sits at t = i / (points - 1).
function hops(land, height, steps = 14) {
  const pts = [land[0]];
  for (let i = 1; i < land.length; i++) {
    const a = land[i - 1], c = land[i], h = height(a, c, i);
    for (let k = 1; k <= steps; k++) { const q = k / steps; pts.push(V(lerp(a.x, c.x, q), lerp(a.y, c.y, q) + 4 * h * q * (1 - q), lerp(a.z, c.z, q))); }
  }
  return pts;
}
const tick = (s, m) => wire([V(-.34 * s, 0, 0), V(-.1 * s, -.24 * s, 0), V(.36 * s, .28 * s, 0)], .075 * s, m, { segs: 24 });
const bead = (r, m) => { const g = new THREE.Group(); g.add(ball(r, m, 0, 0, 0)); return g; };

function doc(w, h, M, o = {}) {
  const g = new THREE.Group(); g.add(mesh(plate(w, h, .16, .16, .04), M.paper));
  const f = .1, L = (lw, y, m = M.mark, x0 = -w * .38, lh = h * .026) => { const e = mesh(plate(lw, lh, .05, lh / 2, .012), m, x0 + lw / 2, y, f, { cast: false }); g.add(e); return e; };
  L(w * .44, h * .38, M.text, -w * .38, h * .05); L(w * .28, h * .31, M.amber);
  if (!o.lite) g.add(mesh(new THREE.CylinderGeometry(w * .1, w * .1, .06, 40).rotateX(PI / 2), M.teal, w * .27, h * .35, f, { cast: false }));
  const rows = o.rows || 6;
  for (let i = 0; i < rows; i++) L(w * [.74, .66, .72, .5, .7, .58][i % 6], h * (.2 - i * .105));
  return g;
}
function jobcard(w, h, M, m = M.paper) {
  const g = new THREE.Group(); g.add(mesh(plate(w, h, .18, .2, .05), m));
  const f = .11, dark = m === M.deep || m === M.line;
  g.add(mesh(plate(h * .32, h * .32, .08, .09, .02), M.amber, -w / 2 + h * .32, h * .2, f, { cast: false }));
  const L = (lw, x, y, mm) => g.add(mesh(plate(lw, h * .075, .05, h * .037, .012), mm, x + lw / 2, y, f, { cast: false }));
  L(w * .44, -w / 2 + h * .62, h * .27, dark ? M.paper : M.text); L(w * .28, -w / 2 + h * .62, h * .11, M.mark);
  L(w * .24, -w / 2 + h * .16, -h * .28, M.teal); L(w * .2, -w / 2 + h * .16 + w * .28, -h * .28, M.mark);
  return g;
}

/* ---------- the scenes ---------- */
const S = {};

// The route climbs three platforms and becomes the P of the logo.
S.hero = (M, port) => {
  const g = new THREE.Group(), X = 3.1, Y = .9;
  const plats = [[-8.6, -2.35, 3.1, 5, 3.9], [-2.9, -.95, 2.6, 5, 3.9], [3.7, .45, .5, 5.6, 4.4]];
  plats.forEach(([x, y, z, w, d], i) => {
    g.add(mesh(slab(w, d, .62, .7), M.base, x, y, z));
    g.add(mesh(slab(w - .9, d - .9, 1.1, .6), M.base2, x, y - .62, z));
  });
  const pts = [V(-10.3, -1.9, 4), V(-9, -1.92, 4.1), V(-7.4, -1.9, 3.5), V(-6, -1.5, 3), V(-4.8, -.62, 3.3), V(-3.2, -.5, 3.7), V(-1.4, -.45, 3.1), V(0, 0, 2.2), V(1.3, .75, 1.5), V(2.3, .92, .9), V(2.95, 1.05, .35), V(X, 1.65, .04), V(X, 2.6, 0), V(X, 4, 0), V(X, 5.5, 0), V(X, 6.7, 0), V(X + .16, 7.3, 0), V(X + .75, 7.52, 0), V(X + 1.6, 7.52, 0)];
  for (let i = 1; i < 9; i++) { const a = PI / 2 - i * PI / 9; pts.push(V(X + 1.75 + Math.cos(a) * 1.62, 5.9 + Math.sin(a) * 1.62, 0)); }
  pts.push(V(X + 1.6, 4.28, 0), V(X + .95, 4.28, 0));
  const w = wire(pts, .37, M.line, { segs: 420 }); g.add(w);
  const b = bead(.68, M.amber); g.add(b);
  const ring = torus(.92, .24, M.teal); ring.rotation.x = PI / 2; ring.position.set(X, .78, 0); g.add(ring);
  const cv = doc(1.9, 2.5, M, { lite: true, rows: 5 }); cv.position.set(-9.1, -1.05, 1.9); cv.rotation.set(-.12, .32, 0); g.add(cv);
  const bars = [.8, 1.35, 2].map((h, i) => { const e = mesh(plate(.62, h, .62, .2, .08), [M.mute, M.paper, M.teal][i], -3.9 + i * .92, -.95 + h / 2, 1.6); g.add(e); return e; });
  const jc = jobcard(2.7, 1.6, M); jc.position.set(8.35, 3.1, 1.2); jc.rotation.set(-.05, -.42, .02); g.add(jc);
  const jb = jobcard(2.1, 1.25, M); jb.position.set(8.9, 5.35, -.9); jb.rotation.set(0, -.5, -.03); g.add(jb);
  const ok = new THREE.Group(); ok.add(mesh(new THREE.CylinderGeometry(.42, .42, .18, 40).rotateX(PI / 2), M.teal)); const tk = tick(.62, M.paper); tk.position.z = .14; ok.add(tk); ok.position.set(1.35, .8, .14); jc.add(ok);
  let t0 = null;
  return {
    group: g, floor: -4.6, dir: V(-.2, .27, 1), pins: [() => V(-8.2, -3.3, 5), () => V(-2.6, -1.95, 4.6), () => V(4.2, -.6, 2.8), () => V(8.35, 2.0, 1.4), () => V(8.9, 6.35, -.7), () => V(1.9, 7.9, 0)],
    view: a => port || a < 1.25 ? { t: V(-.5, 2, 1), w: 23, h: 14 } : { t: V(-2.7, 2.3, 1), w: 26, h: 13.6 },
    update(t) {
      if (t0 === null) t0 = t;
      const T = 11, H = 6, c = still.matches ? 99 : (t - t0) % (T + H), u = clamp(c / T);
      w.curve.getPointAt(ease(u), b.position);
      const s = c < .5 ? c / .5 : c > T + H - .4 ? (T + H - c) / .4 : 1; b.scale.setScalar(still.matches ? 1 : Math.max(.001, s));
      jc.position.y = 3.1 + Math.sin(t * .9) * .1; jb.position.y = 5.35 + Math.sin(t * .75 + 2) * .12;
      cv.position.y = -1.02 + Math.sin(t * .8 + 1) * .05;
      ring.scale.setScalar(1 + .05 * Math.sin(t * 1.6));
    }, rest(t) { w.curve.getPointAt(1, b.position); b.scale.setScalar(1); t0 = null; }
  };
};

// Floating steps, one per stop. The bead hops from step to step and leaves its arcs behind;
// the last leap goes through the ring. Arcs clear every step edge, whatever the number of steps.
// set({ at: 2, done: [1, 1, 0, 1, 1, 0] })
S.stairs = (M, port, n) => {
  const g = new THREE.Group(), N = n || 6, steps = [], W = 13.4 / N, rise = 5.4 / N, top = i => i * rise, R = .15;
  const land = [], pr = Math.min(.36, W * .17);
  for (let i = 0; i < N; i++) {
    const x = i * W, o = new THREE.Group(); o.position.set(x, top(i), 0);
    o.col = mesh(slab(W - .14, 3, .5, .3, .07), M.base); o.low = mesh(slab(W - .56, 2.4, .74, .24, .06), M.base2, 0, -.5, 0);
    o.cap = mesh(slab(Math.min(1.5, W - .5), .95, .12, .2, .04), M.base2, 0, .08, .78); o.k = tick(.74, M.text); o.k.rotation.x = -PI / 2; o.k.position.set(0, .15, .78);
    o.pad = mesh(new THREE.CylinderGeometry(pr, pr, .09, 40), M.mute, 0, .045, -.55); o.add(o.col, o.low, o.cap, o.k, o.pad); g.add(o); land.push(V(x, top(i) + R + .1, -.55)); steps.push(o);
  }
  const e = V((N - 1) * W + Math.min(2.2, W * .5 + .75), top(N - 1) + 1.6, -.55); land.push(e);
  const pts = hops(land, (a, c, i) => i === land.length - 1 ? .5 : (c.y - a.y) / 2 + .62);
  const rail = wire(pts, .075, M.mute, { segs: 520 }), done = wire(pts, R, M.line, { segs: 520 }); g.add(rail, done);
  const ring = torus(.9, .19, M.teal); ring.position.copy(e); ring.rotation.y = 1; g.add(ring);
  const b = bead(.6, M.amber); g.add(b);
  g.position.set((W / 2 - e.x - .3) / 2, -.02 - (e.y + .1) / 2, 0);
  const at = i => clamp(i / N);
  let u = null, st = { at: 0, done: [] }, p = V();
  return {
    group: g, floor: -4.7, dir: V(-.42, .5, 1), view: a => a < 1.2 ? { t: V(-.1, -.2, 0), w: 17, h: 11.4 } : { t: V(-.1, -.3, 0), w: 17, h: 11.2 },
    set(s) { st = s; steps.forEach((o, i) => { o.k.visible = !!s.done[i]; o.cap.material = s.done[i] ? M.paper : i === s.at ? M.amber : M.base2; o.col.material = i === s.at ? M.deep : M.base; o.pad.material = i < s.at ? M.line : M.mute; }); },
    update(t, dt) {
      const goal = at(st.at); u = u === null || still.matches ? goal : lerp(u, goal, 1 - Math.exp(-dt * 2.4));
      rail.curve.getPoint(clamp(u), p); b.position.copy(p); b.position.y += (st.at >= N ? 0 : .4) + (still.matches ? 0 : Math.abs(Math.sin(t * 1.5)) * .16);
      done.reveal(invert(rail.curve, u)); done.visible = u > .004; ring.rotation.y = 1 + Math.sin(t * .6) * .12;
      if (!still.matches) steps.forEach((o, i) => { o.position.y = top(i) + Math.sin(t * .8 + i * .55) * .035; });
    }
  };
};
// t parameter -> arc length share (TubeGeometry is laid out by arc length)
function invert(c, t) {
  const L = c.getLengths(), n = L.length - 1, i = clamp(t) * n, a = Math.floor(i), b = Math.min(n, a + 1);
  return lerp(L[a], L[b], i - a) / L[n];
}

// 5 to 8 weeks and the goal. Platforms are pickable; the page puts real buttons on them.
// set({ n: 5, at: 1, sel: 1, pegs: [[1, 1], [1, 0], ...] })
S.road = (M, port, n) => {
  const g = new THREE.Group(), N = (n || 5) + 1, SP = 19 / (N - 1);
  const P = port
    ? [...Array(N)].map((_, i) => V(i % 2 ? 1.75 : -1.75, (i * .72 - 1.6) * 5 / (N - 1), (6.2 - i * 2.75 * 5 / (N - 1))))
    : [...Array(N)].map((_, i) => V(-9.6 + i * SP, -1.7 + 4.2 * Math.pow(i / (N - 1), 1.15), i === N - 1 ? -.7 : i % 2 ? -1.2 : 1.7));
  const nodes = P.map((p, i) => {
    const n = new THREE.Group(), last = i === N - 1, w = last ? 3.3 : port ? Math.min(2.75, 13.75 / (N - 1)) : Math.min(2.75, SP * .76); n.position.copy(p);
    n.top = mesh(slab(w, w, .5, .62), M.base); n.low = mesh(slab(w - .7, w - .7, .8, .5), M.base2, 0, -.5, 0); n.add(n.top, n.low);
    n.pegs = last ? [] : [-.45, .45].map(x => { const e = mesh(new THREE.CylinderGeometry(.25, .25, .3, 32), M.base2, x, .15, w * .3); n.add(e); return e; });
    n.top.userData.i = n.low.userData.i = i; n.y0 = p.y; g.add(n); return n;
  });
  const end = nodes[N - 1], E = P[N - 1];
  const land = P.map((p, i) => V(p.x - (i === N - 1 ? .53 : 0), p.y + .27, p.z - (i === N - 1 ? 0 : .25)));
  const pts = hops(land, (a, c) => Math.abs(c.y - a.y) / 2 + (port ? .75 : .95));
  const rail = wire(pts, .1, M.mute, { segs: 520 }), done = wire(pts, .18, M.line, { segs: 520 }); g.add(rail, done);
  // the goal: a small P, the logo
  const s = .44, q = [[0, .1], [0, 2], [0, 4.6], [.12, 5.3], [.7, 5.6], [1.7, 5.6], [2.9, 5.1], [3.3, 4], [2.9, 2.9], [1.7, 2.4], [1, 2.4]].map(([x, y]) => V(E.x + (x - 1.2) * s, E.y + .5 + y * s, E.z));
  g.add(wire(q, .2, M.line, { segs: 160 })); const ring = torus(.42, .12, M.teal); ring.rotation.x = PI / 2; ring.position.set(E.x - 1.2 * s, E.y + .45, E.z); g.add(ring);
  g.add(ball(.3, M.amber, E.x + (1 - 1.2) * s, E.y + .5 + 2.4 * s, E.z));
  const b = bead(.46, M.amber), tip = ball(.18, M.line, 0, 0, 0); g.add(b, tip);
  // The bead goes to the week that is open; the dark trail keeps showing the progress.
  let st = { at: 0, sel: -1, pegs: [], first: true }, picked = false, u = null, way = null, p = V(), hover = -1;
  const base = port ? V(0, -.35, -.5) : V(0, .42, .2), T = base.clone();
  return {
    group: g, floor: port ? -4 : -4.2, dir: port ? V(.0, .95, 1) : V(-.12, .62, 1), pins: P.map((p, i) => () => V(p.x, nodes[i].position.y - (port ? .2 : 1), p.z + (port ? 1.7 : 1.75))), picks: nodes.flatMap(n => [n.top, n.low]),
    view: () => port ? { t: T, w: 7.8, h: 18.8 } : { t: T, w: 25.5, h: 13.4 },
    set(s) {
      if (!st.first && s.sel !== st.sel) picked = true; if (s.at !== st.at) picked = false;
      st = s; nodes.forEach((n, i) => {
        const full = i < s.at, now = i === s.at; n.top.material = i === s.sel ? M.deep : full ? M.paper : M.base;
        n.pegs.forEach((e, j) => { const l = s.pegs[i] || [], d = l[j]; e.visible = j < l.length; e.position.x = l.length < 2 ? 0 : (j ? .45 : -.45); e.material = d ? M.teal : now ? M.amber : M.base2; e.position.y = d ? .1 : .17; });
      });
    },
    hover(i) { hover = i; },
    update(t, dt) {
      const goal = clamp(st.at / (N - 1)), open = st.sel < 0 || (st.at >= N - 1 && !picked) ? goal : clamp(st.sel / (N - 1)), k = 1 - Math.exp(-dt * 2.2);
      u = u === null || still.matches ? goal : lerp(u, goal, k); way = way === null || still.matches ? open : lerp(way, open, k);
      rail.curve.getPoint(u, tip.position); rail.curve.getPoint(way, p); b.position.copy(p); b.position.y += .2 + (still.matches ? 0 : Math.abs(Math.sin(t * 1.5)) * .16);
      done.reveal(invert(rail.curve, u)); done.visible = tip.visible = u > .004;
      nodes.forEach((n, i) => { const y = n.y0 + (i === st.sel ? .16 : i === hover ? .1 : 0) + (still.matches ? 0 : Math.sin(t * .7 + i) * .035); n.position.y = lerp(n.position.y, y, 1 - Math.exp(-dt * 8)); });
      const want = base.clone(); if (!port) want.x += clamp(P[clamp(st.sel, 0, N - 1)].x * .1, -1.2, 1.2); T.lerp(want, 1 - Math.exp(-dt * 3));
    }
  };
};

// Profile on the left, openings on the right, one wire per shared skill. Teal = matched, amber = still missing.
// set({ links: [1, 1, 1, 0] })  one entry per skill the opening lists, at most four; there is no score in this scene
S.match = M => {
  const g = new THREE.Group(), R = [1.35, .45, -.45, -1.35];
  const me = new THREE.Group(); me.add(mesh(plate(3.3, 4.5, .3, .36, .08), M.deep));
  me.add(mesh(new THREE.SphereGeometry(.5, 40, 24).scale(1, 1, .4), M.amber, -.72, 1.25, .2), mesh(plate(1.3, .22, .06, .11, .015), M.paper, .55, 1.42, .18), mesh(plate(.85, .16, .06, .08, .015), M.mark, .33, 1.08, .18));
  for (let i = 0; i < 4; i++) me.add(mesh(plate(2.1 - i % 2 * .5, .18, .06, .09, .015), M.mark, -.2 - i % 2 * .25, .3 - i * .55, .18));
  me.position.set(-4.7, 0, 0); me.rotation.y = .3; g.add(me);
  const back = [[4.9, 2.1, -2.6, -.34], [6, -1.35, -1.9, -.44]].map(([x, y, z, r]) => { const c = jobcard(3.4, 2, M); c.position.set(x, y, z); c.rotation.y = r; g.add(c); return c; });
  const c = new THREE.Group(); c.add(mesh(plate(4, 4.1, .28, .32, .08), M.paper)); const hd = jobcard(3.3, 1.45, M); hd.children[0].visible = false; hd.position.set(.1, 1, .06); c.add(hd);
  c.position.set(3, -.25, 1.1); c.rotation.y = -.3; g.add(c);
  const chips = R.map((_, i) => { const e = mesh(plate(1.5, .4, .1, .16, .03), M.mark, i % 2 ? .86 : -.86, i < 2 ? -.42 : -1.12, .2, { cast: false }); c.add(e); return e; });
  const links = R.map((y, i) => {
    const a = V(-3.15, y, .42), z = V(1.14, y * .78 - .25, 1.62), m = V(-1, y * 1.12 + .1, 1.5 - i * .16);
    const on = wire([a, V(-2.2, y * 1.05, .9), m, V(.2, y * .85 - .2, 1.8), z], .1, M.teal, { segs: 90 }), off = wire([a, V(-2.75, y, .62)], .1, M.mute, { segs: 12 });
    const p0 = ball(.2, M.teal, ...a.toArray()), p1 = ball(.2, M.teal, ...z.toArray()); g.add(on, off, p0, p1); return { on, off, p0, p1, u: 0 };
  });
  const b = bead(.27, M.amber); g.add(b);
  let st = { links: [1, 1, 1, 0] }, p = V();
  return {
    group: g, floor: -3.6, dir: V(-.05, .24, 1), view: () => ({ t: V(.6, -.05, 0), w: 15.4, h: 8.2 }),
    set(s) { st = s; links.forEach((l, i) => { const o = s.links[i]; l.has = o !== undefined; l.yes = !!o; l.p1.material = o ? M.teal : M.amber; l.p1.visible = l.has; l.p0.material = o ? M.teal : M.mute; chips[i].visible = l.has; chips[i].material = o ? M.teal : M.amber; }); },
    update(t, dt) {
      const k = still.matches ? 1 : 1 - Math.exp(-dt * 3.2);
      links.forEach(l => { l.u = lerp(l.u, l.yes ? 1 : 0, k); l.on.reveal(l.u); l.on.visible = l.u > .02; l.off.visible = l.u < .3; });
      const live = links.filter(l => l.u > .9); b.visible = live.length > 0;
      if (live.length) { const n = still.matches ? .5 : t / 2.6, l = live[Math.floor(n) % live.length]; l.on.curve.getPointAt(ease(still.matches ? .5 : n % 1), p); b.position.copy(p); }
      if (!still.matches) { c.position.y = -.25 + Math.sin(t * .8) * .05; back.forEach((e, i) => e.position.y = [2.1, -1.35][i] + Math.sin(t * .7 + i * 2) * .1); }
    }
  };
};

// The CV as an object: read section by section, with findings pinned beside it.
S.cv = M => {
  const g = new THREE.Group(), W = 5.2, H = 7;
  for (let i = 2; i > 0; i--) { const e = mesh(plate(W, H, .16, .24, .04), i === 2 ? M.base2 : M.base, i * .22, -i * .16, -i * .42); e.rotation.z = -i * .025; g.add(e); }
  g.add(mesh(plate(W, H, .22, .24, .05), M.paper));
  const f = .14, bar = (w, h, x, y, m) => { const e = mesh(plate(w, h, .07, h / 2, .018), m, x + w / 2 - W * .4, y, f, { cast: false }); g.add(e); return e; };
  bar(2.3, .36, 0, 2.75, M.text); bar(1.4, .2, 0, 2.28, M.amber); g.add(mesh(new THREE.CylinderGeometry(.48, .48, .1, 48).rotateX(PI / 2), M.teal, 1.55, 2.55, f, { cast: false }));
  const sec = [1.35, -.35, -2.05].map((y, i) => { const pad = mesh(plate(W - .56, 1.46, .05, .18, .015), M.paper, 0, y - .1, .12, { cast: false }); g.add(pad); bar(1.2, .2, 0, y + .35, M.text); [3.9, 3.4, 2.6].forEach((w, j) => bar(w - i * .2, .13, 0, y + .02 - j * .28, M.mark)); return { pad, y }; });
  const pts = [V(3.7, 2.9, .5), V(3.7, 1.2, .55), V(3.7, -.4, .5), V(3.7, -2.1, .55), V(3.7, -3.1, .5)]; g.add(wire(pts, .1, M.line, { segs: 60 }));
  const pins = [[1.2, 'teal'], [-.4, 'amber'], [-2.1, 'amber']].map(([y, m]) => { const e = ball(.33, M[m], 3.7, y, .52); g.add(e); const l = wire([V(2.45, y, .16), V(3.4, y, .5)], .055, M.mute, { segs: 12 }); g.add(l); return e; });
  const beam = new THREE.Group(); beam.add(mesh(plate(W + .9, .11, .11, .05, .03), M.amber, 0, 0, 0)); const sheet = mesh(new THREE.PlaneGeometry(W - .1, .9), M.beam, 0, .5, -.06, { cast: false, receive: false }); beam.add(sheet); beam.position.z = .42; g.add(beam);
  g.rotation.set(-.06, -.34, .01);
  let st = {}, k = 0;
  return {
    group: g, floor: -4.3, dir: V(.06, .13, 1), view: () => ({ t: V(.5, -.15, 0), w: 9.8, h: 8.9 }),
    set(s) { st = s; },
    update(t, dt) {
      const sp = st.scan ? 2.6 : .62, y = still.matches ? .2 : Math.cos(t * sp) * 3.1; beam.position.y = y; const up = Math.sin(t * sp) > 0 ? 1 : -1; sheet.position.y = up * .5; sheet.visible = Math.abs(y + up * .95) < 3.5;
      sec.forEach((s, i) => { const on = st.hot === i || Math.abs(s.y - y) < .75; s.pad.position.z = lerp(s.pad.position.z, on ? .155 : .1, 1 - Math.exp(-dt * 8)); });
      pins.forEach((p, i) => { const s = st.hot === i ? 1.35 : 1 + .05 * Math.sin(t * 1.6 + i); p.scale.setScalar(lerp(p.scale.x, s, .2)); });
      if (!still.matches) g.position.y = Math.sin(t * .8) * .06;
    }
  };
};

// Interview practice: three rings on one pivot, so no part can touch another; the amber bead is the person.
function createInterview(THREE, M) {
  const group = new THREE.Group();
  const rig = new THREE.Group();
  group.add(rig);
  const V = THREE.Vector3, pi = Math.PI;
  function add(parent, geometry, material, x=0,y=0,z=0) {
    const part = new THREE.Mesh(geometry,material);
    part.position.set(x,y,z);
    part.castShadow=part.receiveShadow=true;
    parent.add(part);
    return part;
  }
  function outline(w,h,r) {
    const s=new THREE.Shape(), a=w/2,b=h/2;
    s.moveTo(-a+r,-b);
    s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);
    s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);
    s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);
    s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);
    return s;
  }
  function ceramic(w,h,r,d,e){
    const g=new THREE.ExtrudeGeometry(outline(w-2*e,h-2*e,r-e),
      {depth:d-2*e,bevelThickness:e,bevelSize:e,bevelSegments:8,curveSegments:12,steps:1});
    // Average normals on the continuous glazed bevel.
    const pos=g.attributes.position,norm=g.attributes.normal,shared=new Map(),ns=[];
    for(let i=0;i<pos.count;i++){
      const key=[pos.getX(i),pos.getY(i),pos.getZ(i)].map(x=>Math.round(x*10000)).join('/');
      if(!shared.has(key))shared.set(key,new V());
      ns.push(shared.get(key).add(new V().fromBufferAttribute(norm,i)));
    }
    shared.forEach(n=>n.normalize());
    ns.forEach((n,i)=>norm.setXYZ(i,n.x,n.y,n.z));
    return g.translate(0,0,e-d/2);
  }
  const base=add(group,ceramic(2.34,1.73,.52,.36,.105),M.base,0,-3.37,0);
  base.rotation.x=-pi/2;
  const center=.095, outer=2.55, thick=.305;
  rig.position.y=center;
  const stemHeight=center-outer-thick+3.19;
  add(group,new THREE.CylinderGeometry(.155,.265,stemHeight,48),M.deep,0,-3.19+stemHeight/2,0);
  // All ring rotations preserve distance to the same pivot.
  // Radial envelopes: [2.245,2.855], [1.607,2.113], [1.087,1.303].
  add(rig,new THREE.TorusGeometry(outer,thick,32,128),M.line);
  const hinge=new THREE.Group();
  rig.add(hinge);
  hinge.rotation.z=.063;
  const middle=add(hinge,new THREE.TorusGeometry(1.86,.253,32,128),M.paper);
  const inner=add(hinge,new THREE.TorusGeometry(1.195,.108,24,112),M.teal);
  const hero=add(rig,new THREE.SphereGeometry(.827,64,44),M.amber);
  // Rounded pivots stay in the annular gap, even at full tilt.
  for(const side of [-1,1]){
    const pin=add(hinge,new THREE.CylinderGeometry(.098,.098,.126,32),M.teal,side*2.178,0,0);
    pin.rotation.z=pi/2;
  }
  let target=0,energy=0,phase=0,mx=0,my=0,still=false;
  function pose(p,k,x,y){
    const a=Math.sin(p),b=Math.sin(2*p),c=Math.sin(3*p);
    rig.rotation.y=.235+(.12+.105*k)*a+.095*x;
    middle.rotation.x= .315+(.19+.135*k)*b+.085*y;
    inner.rotation.set(-.91+(.245+.185*k)*c+.095*y,
                       (.26+.14*k)*a-.09*x,0,'YXZ');
    // A quiet double pulse, stronger during evaluation. Radius always < .90.
    hero.scale.setScalar(1+(.016+.043*k)*(.68*b+.32*Math.sin(5*p)));
  }
  pose(0,0,0,0);
  return {
    group,
    floor:-3.55,
    dir:new THREE.Vector3(-.18,.2,1),
    view:()=>({t:new THREE.Vector3(0,-.3,0),w:7.4,h:7.2}),
    set(state){target=state.think?1:0},
    update(t,dt,ptr,reduced){
      if(reduced){
        if(!still){phase=mx=my=energy=0;pose(0,0,0,0)}
        still=true;return;
      }
      still=false;
      const d=Math.min(.1,Math.max(0,dt)),smooth=1-Math.exp(-5*d);
      energy+=(target-energy)*(1-Math.exp(-3.6*d));
      mx+=((ptr?.x||0)-mx)*smooth;
      my+=((ptr?.y||0)-my)*smooth;
      phase=(phase+d*(.57+.67*energy))%(2*pi);
      pose(phase,energy,mx,my);
    }
  };
}
S.compass = M => {
  const o = createInterview(THREE, M), at = { x: 0, y: 0 };
  return { ...o, update(t, dt, ptr) { at.x = ptr.x; at.y = -ptr.y; o.update(t, dt, at, still.matches); } };
};

/* ---------- employer scenes: the people are the beads ---------- */

// Four stages of hiring on the way up. Every bead is a real candidate: amber waits for an answer, teal has an offer.
// set({ counts: [3, 2, 1, 0] })  at most nine beads stand on a stage; the page writes the exact number
S.hire = M => {
  const g = new THREE.Group(), N = 4, SP = 4.35, rise = 1.25, R = .43, land = [];
  const spots = [[0, .85], [-1, .85], [1, .85], [0, -.1], [-1, -.1], [1, -.1], [-.5, -1], [.5, -1], [1.35, -1]];
  const nodes = [...Array(N)].map((_, i) => {
    const o = new THREE.Group(), y = i * rise; o.position.set(i * SP, y, 0); o.y0 = y;
    o.top = mesh(slab(3.7, 3.5, .5, .62), M.base); o.low = mesh(slab(3, 2.8, .85, .5), M.base2, 0, -.5, 0); o.add(o.top, o.low);
    o.top.userData.i = o.low.userData.i = i;
    o.people = spots.map(([x, z]) => { const e = ball(R, i === 0 ? M.amber : i === N - 1 ? M.teal : M.paper, x, R, z); e.scale.setScalar(.001); o.add(e); return e; });
    g.add(o); land.push(V(i * SP + (i ? -1.45 : 1.45), y + .12, -1.35)); return o;
  });
  // One arc from the back of each stage to the back of the next.
  const arcs = nodes.slice(1).map((_, i) => { const a = V(i * SP + 1.35, i * rise + .1, -1.3), c = V((i + 1) * SP - 1.35, (i + 1) * rise + .1, -1.3); const w = wire(hops([a, c], () => 1.15), .11, M.line, { segs: 60 }); g.add(w); return w; });
  const end = V(3 * SP + 3.5, 3 * rise + 1.7, -1.1), last = wire(hops([V(3 * SP + 1.35, 3 * rise + .1, -1.3), end], () => .55), .11, M.line, { segs: 60 }); g.add(last);
  const ring = torus(.85, .19, M.teal); ring.position.copy(end); ring.rotation.y = 1; g.add(ring);
  const runner = bead(.2, M.amber); g.add(runner);
  g.position.set(-1.5 * SP - .9, -2.3, 0);
  let st = { counts: [0, 0, 0, 0] }, hover = -1, p = V();
  return {
    group: g, floor: -5, dir: V(-.26, .46, 1), view: a => a < 1.35 ? { t: V(0, -.1, 0), w: 21, h: 10.5 } : { t: V(0, 0, 0), w: 21.5, h: 11.2 },
    pins: [...nodes, null].map((n) => () => n ? V(n.position.x, n.y0, 2) : end), picks: nodes.flatMap(n => [n.top, n.low]),
    set(s) { st = s; nodes.forEach((n, i) => { n.top.material = i === 0 && s.counts[0] ? M.deep : M.base; }); },
    hover(i) { hover = i; },
    update(t, dt) {
      const k = still.matches ? 1 : 1 - Math.exp(-dt * 6);
      nodes.forEach((n, i) => {
        n.position.y = lerp(n.position.y, n.y0 + (i === hover ? .16 : 0) + (still.matches ? 0 : Math.sin(t * .8 + i * .6) * .04), still.matches ? 1 : .2);
        n.people.forEach((e, j) => { const on = j < st.counts[i], v = lerp(e.scale.x, on ? 1 : .001, k); e.scale.setScalar(v); e.visible = v > .02; e.position.y = R + (i === 0 && !still.matches ? Math.pow(Math.abs(Math.sin(t * 1.7 - j * .45)), 1.4) * .3 : 0); });
      });
      const all = [...arcs, last], u = still.matches ? .5 : (t / 1.5) % (all.length + 1.2), i = Math.floor(u);
      runner.visible = i < all.length; if (runner.visible) { all[i].curve.getPoint(ease(u - i), p); runner.position.copy(p); runner.position.y += .16; }
    }
  };
};

// What a CV is scored on: one block per criterion, its height is its points. The ring sits at 100 and turns teal when the blocks fill it exactly.
// set({ w: [30, 25, 25, 20] })
S.tower = M => {
  const g = new THREE.Group(), H = 6, tones = [M.deep, M.teal, M.amber, M.paper, M.line, M.mute, M.mark, M.base2];
  g.add(mesh(slab(5.4, 5.4, .5, .8), M.base, 0, 0, 0), mesh(slab(4.5, 4.5, .6, .7), M.base2, 0, -.5, 0), mesh(new THREE.CylinderGeometry(.14, .14, H + 1.5, 32), M.mute, 0, (H + 1.5) / 2, 0), ball(.24, M.line, 0, H + 1.5, 0));
  const blocks = tones.map((m, i) => { const e = mesh(slab(3.3, 3.3, 1, .55, .07), m); e.rotation.y = i * .1; e.h = 0; g.add(e); return e; });
  const ring = torus(2.75, .15, M.amber); ring.rotation.x = PI / 2; ring.position.y = H; g.add(ring);
  g.position.y = -3.1; let st = { w: [] };
  return {
    group: g, floor: -4.4, dir: V(-.3, .34, 1), view: () => ({ t: V(0, .1, 0), w: 9.8, h: 10.9 }),
    set(s) { st = s; ring.material = Math.round(s.w.reduce((a, b) => a + b, 0)) === 100 ? M.teal : M.amber; },
    update(t, dt) {
      const k = still.matches ? 1 : 1 - Math.exp(-dt * 7), sum = st.w.reduce((a, b) => a + b, 0), fit = sum > 122 ? 122 / sum : 1; let y = 0;
      blocks.forEach((e, i) => { e.h = lerp(e.h, i < st.w.length ? Math.max(.6, st.w[i]) * fit * H / 100 : 0, k); e.visible = e.h > .03; if (!e.visible) return; y += e.h; e.scale.y = Math.max(.03, e.h - .05); e.position.y = y; });
      if (!still.matches) { ring.position.y = H + Math.sin(t * 1.1) * .05; g.rotation.y = Math.sin(t * .35) * .16; }
    }
  };
};

// The company as a building: one floor per detail that is filled in, bare posts for what is missing. The roof ring is the approval.
// set({ done: 4, total: 5, ok: 1 })  ok: 1 approved, 0 in review, -1 not approved
S.office = M => {
  const g = new THREE.Group(), F = 1.12, W = 4.6, D = 3.5, T = 5;
  g.add(mesh(slab(9.4, 6.6, .5, .9), M.base, .3, 0, .4), mesh(slab(8.4, 5.6, .6, .8), M.base2, .3, -.5, .4));
  const floors = [...Array(T)].map((_, i) => {
    const o = new THREE.Group(), full = new THREE.Group(), bare = new THREE.Group(); o.position.y = i * F;
    full.add(mesh(slab(W, D, F - .1, .34, .07), M.paper, 0, F - .05, 0));
    const glass = (x, z, ry) => { const e = mesh(plate(.62, .5, .08, .1, .02), M.text, x, F * .5, z, { cast: false }); e.rotation.y = ry; full.add(e); return e; };
    full.lit = [...[-1.5, -.5, .5, 1.5].filter((x) => i || Math.abs(x) > 1).map((x) => glass(x, D / 2 + .02, 0)), ...[-.95, 0, .95].map((z) => glass(-W / 2 - .02, z, -PI / 2))];
    for (const x of [-W / 2 + .3, W / 2 - .3]) for (const z of [-D / 2 + .3, D / 2 - .3]) bare.add(mesh(new THREE.CylinderGeometry(.07, .07, F, 16), M.mute, x, F / 2, z));
    bare.add(mesh(slab(W - .3, D - .3, .1, .3, .03), M.mute, 0, F, 0)); o.full = full; o.bare = bare; o.add(full, bare); g.add(o); return o;
  });
  g.add(mesh(plate(.95, .82, .1, .12, .03), M.teal, 0, .46, D / 2 + .05));
  const roof = new THREE.Group(); roof.add(mesh(new THREE.CylinderGeometry(.09, .09, .7, 20), M.mute, 0, .3, 0)); const ring = torus(.72, .17, M.teal); ring.position.y = 1.35; const core = ball(.27, M.amber, 0, 1.35, 0); roof.add(ring, core); g.add(roof);
  const path = wire([V(4.75, .16, 3), V(3.4, .16, 3.1), V(1.6, .16, 2.95), V(.35, .16, 2.75), V(0, .16, 2.1)], .1, M.line, { segs: 60 }); g.add(path);
  const guest = bead(.32, M.amber); g.add(guest);
  g.position.set(-.3, -3.4, 0); g.rotation.y = .34; let st = { done: 5, total: 5, ok: 1 }, p = V();
  return {
    group: g, floor: -4.7, dir: V(-.12, .3, 1), view: () => ({ t: V(.2, .05, 0), w: 12, h: 12.6 }),
    set(s) { st = s; floors.forEach((o, i) => { o.visible = i < s.total; o.full.visible = i < s.done; o.bare.visible = i >= s.done; o.full.lit.forEach((e, j) => { e.material = (i * 3 + j) % 4 === 1 ? M.amber : M.text; }); }); ring.material = s.ok > 0 ? M.teal : s.ok < 0 ? M.mute : M.amber; core.visible = s.ok > 0; roof.position.y = s.total * F; },
    update(t) {
      const u = still.matches ? .8 : (t / 5) % 1; path.curve.getPointAt(ease(clamp(u / .8)), p); guest.position.copy(p); guest.position.y += .2; guest.scale.setScalar(still.matches ? 1 : Math.max(.001, u < .06 ? u / .06 : u > .9 ? (1 - u) / .1 : 1));
      if (!still.matches) ring.rotation.y = st.ok === 0 ? t * 1.3 : Math.sin(t * .7) * .5;
    }
  };
};

// The hiring team around one table. Amber is the owner, navy is active, a small grey bead has not answered the invitation yet.
// set({ m: ['o', 'a', 'p'] })
S.team = M => {
  const g = new THREE.Group(), MAX = 8;
  g.add(mesh(slab(8.6, 8.6, .4, 4.2), M.base2, 0, -1.25, 0), mesh(new THREE.CylinderGeometry(1.95, 1.95, .28, 72), M.paper, 0, .1, 0), mesh(new THREE.CylinderGeometry(.42, .7, 1.2, 40), M.base, 0, -.62, 0));
  const hub = torus(.6, .13, M.teal); hub.rotation.x = PI / 2; hub.position.y = .38; g.add(hub);
  const seats = [...Array(MAX)].map(() => { const o = new THREE.Group(); o.add(mesh(new THREE.CylinderGeometry(.62, .7, .7, 44), M.base, 0, -.9, 0)); o.b = ball(.56, M.line, 0, 0, 0); o.add(o.b); g.add(o); return o; });
  let st = { m: ['o'] };
  return {
    group: g, floor: -1.9, dir: V(-.1, .72, 1), view: () => ({ t: V(0, -1, 0), w: 11, h: 8.2 }),
    set(s) { st = { m: s.m.slice(0, MAX) }; const n = st.m.length; seats.forEach((o, i) => { o.visible = i < n; if (!o.visible) return; const a = PI / 2 + i / Math.max(n, 3) * PI * 2; o.position.set(Math.cos(a) * 3.05, 0, Math.sin(a) * 3.05); const who = st.m[i]; o.b.material = who === 'o' ? M.amber : who === 'a' ? M.line : M.mark; o.size = who === 'p' ? .7 : 1; o.b.scale.setScalar(o.size); }); },
    update(t) { seats.forEach((o, i) => { o.b.position.y = -.55 + .56 * (o.size || 1) + (still.matches || st.m[i] === 'p' ? 0 : Math.abs(Math.sin(t * 1.3 + i * 1.1)) * .14); }); if (!still.matches) hub.position.y = .38 + Math.sin(t * 1.2) * .04; }
  };
};

/* ---------- admin scenes: what the platform offers and what is still missing ---------- */

// Every skill in the catalog is one block. Tall teal: course and resources. Amber: course only. Blue: resources only. Flat: nothing yet.
// set({ full: 12, course: 6, resource: 30, none: 40 })
S.city = M => {
  const g = new THREE.Group(), MAX = 420, blue = new THREE.MeshStandardMaterial({ color: 0x8fa8d1, roughness: .6, envMapIntensity: .7 }), KINDS = [['none', M.mute, .1], ['resource', blue, .85], ['course', M.amber, 1.5], ['full', M.teal, 2.5]];
  const slabs = [mesh(slab(1, 1, .5, .06, .02), M.base), mesh(slab(1, 1, .6, .06, .02), M.base2)]; g.add(...slabs);
  const unit = slab(1, 1, 1, .2, .05).translate(0, 1, 0), dummy = new THREE.Object3D();
  const sets = KINDS.map(([, m]) => { const e = new THREE.InstancedMesh(unit, m, MAX); e.castShadow = e.receiveShadow = true; e.frustumCulled = false; e.count = 0; g.add(e); return e; });
  const b = bead(.34, M.amber); g.add(b);
  let cells = [], grow = 0, peak = V(), st = {};
  function place(k, t) {
    sets.forEach(e => { e.count = 0; });
    cells.forEach((c, i) => { const e = sets[c.kind], wave = still.matches ? 1 : ease(clamp(k * 1.7 - i / cells.length * .7)); dummy.position.set(c.x, 0, c.z); dummy.scale.set(c.s, Math.max(.02, c.h * wave * (c.kind === 3 && !still.matches ? 1 + Math.sin(t * .9 + i) * .02 : 1)), c.s); dummy.updateMatrix(); e.setMatrixAt(e.count++, dummy.matrix); });
    sets.forEach(e => { e.instanceMatrix.needsUpdate = true; });
  }
  g.position.y = -1.5;
  return {
    group: g, floor: -2.7, dir: V(-.42, .52, 1), view: () => ({ t: V(0, -.35, 0), w: 15.8, h: 10.4 }),
    set(s) {
      st = s; const list = KINDS.flatMap(([key], kind) => Array(s[key] || 0).fill(kind)), scale = list.length > MAX ? MAX / list.length : 1;
      const shown = scale < 1 ? KINDS.flatMap(([key], kind) => Array(Math.round((s[key] || 0) * scale)).fill(kind)).slice(0, MAX) : list;
      const cols = Math.max(4, Math.ceil(Math.sqrt(shown.length * 1.7))), rows = Math.max(1, Math.ceil(shown.length / cols)), step = Math.min(12 / cols, 7 / rows, 1.3), W = cols * step + .7, D = rows * step + .7;
      slabs[0].scale.set(W, 1, D); slabs[1].scale.set(W - .7, 1, D - .7); slabs[1].position.y = -.5;
      cells = shown.map((kind, i) => { const r = Math.floor(i / cols), n = r === rows - 1 ? shown.length - r * cols : cols; return { kind, x: (i % cols - (n - 1) / 2) * step, z: ((rows - 1) / 2 - r) * step, s: step * .76, h: KINDS[kind][2] * Math.min(1.25, step * 1.7) }; });
      const last = cells[cells.length - 1]; if (last) peak.set(last.x, last.h, last.z); b.visible = Boolean(last);
    },
    update(t, dt) { grow = still.matches ? 1 : Math.min(1, grow + dt * .75); place(grow, t); b.position.set(peak.x, peak.y * grow + .36 + (still.matches ? 0 : Math.abs(Math.sin(t * 1.5)) * .22), peak.z); }
  };
};

// Books on a shelf. Teal is ready, amber still needs work; the open one is pulled forward.
// set({ b: [1, 0, 1], sel: 1 })  at most 24 books
S.shelf = M => {
  const g = new THREE.Group(), MAX = 24, W = 11.6;
  g.add(mesh(slab(W + 1.4, 3.4, .5, .5), M.base, 0, 0, 0), mesh(slab(W + .4, 2.6, .6, .4), M.base2, 0, -.5, 0));
  for (const x of [-1, 1]) g.add(mesh(plate(2.6, 3, .34, .3, .06).rotateY(PI / 2), M.line, x * (W / 2 + .1), 1.5, 0));
  const books = [...Array(MAX)].map(() => { const o = new THREE.Group(); o.body = mesh(plate(1, 1, 2, .07, .03), M.teal); o.band = mesh(plate(1, .09, 2.04, .03, .01), M.paper, 0, 0, 0, { cast: false }); o.dot = mesh(new THREE.CylinderGeometry(.5, .5, .05, 28).rotateX(PI / 2), M.paper, 0, 0, 1.02, { cast: false }); o.add(o.body, o.band, o.dot); o.z = 0; g.add(o); return o; });
  const b = bead(.36, M.amber); g.add(b); g.position.y = -1.9; let st = { b: [], sel: -1 }, bx = null;
  return {
    group: g, floor: -3.1, dir: V(-.3, .3, 1), view: () => ({ t: V(0, .05, 0), w: 14.8, h: 8 }),
    set(s) {
      st = { b: s.b.slice(0, MAX), sel: s.sel ?? -1 }; const n = st.b.length, w = Math.min(n < 6 ? 1.3 : .92, (W - .5) / Math.max(1, n)), x0 = -(n * w) / 2;
      books.forEach((o, i) => { o.visible = i < n; if (!o.visible) return; const h = 2.5 + [.5, .15, .75, .3, .6, 0][i % 6]; o.h = h; o.position.set(x0 + (i + .5) * w, h / 2, o.z); o.body.scale.set(w - .07, h, 1); o.band.scale.set(w - .06, 1, 1); o.band.position.y = h * .3; o.dot.scale.set(w * .42, w * .42, 1); o.dot.position.y = -h * .24; o.body.material = i === st.sel ? M.deep : st.b[i] ? M.teal : M.amber; });
    },
    update(t, dt) {
      const k = still.matches ? 1 : 1 - Math.exp(-dt * 6), i = clamp(st.sel, 0, Math.max(0, st.b.length - 1)), at = st.sel >= 0 ? books[i] : null;
      books.forEach((o, j) => { o.z = lerp(o.z, j === st.sel ? .75 : 0, k); o.position.z = o.z; });
      b.visible = Boolean(at); if (at) { bx = bx === null ? at.position.x : lerp(bx, at.position.x, k); b.position.set(bx, at.h + .4 + (still.matches ? 0 : Math.abs(Math.sin(t * 1.6)) * .2), .5); }
    }
  };
};

// Resource links as a real chain between two posts. Teal works, amber is due for a check, grey is hidden.
// set({ live: 40, stale: 3, hidden: 2 })  the nine links share the numbers in proportion
S.chain = M => {
  const g = new THREE.Group(), N = 9, SP = 1.16;
  g.add(mesh(slab(13.4, 3.4, .5, .6), M.base, 0, -2.4, 0), mesh(slab(12.4, 2.6, .6, .5), M.base2, 0, -2.9, 0));
  for (const x of [-1, 1]) g.add(mesh(new THREE.CylinderGeometry(.2, .26, 4.1, 36), M.line, x * 5.7, -.35, 0), ball(.36, M.line, x * 5.7, 1.8, 0));
  const sag = x => -1.55 * (1 - (x / 5.3) * (x / 5.3)) + 1.35;
  const links = [...Array(N)].map((_, i) => { const o = new THREE.Group(), x = (i - (N - 1) / 2) * SP, e = torus(.5, .15, M.teal); e.scale.x = 1.5; o.add(e); o.e = e; o.position.set(x, sag(x), 0); o.rotation.z = Math.atan((sag(x + .1) - sag(x - .1)) / .2); e.rotation.x = i % 2 ? PI / 2 : 0; g.add(o); return o; });
  const b = bead(.27, M.amber); g.add(b);
  return {
    group: g, floor: -3.6, dir: V(-.16, .28, 1), view: () => ({ t: V(0, -.75, 0), w: 14.6, h: 7.6 }),
    set(s) {
      const all = s.live + s.stale + s.hidden, share = n => n ? Math.max(1, Math.round(n / all * N)) : 0; let bad = all ? share(s.stale) : 0, off = all ? share(s.hidden) : N; if (!s.live && all) off = Math.max(off, N - bad);
      links.forEach((o, i) => { const j = N - 1 - i; o.e.material = j < off ? M.mute : j < off + bad ? M.amber : M.teal; });
    },
    update(t) {
      links.forEach((o, i) => { o.position.y = sag(o.position.x) + (still.matches ? 0 : Math.sin(t * 1.1 + i * .5) * .05); });
      const u = still.matches ? .5 : (Math.sin(t * .5) + 1) / 2, x = lerp(-5.3, 5.3, u); b.position.set(x, sag(x) + .95 + (still.matches ? 0 : Math.abs(Math.sin(t * 3)) * .16), 0);
    }
  };
};

// The skills the target job asks for: tall = you have it, low = still to learn, teal cap = test passed.
// set({ lv: [0, 0, 1, 2] })  0 to learn, 1 yours, 2 yours and tested
S.skills = (M, port, n) => {
  const g = new THREE.Group(), N = n || 10, SP = 14.2 / N, CW = Math.min(1.02, SP * .72), cols = [];
  g.add(mesh(slab(15.4, 4.6, .5, .7), M.base2, 0, 0, 0));
  for (let i = 0; i < N; i++) { const o = new THREE.Group(); o.body = mesh(plate(CW, 1, 1.02, .24, .08).translate(0, .5, 0), M.base); o.cap = mesh(slab(CW, 1.02, .22, .24, .07), M.paper); o.add(o.body, o.cap); o.position.set((i - (N - 1) / 2) * SP, 0, -.5); o.h = .3; g.add(o); cols.push(o); }
  const ring = torus(.72, .17, M.teal), b = bead(.42, M.amber); g.add(ring, b); let line = null, sum = '';
  g.position.y = -2; let st = { lv: Array(N).fill(0) };
  const HT = [.5, 2.7, 2.7];
  return {
    group: g, floor: -2.62, dir: V(-.32, .4, 1), view: () => ({ t: V(.2, -.1, 0), w: 18.4, h: 9.4 }),
    set(s) { st = s; cols.forEach((o, i) => o.cap.material = [M.base2, M.paper, M.teal][s.lv[i] || 0]); },
    update(t, dt) {
      const k = still.matches ? 1 : 1 - Math.exp(-dt * 4); cols.forEach((o, i) => { o.h = lerp(o.h, HT[st.lv[i] || 0], k); o.body.scale.y = o.h - .1; o.cap.position.y = o.h; });
      const key = cols.map(o => o.h.toFixed(2)).join(); if (key !== sum) { sum = key; if (line) { g.remove(line); line.body.geometry.dispose(); } const pts = cols.map(o => V(o.position.x, o.h + .75, -.5)); pts.push(V(8.2, cols[N - 1].h + 1.5, -.5)); line = wire(pts, .1, M.line, { segs: 160 }); g.add(line); ring.position.copy(pts[N]); }
      const best = st.lv.reduce((a, v, i) => v ? i : a, -1); b.position.copy(line.curve.getPoint(clamp((best < 0 ? 0 : best) / N))); ring.rotation.y = .5 + Math.sin(t * .6) * .3;
    }
  };
};

/* ---------- stage ---------- */
const views = new Set(), built = {}, ptr = { x: 0, y: 0 }, state = {};
let gl, env, running = false, prev = 0, clock = 0;
// Slow device: lower the resolution in two steps, then draw only for a moment after something changes.
let level = 0, slow = 0, frames = 0, until = 0; const SCALE = [1, .72, .5, .5];

function init() {
  gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.setClearColor(0, 0); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
  gl.toneMapping = THREE.NoToneMapping; gl.setPixelRatio(1); gl.setSize(64, 64, false); gl.setScissorTest(true);
  const e = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
  const add = (c, i, s, p) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.scale.set(...s); m.position.set(...p); e.add(m); };
  add(0xb9c2d2, .62, [30, 30, 30], [0, 0, 0]); add(0xffffff, 5, [12, .2, 9], [-4, 13, 3]); add(0xfff3dc, 3, [.2, 9, 9], [-14, 4, 4]); add(0xd7e4ff, 1.6, [.2, 7, 10], [14, 2, 2]);
  const pm = new THREE.PMREMGenerator(gl); env = pm.fromScene(e, .035).texture; pm.dispose();
}
function build(name, tone, port, n) {
  const key = name + tone + (port ? 'p' : '') + (n || ''); if (built[key]) return built[key];
  const M = mats(tone), o = S[name](M, port, n), sc = new THREE.Scene(); sc.environment = env; sc.add(o.group);
  const key1 = new THREE.DirectionalLight(0xfff6e8, tone === 'light' ? 1.32 : 1.75); key1.position.set(-9, 17, 12); key1.castShadow = true;
  const c = key1.shadow.camera; c.left = c.bottom = -15; c.right = c.top = 15; c.near = 1; c.far = 50; key1.shadow.mapSize.set(2048, 2048); key1.shadow.radius = 7; key1.shadow.bias = -.0004; key1.shadow.normalBias = .035; sc.add(key1);
  const rim = new THREE.DirectionalLight(tone === 'light' ? 0xdfe9ff : 0x9db8ff, .5); rim.position.set(10, 6, -8); sc.add(rim);
  sc.add(new THREE.HemisphereLight(0xffffff, tone === 'light' ? 0xd5dcd2 : 0x22335a, tone === 'light' ? .42 : .5));
  const fl = mesh(new THREE.PlaneGeometry(90, 90).rotateX(-PI / 2), M.shadow, 0, o.floor, 0, { cast: false }); sc.add(fl);
  o.scene = sc; o.cam = new THREE.PerspectiveCamera(24, 1, 1, 200); o.dirN = o.dir.clone().normalize(); o.name = name; o.ax = 0; o.ay = 0;
  if (o.set && state[name]) o.set(state[name]); return built[key] = o;
}
function frame(o, w, h, t, dt) {
  o.update(t, dt, ptr); const v = o.view(w / h), cam = o.cam, tan = Math.tan(cam.fov * PI / 360), a = w / h;
  const d = Math.max(v.h / 2 / tan, v.w / 2 / tan / a);
  o.ax = lerp(o.ax, still.matches ? 0 : ptr.x * .1, .06); o.ay = lerp(o.ay, still.matches ? 0 : ptr.y * .045, .06);
  const dir = o.dirN.clone().applyAxisAngle(V(0, 1, 0), o.ax); dir.y += o.ay; dir.normalize();
  cam.aspect = a; cam.position.copy(v.t).addScaledVector(dir, d); cam.lookAt(v.t); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const c = gl.domElement; if (c.width < w || c.height < h) gl.setSize(Math.max(c.width, w), Math.max(c.height, h), false);
  gl.setViewport(0, 0, w, h); gl.setScissor(0, 0, w, h); gl.render(o.scene, cam);
}
function draw(v, t, dt) {
  const r = v.el.getBoundingClientRect(); if (r.width < 8 || r.height < 8) return;
  const dpr = Math.min(Math.max(devicePixelRatio || 1, 1.5), r.width > 900 ? 1.5 : 2) * SCALE[level], w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  const o = v.o = build(v.name, v.tone(), v.name === 'road' && r.height > r.width * 1.05 || v.name === 'hero' && r.width < r.height * 1.25, +v.el.dataset.n || 0);
  frame(o, w, h, t, dt);
  if (v.cv.width !== w || v.cv.height !== h) { v.cv.width = w; v.cv.height = h; }
  v.cx.clearRect(0, 0, w, h); v.cx.drawImage(gl.domElement, 0, gl.domElement.height - h, w, h, 0, 0, w, h);
  if (!v.ok) { v.ok = true; v.el.classList.add('live'); }
  if (o.pins) v.el.querySelectorAll('[data-pin]').forEach(b => { const p = o.pins[+b.dataset.pin]().project(o.cam); b.style.left = ((p.x + 1) / 2 * r.width).toFixed(1) + 'px'; b.style.top = ((1 - p.y) / 2 * r.height).toFixed(1) + 'px'; });
}
function loop(now) {
  if (document.hidden) { running = false; return; }
  // The first frame can carry a timestamp older than the wake-up call.
  const raw = Math.max(0, now - prev), dt = Math.min(.05, raw / 1000 || .016); prev = now;
  if (++frames > 8) { slow = raw > 42 ? slow + (raw > 140 ? 5 : 1) : Math.max(0, slow - .25); if (slow > 14 && level < 3) { level++; slow = 0; frames = 0; until = now + 1500; } } clock += dt; let any = false;
  for (const v of views) { if (!v.el.isConnected) { io.unobserve(v.el); views.delete(v); continue; } if (v.vis) { any = true; draw(v, clock, dt); } }
  running = any && !still.matches && (level < 3 || now < until); if (running) requestAnimationFrame(loop);
}
const wake = () => { until = performance.now() + 1500; if (!running && gl) { running = true; prev = performance.now(); requestAnimationFrame(loop); } };
const io = new IntersectionObserver(es => { for (const e of es) for (const v of views) if (v.el === e.target) v.vis = e.isIntersecting; wake(); }, { rootMargin: '80px' });

export const Stage = {
  mount(root = document) {
    root.querySelectorAll('[data-scene]').forEach(el => {
      if ([...views].some(v => v.el === el)) return;
      const cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); el.prepend(cv);
      const v = { el, cv, cx: cv.getContext('2d'), name: el.dataset.scene, vis: false, tone: () => el.dataset.tone || 'light' };
      views.add(v); io.observe(el);
      const r = el.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { v.vis = true; draw(v, clock, .016); }
      if (v.name === 'road' || v.name === 'hire') bindPick(v);
    }); wake();
  },
  set(name, s) { state[name] = s; for (const k in built) if (built[k].name === name && built[k].set) built[k].set(s); wake(); },
  refresh: () => wake(),
};
function bindPick(v) {
  const ray = new THREE.Raycaster(), hit = e => { if (!v.o) return -1; const r = v.el.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, v.o.cam); const q = ray.intersectObjects(v.o.picks)[0]; return q ? q.object.userData.i : -1; };
  v.cv.addEventListener('pointermove', e => { const i = hit(e); v.o && v.o.hover(i); v.cv.style.cursor = i >= 0 && i < v.o.pins.length - 1 ? 'pointer' : ''; });
  v.cv.addEventListener('pointerleave', () => v.o && v.o.hover(-1));
  v.cv.addEventListener('click', e => { const i = hit(e); if (i >= 0) v.el.dispatchEvent(new CustomEvent('pick', { detail: i, bubbles: true })); });
}
addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; }, { passive: true });
addEventListener('resize', wake); document.addEventListener('visibilitychange', wake); still.addEventListener('change', wake);
init();
