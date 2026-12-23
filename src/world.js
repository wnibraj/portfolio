// The road and everything beside it. World units are pixels at scale 1;
// `s` is distance along the road (the bike travels towards larger s, drawn upwards, y = -s).

export const HALF = 78;      // half road width
export const GAP = 2400;     // distance between checkpoints
export const S0 = 300;       // start line
export const STOP = 70;      // the bike stops this far before a gate

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (t) => t * t * (3 - 2 * t);

export const C = {
  cream: "#e9e2d0", amber: "#f0a23b", red: "#c8452e", asphalt: "#1d2529", verge: "#162023",
  water: "#0b2026", roofA: "#232d33", roofB: "#2a3238", roofC: "#1f2a2d", leaf: "#15302a", leaf2: "#1d4035",
};
const SH = "rgba(0,0,0,.34)";

function rng(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let END = 0;
export function roadX(s) {
  const k = smooth(clamp((s - S0) / 1000, 0, 1)) * smooth(clamp((END - s) / 700, 0, 1));
  return k * (185 * Math.sin(s / 640 + 0.5) + 62 * Math.sin(s / 271 + 2.1));
}
export const roadSlope = (s) => (roadX(s + 6) - roadX(s - 6)) / 12;

const GROUND = {
  home: "#0e191b", incidents: "#11161b", lab: "#0e181a", iot: "#12171a", infra: "#0f1519",
  builds: "#141714", academic: "#0e1916", finish: "#0e181b", other: "#0f1719",
};

export function buildWorld(phaseIds) {
  const n = phaseIds.length;
  const cps = [{ s: S0, kind: "start" }];
  for (let i = 0; i < n; i++) cps.push({ s: S0 + GAP * (i + 1), kind: "phase", id: phaseIds[i], open: 0, cleared: false });
  cps.push({ s: S0 + GAP * (n + 1), kind: "finish", id: "finish", open: 0, cleared: false });
  const end = cps[cps.length - 1].s + 620;
  END = end;

  const zones = [{ id: "home", from: -1500, to: cps[1].s - GAP * 0.62 }];
  for (let i = 0; i < n; i++) {
    const from = zones[zones.length - 1].to;
    zones.push({ id: GROUND[phaseIds[i]] ? phaseIds[i] : "other", from, to: cps[i + 1].s + GAP * 0.38, cp: cps[i + 1].s });
  }
  zones.push({ id: "finish", from: zones[zones.length - 1].to, to: end + 2500, cp: cps[n + 1].s });
  zones.forEach((z) => (z.ground = GROUND[z.id]));

  const props = [], waters = [], rnd = rng(20260523);
  const R = (a, b) => a + rnd() * (b - a);
  const pick = (arr) => arr[(rnd() * arr.length) | 0];
  const add = (k, s, off, o = {}) => { const p = { k, s, x: roadX(s) + off, y: -s, r: 120, ph: rnd() * TAU, ...o }; props.push(p); return p; };
  const scatterTrees = (from, to, every, min, max, palm = 0) => {
    for (let s = from; s < to; s += every) for (const sg of [-1, 1]) {
      if (rnd() < 0.3) continue;
      add(rnd() < palm ? "palm" : "tree", s + R(-every / 2, every / 2), sg * R(min, max), { rad: R(13, 25) });
    }
  };
  const hills = (from, to, sg, cnt) => { for (let i = 0; i < cnt; i++) add("hill", R(from, to), sg * R(330, 720), { rad: R(120, 230), r: 260 }); };
  const buildings = (from, to, sides, opt = {}) => {
    for (const sg of sides) for (let s = from; s < to;) {
      const h = R(100, 180), w = R(90, 170);
      add("building", s + h / 2, sg * (150 + w / 2 + R(0, 30)), { w, h, c: pick([C.roofA, C.roofB, C.roofC]), beacon: rnd() < (opt.beacon || 0), lit: (rnd() * 4) | 0, r: 160 });
      if (rnd() < 0.7) { const w2 = R(90, 190), h2 = R(90, 170); add("building", s + h / 2 + R(-20, 20), sg * (150 + w + 70 + w2 / 2), { w: w2, h: h2, c: pick([C.roofA, C.roofB, C.roofC]), beacon: rnd() < (opt.beacon || 0) / 2, lit: (rnd() * 3) | 0, r: 170 }); }
      s += h + R(26, 60);
    }
  };

  for (const z of zones) {
    const a = z.from, b = z.to, cp = z.cp;
    if (z.id === "home") {
      waters.push({ from: -1500, to: b + 260, side: -1, off: (s) => 320 + 26 * Math.sin(s / 170) + clamp((s - b + 200) / 460, 0, 1) * 900 });
      for (let s = -500; s < b - 120; s += 150) {
        const cnt = 2 + ((rnd() * 3) | 0);
        add("stack", s, -R(175, 215), { cnt, cols: Array.from({ length: cnt }, () => pick(["#7c3a2a", "#6c5a2a", "#25504f", "#34485c", "#5a2f2b"])), r: 90 });
      }
      add("qcrane", 60, -300, { r: 220 }); add("qcrane", 760, -300, { r: 220 });
      add("ship", 420, -560, { r: 260 });
      hills(-300, b, 1, 4); scatterTrees(-500, b + 100, 130, 130, 520, 0.45);
      for (let s = -400; s < b; s += 300) add("palm", s, -128, { rad: 17 });
    } else if (z.id === "incidents") {
      buildings(a + 80, b - 80, [-1, 1], { beacon: 0.3 });
      add("cones", cp - 330, -(HALF + 16), { r: 80 }); add("cones", cp - 520, HALF + 16, { r: 80 }); add("cones", cp + 300, HALF + 16, { r: 80 });
    } else if (z.id === "lab") {
      add("radar", cp - 420, 400, { rad: 210, r: 260, blips: Array.from({ length: 7 }, () => ({ a: rnd() * TAU, d: R(0.25, 0.95) })) });
      add("hub", cp - 250, -330, { r: 260 });
      add("radar", cp + 520, -420, { rad: 130, r: 170, blips: Array.from({ length: 4 }, () => ({ a: rnd() * TAU, d: R(0.3, 0.9) })) });
      add("building", cp + 120, 220, { w: 120, h: 90, c: C.roofB, lit: 2, r: 130 });
      hills(a, b, 1, 2); hills(a, b, -1, 2); scatterTrees(a, b, 170, 150, 640);
    } else if (z.id === "iot") {
      for (let s = a + 150, i = 0; s < b - 100; s += 320, i++) { const sg = i % 2 ? 1 : -1; add("campole", s, sg * (HALF + 34), { sg, r: 300 }); }
      add("parking", cp - 520, 250, { n: 7, r: 260, cars: Array.from({ length: 7 }, () => (rnd() < 0.65 ? pick(["#39434a", "#5b2e28", "#2f4a4a", "#4c4a40", "#26323b"]) : null)) });
      add("parking", cp + 420, -260, { n: 6, r: 240, cars: Array.from({ length: 6 }, () => (rnd() < 0.6 ? pick(["#39434a", "#5b2e28", "#2f4a4a", "#4c4a40"]) : null)) });
      add("building", cp - 60, 210, { w: 90, h: 70, c: C.roofA, lit: 1, r: 110 });
      buildings(a + 100, cp - 760, [-1], {}); buildings(cp + 700, b - 60, [1], {});
      scatterTrees(a, b, 220, 420, 760);
    } else if (z.id === "infra") {
      for (let s = a + 260, i = 0; s < b - 300; s += 560, i++) {
        add("hall", s, -(HALF + 240), { w: 290, h: 420, r: 330, rows: 4 });
        add("hall", s + 240, HALF + 240, { w: 290, h: 420, r: 330, rows: 4 });
      }
      for (let s = a + 120; s < b; s += 640) add("pylon", s, -(HALF + 62), { span: 2 * (HALF + 62), r: 220 });
    } else if (z.id === "builds") {
      for (let s = a + 160, i = 0; s < b - 160; s += 300, i++) {
        const sg = i % 2 ? 1 : -1;
        add("plot", s, sg * (HALF + 190), { w: 230, h: 170, phone: false, r: 200 });
        add("plot", s + 150, -sg * (HALF + 130), { w: 84, h: 150, phone: true, r: 140 });
        if (i % 2) add("mats", s + 130, sg * (HALF + 400), { r: 80 });
      }
      add("tcrane", cp - 620, -(HALF + 360), { len: 300, r: 420 }); add("tcrane", cp + 380, HALF + 400, { len: 260, r: 380 });
      scatterTrees(a, b, 300, 520, 800);
    } else if (z.id === "academic") {
      for (let s = a + 60; s < b - 60; s += 110) for (const sg of [-1, 1]) add("tree", s, sg * (HALF + 46), { rad: 19 });
      add("lawn", cp - 560, HALF + 300, { w: 340, h: 420, r: 340 });
      add("building", cp - 560, -(HALF + 260), { w: 300, h: 360, c: C.roofB, court: true, lit: 3, r: 320 });
      add("plaza", cp + 360, -(HALF + 250), { rad: 120, r: 160 });
      add("building", cp + 420, HALF + 260, { w: 260, h: 200, c: C.roofA, lit: 3, r: 240 });
      add("building", cp - 1150, HALF + 230, { w: 200, h: 150, c: C.roofC, lit: 2, r: 200 });
      scatterTrees(a, b, 240, 480, 800);
    } else if (z.id === "finish") {
      const shore = a + 500;
      for (const sg of [-1, 1]) waters.push({ from: shore - 620, to: end + 2500, side: sg, off: (s) => 138 + 1500 * (1 - smooth(clamp((s - shore + 620) / 760, 0, 1))) + 10 * Math.sin(s / 90 + sg) });
      scatterTrees(a, shore - 150, 150, 140, 620, 0.8);
      add("boat", cp - 300, -330, { r: 80 }); add("boat", cp + 150, 380, { r: 80 }); add("boat", cp - 900, 420, { r: 80 });
      add("lighthouse", end + 96, 0, { r: 900 });
    } else {
      hills(a, b, 1, 3); hills(a, b, -1, 3); scatterTrees(a, b, 160, 140, 640);
    }
  }
  for (let s = -300, i = 0; s < end; s += 360, i++) { const sg = i % 2 ? 1 : -1; add("lamp", s, sg * (HALF + 20), { sg, r: 200 }); }
  props.sort((p, q) => p.s - q.s);
  return { cps, zones, props, waters, end };
}

// ---- drawing -------------------------------------------------------------
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function disc(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }

export const LAYERS = {
  tree: [1], palm: [1], hill: [0], building: [1], stack: [1], qcrane: [1, 2], ship: [1], cones: [1], radar: [0], hub: [0, 1],
  campole: [0, 1], parking: [0, 1], hall: [0, 1], pylon: [1, 2], plot: [0], mats: [1], tcrane: [1, 2], lawn: [0], plaza: [0],
  boat: [1], lighthouse: [1, 2], lamp: [1],
};

export const DRAW = {
  tree(c, p) {
    c.fillStyle = SH; disc(c, p.x + 6, p.y + 8, p.rad); c.fill();
    c.fillStyle = C.leaf; disc(c, p.x, p.y, p.rad); c.fill();
    c.fillStyle = C.leaf2; disc(c, p.x - p.rad * 0.22, p.y - p.rad * 0.24, p.rad * 0.56); c.fill();
  },
  palm(c, p) {
    c.lineCap = "round";
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? "#1f4a3c" : SH; c.lineWidth = pass ? 4.5 : 5;
      const ox = pass ? 0 : 5, oy = pass ? 0 : 7;
      c.beginPath();
      for (let i = 0; i < 7; i++) { const a = p.ph + (i * TAU) / 7; c.moveTo(p.x + ox, p.y + oy); c.quadraticCurveTo(p.x + ox + Math.cos(a + 0.3) * p.rad * 0.7, p.y + oy + Math.sin(a + 0.3) * p.rad * 0.7, p.x + ox + Math.cos(a) * p.rad * 1.25, p.y + oy + Math.sin(a) * p.rad * 1.25); }
      c.stroke();
    }
    c.fillStyle = "#2a5a48"; disc(c, p.x, p.y, 3.2); c.fill();
  },
  hill(c, p) {
    c.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      const R = p.rad * (1 - k / 5.6);
      c.strokeStyle = `rgba(233,226,208,${0.05 + k * 0.012})`;
      c.beginPath();
      for (let i = 0; i <= 28; i++) {
        const a = (i / 28) * TAU, r = R * (1 + 0.16 * Math.sin(3 * a + p.ph) + 0.09 * Math.sin(5 * a + p.ph * 2.3 + k * 0.4));
        const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r * 0.86;
        i ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      c.closePath(); c.stroke();
    }
  },
  building(c, p, t) {
    const x = p.x - p.w / 2, y = p.y - p.h / 2;
    c.fillStyle = SH; c.fillRect(x + 9, y + 12, p.w, p.h);
    c.fillStyle = p.c; c.fillRect(x, y, p.w, p.h);
    c.strokeStyle = "rgba(233,226,208,.10)"; c.lineWidth = 1.5; c.strokeRect(x + 5, y + 5, p.w - 10, p.h - 10);
    if (p.court) { c.fillStyle = "#101a19"; c.fillRect(x + p.w * 0.3, y + p.h * 0.28, p.w * 0.4, p.h * 0.44); c.strokeRect(x + p.w * 0.3, y + p.h * 0.28, p.w * 0.4, p.h * 0.44); }
    c.fillStyle = "rgba(0,0,0,.28)";
    c.fillRect(x + 14, y + 14, 16, 12); c.fillRect(x + p.w - 34, y + p.h - 30, 18, 14);
    c.fillStyle = "rgba(240,162,59,.42)";
    for (let i = 0; i < p.lit; i++) c.fillRect(x + 16 + ((i * 37 + p.ph * 20) % Math.max(10, p.w - 44)), y + p.h - 22 - ((i * 53) % Math.max(10, p.h - 50)), 12, 7);
    if (p.beacon) {
      const on = Math.sin(t * 2.2 + p.ph) > 0.2;
      c.fillStyle = on ? "rgba(214,72,46,.95)" : "rgba(214,72,46,.3)"; disc(c, x + p.w - 14, y + 13, 3.6); c.fill();
      if (on) { c.fillStyle = "rgba(214,72,46,.14)"; disc(c, x + p.w - 14, y + 13, 13); c.fill(); }
    }
  },
  stack(c, p) {
    for (let i = 0; i < p.cnt; i++) {
      const x = p.x - (p.cnt * 25) / 2 + i * 25, y = p.y - 28;
      c.fillStyle = SH; c.fillRect(x + 5, y + 7, 22, 56);
      c.fillStyle = p.cols[i]; c.fillRect(x, y, 22, 56);
      c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 1; c.beginPath();
      for (let k = 1; k < 6; k++) { c.moveTo(x + 2, y + k * 9.3); c.lineTo(x + 20, y + k * 9.3); }
      c.stroke();
    }
  },
  qcrane(c, p, t, layer) {
    if (layer === 1) {
      c.fillStyle = SH; c.fillRect(p.x - 18, p.y - 28, 200, 16);
      c.fillStyle = "#2b3438"; c.fillRect(p.x + 46, p.y - 44, 12, 88); c.fillRect(p.x + 96, p.y - 44, 12, 88);
    } else {
      c.fillStyle = "#39464c"; c.fillRect(p.x - 96, p.y - 8, 250, 14);
      c.strokeStyle = "rgba(233,226,208,.2)"; c.lineWidth = 1; c.strokeRect(p.x - 96, p.y - 8, 250, 14);
      c.fillStyle = "#4a3a22"; c.fillRect(p.x - 40 + 30 * Math.sin(t * 0.3 + p.ph), p.y - 12, 22, 22);
      c.fillStyle = C.amber; disc(c, p.x - 92, p.y - 1, 2.6); c.fill();
    }
  },
  ship(c, p) {
    const x = p.x, y = p.y;
    c.fillStyle = "rgba(0,0,0,.3)"; c.beginPath(); c.moveTo(x + 8, y - 190); c.quadraticCurveTo(x + 58, y - 110, x + 54, y + 170); c.lineTo(x - 38, y + 170); c.quadraticCurveTo(x - 42, y - 110, x + 8, y - 190); c.fill();
    c.fillStyle = "#27343a"; c.beginPath(); c.moveTo(x, y - 200); c.quadraticCurveTo(x + 50, y - 120, x + 46, y + 160); c.lineTo(x - 46, y + 160); c.quadraticCurveTo(x - 50, y - 120, x, y - 200); c.fill();
    c.strokeStyle = "rgba(233,226,208,.14)"; c.lineWidth = 1.5; c.stroke();
    const cols = ["#7c3a2a", "#6c5a2a", "#25504f", "#34485c"];
    for (let r = 0; r < 5; r++) for (let k = 0; k < 3; k++) { c.fillStyle = cols[(r * 3 + k * 5) % 4]; c.fillRect(x - 36 + k * 25, y - 110 + r * 40, 22, 36); }
    c.fillStyle = "#3a474d"; c.fillRect(x - 30, y + 104, 60, 34);
    c.fillStyle = "rgba(240,162,59,.5)"; c.fillRect(x - 22, y + 110, 44, 4);
  },
  cones(c, p) {
    for (let i = 0; i < 5; i++) {
      const y = p.y - i * 26;
      c.fillStyle = SH; disc(c, p.x + 3, y + 4, 5); c.fill();
      c.fillStyle = "#d9692a"; disc(c, p.x, y, 5); c.fill();
      c.fillStyle = C.cream; disc(c, p.x, y, 2.2); c.fill();
    }
  },
  radar(c, p, t) {
    c.lineWidth = 1;
    for (let k = 1; k <= 4; k++) { c.strokeStyle = `rgba(233,226,208,${k === 4 ? 0.16 : 0.08})`; disc(c, p.x, p.y, (p.rad * k) / 4); c.stroke(); }
    c.strokeStyle = "rgba(233,226,208,.07)"; c.beginPath(); c.moveTo(p.x - p.rad, p.y); c.lineTo(p.x + p.rad, p.y); c.moveTo(p.x, p.y - p.rad); c.lineTo(p.x, p.y + p.rad); c.stroke();
    const a = (t * 0.7 + p.ph) % TAU;
    c.fillStyle = "rgba(240,162,59,.07)"; c.beginPath(); c.moveTo(p.x, p.y); c.arc(p.x, p.y, p.rad, a - 0.6, a); c.closePath(); c.fill();
    c.strokeStyle = "rgba(240,162,59,.55)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x + Math.cos(a) * p.rad, p.y + Math.sin(a) * p.rad); c.stroke();
    for (const b of p.blips) {
      const lag = (a - b.a + TAU * 2) % TAU, al = Math.max(0, 1 - lag / 2.6);
      if (al <= 0.02) continue;
      c.fillStyle = `rgba(240,162,59,${al * 0.9})`; disc(c, p.x + Math.cos(b.a) * p.rad * b.d, p.y + Math.sin(b.a) * p.rad * b.d, 3); c.fill();
    }
    c.fillStyle = "#39464c"; disc(c, p.x, p.y, 7); c.fill();
  },
  hub(c, p, t, layer) {
    const nodes = [[-120, -130], [130, -90], [-40, 150], [150, 120]];
    if (layer === 0) {
      c.strokeStyle = "rgba(233,226,208,.28)"; c.lineWidth = 1.5; c.setLineDash([5, 9]); c.lineDashOffset = t * 26;
      c.beginPath(); for (const n of nodes) { c.moveTo(p.x + n[0], p.y + n[1]); c.lineTo(p.x, p.y); } c.stroke(); c.setLineDash([]);
    } else {
      nodes.forEach((n, i) => { const x = p.x + n[0], y = p.y + n[1]; c.fillStyle = SH; c.fillRect(x - 13, y - 9, 34, 30); c.fillStyle = C.roofB; c.fillRect(x - 17, y - 15, 34, 30); c.fillStyle = i % 2 ? "rgba(240,162,59,.6)" : "rgba(233,226,208,.5)"; c.fillRect(x - 11, y - 9, 8, 5); });
      c.fillStyle = SH; disc(c, p.x + 6, p.y + 8, 30); c.fill();
      c.fillStyle = "#2c373c"; c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.52; c.lineTo(p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 30); } c.closePath(); c.fill();
      c.strokeStyle = "rgba(240,162,59,.6)"; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = C.amber; disc(c, p.x, p.y, 4); c.fill();
    }
  },
  campole(c, p, t, layer) {
    const aim = (p.sg > 0 ? Math.PI : 0) + 0.5 * Math.sin(t * 0.6 + p.ph) + (Math.PI / 2) * (p.sg > 0 ? 0.35 : -0.35);
    if (layer === 0) {
      c.fillStyle = "rgba(233,226,208,.085)"; c.beginPath(); c.moveTo(p.x, p.y); c.arc(p.x, p.y, 250, aim - 0.3, aim + 0.3); c.closePath(); c.fill();
      c.strokeStyle = "rgba(233,226,208,.12)"; c.lineWidth = 1; c.stroke();
    } else {
      c.fillStyle = SH; disc(c, p.x + 3, p.y + 4, 6); c.fill();
      c.fillStyle = "#49555b"; disc(c, p.x, p.y, 5); c.fill();
      c.save(); c.translate(p.x, p.y); c.rotate(aim); c.fillStyle = C.cream; c.fillRect(2, -3.5, 14, 7); c.fillStyle = "#11181b"; c.fillRect(13, -2.5, 3, 5); c.restore();
    }
  },
  parking(c, p, t, layer) {
    const bw = 34, x0 = p.x - (p.n * bw) / 2, y0 = p.y - 36;
    if (layer === 0) {
      c.fillStyle = "#171f23"; c.fillRect(x0 - 12, y0 - 14, p.n * bw + 24, 100);
      c.strokeStyle = "rgba(233,226,208,.22)"; c.lineWidth = 1.5; c.beginPath();
      for (let i = 0; i <= p.n; i++) { c.moveTo(x0 + i * bw, y0); c.lineTo(x0 + i * bw, y0 + 64); }
      c.stroke();
    } else p.cars.forEach((col, i) => {
      if (!col) return;
      const x = x0 + i * bw + 6, y = y0 + 8;
      c.fillStyle = SH; rr(c, x + 4, y + 5, 22, 46, 5); c.fill();
      c.fillStyle = col; rr(c, x, y, 22, 46, 5); c.fill();
      c.fillStyle = "rgba(10,14,16,.6)"; rr(c, x + 3, y + 9, 16, 9, 2); c.fill(); rr(c, x + 3, y + 32, 16, 7, 2); c.fill();
    });
  },
  hall(c, p, t, layer) {
    const x = p.x - p.w / 2, y = p.y - p.h / 2;
    if (layer === 0) {
      c.fillStyle = "#151c21"; c.fillRect(x, y, p.w, p.h);
      c.strokeStyle = "rgba(233,226,208,.05)"; c.lineWidth = 1; c.beginPath();
      for (let gx = 28; gx < p.w; gx += 28) { c.moveTo(x + gx, y); c.lineTo(x + gx, y + p.h); }
      for (let gy = 28; gy < p.h; gy += 28) { c.moveTo(x, y + gy); c.lineTo(x + p.w, y + gy); }
      c.stroke();
      c.strokeStyle = "rgba(233,226,208,.16)"; c.lineWidth = 1.5; c.strokeRect(x, y, p.w, p.h);
    } else {
      const colW = (p.w - 40) / p.rows;
      for (let r = 0; r < p.rows; r++) {
        const rx = x + 20 + r * colW + (colW - 26) / 2;
        for (let k = 0; k < 9; k++) {
          const ry = y + 60 + k * 38;
          if (ry + 32 > y + p.h - 14) break;
          c.fillStyle = SH; c.fillRect(rx + 4, ry + 5, 26, 32);
          c.fillStyle = "#283238"; c.fillRect(rx, ry, 26, 32);
          c.fillStyle = "#1a2226"; c.fillRect(rx + 3, ry + 3, 20, 26);
          const seed = r * 31 + k * 17 + p.ph * 10;
          const on = Math.sin(t * (1.5 + (seed % 3)) + seed) > -0.2;
          c.fillStyle = on ? "rgba(240,162,59,.9)" : "rgba(240,162,59,.2)"; c.fillRect(rx + 5, ry + 6, 3, 3);
          c.fillStyle = Math.sin(t * 3.1 + seed * 2) > 0.3 ? "rgba(233,226,208,.8)" : "rgba(233,226,208,.2)"; c.fillRect(rx + 11, ry + 6, 3, 3);
        }
      }
      for (let i = 0; i < 3; i++) {
        const fx = x + 50 + i * ((p.w - 100) / 2), fy = y + 30;
        c.fillStyle = "#222b30"; disc(c, fx, fy, 15); c.fill();
        c.strokeStyle = "rgba(233,226,208,.3)"; c.lineWidth = 2; c.beginPath();
        for (let b = 0; b < 3; b++) { const a = t * 3 + i + (b * TAU) / 3; c.moveTo(fx, fy); c.lineTo(fx + Math.cos(a) * 12, fy + Math.sin(a) * 12); }
        c.stroke();
      }
    }
  },
  pylon(c, p, t, layer) {
    const x2 = p.x + p.span;
    if (layer === 1) {
      for (const x of [p.x, x2]) {
        c.fillStyle = SH; c.fillRect(x - 9, p.y - 7, 26, 26);
        c.strokeStyle = "#56636a"; c.lineWidth = 2; c.strokeRect(x - 12, p.y - 12, 24, 24);
        c.beginPath(); c.moveTo(x - 12, p.y - 12); c.lineTo(x + 12, p.y + 12); c.moveTo(x + 12, p.y - 12); c.lineTo(x - 12, p.y + 12); c.stroke();
      }
    } else {
      c.lineWidth = 1.2;
      for (const dy of [-8, 0, 8]) {
        c.strokeStyle = "rgba(0,0,0,.25)"; c.beginPath(); c.moveTo(p.x + 6, p.y + dy + 9); c.lineTo(x2 + 6, p.y + dy + 9); c.stroke();
        c.strokeStyle = "rgba(233,226,208,.34)"; c.beginPath(); c.moveTo(p.x, p.y + dy); c.lineTo(x2, p.y + dy); c.stroke();
      }
    }
  },
  plot(c, p) {
    const x = p.x - p.w / 2, y = p.y - p.h / 2;
    c.strokeStyle = "rgba(233,226,208,.26)"; c.lineWidth = 1.5;
    c.fillStyle = "rgba(233,226,208,.025)";
    if (p.phone) {
      rr(c, x, y, p.w, p.h, 12); c.fill(); c.stroke();
      c.strokeStyle = "rgba(233,226,208,.16)"; c.lineWidth = 1;
      c.strokeRect(x + 10, y + 22, p.w - 20, 40); c.strokeRect(x + 10, y + 70, p.w - 20, 14); c.strokeRect(x + 10, y + 92, p.w - 20, 14);
      c.beginPath(); c.moveTo(x + p.w / 2 - 10, y + 10); c.lineTo(x + p.w / 2 + 10, y + 10); c.stroke();
      c.fillStyle = "rgba(240,162,59,.4)"; c.fillRect(x + 10, y + p.h - 30, p.w - 20, 12);
    } else {
      rr(c, x, y, p.w, p.h, 5); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(x, y + 20); c.lineTo(x + p.w, y + 20); c.stroke();
      c.fillStyle = "rgba(233,226,208,.3)"; for (let i = 0; i < 3; i++) { disc(c, x + 12 + i * 10, y + 10, 2.4); c.fill(); }
      c.strokeStyle = "rgba(233,226,208,.16)"; c.lineWidth = 1; c.setLineDash([4, 4]);
      c.strokeRect(x + 14, y + 34, p.w * 0.5, 52); c.strokeRect(x + 26 + p.w * 0.5, y + 34, p.w * 0.5 - 40, 22); c.strokeRect(x + 26 + p.w * 0.5, y + 64, p.w * 0.5 - 40, 22);
      c.setLineDash([]);
      for (let i = 0; i < 3; i++) c.strokeRect(x + 14 + i * ((p.w - 28) / 3), y + 100, (p.w - 28) / 3 - 8, p.h - 114);
      c.fillStyle = "rgba(240,162,59,.4)"; c.fillRect(x + 22, y + 68, 46, 10);
    }
    c.fillStyle = "rgba(233,226,208,.4)";
    for (const [cx, cy] of [[x, y], [x + p.w, y], [x, y + p.h], [x + p.w, y + p.h]]) c.fillRect(cx - 2.5, cy - 2.5, 5, 5);
  },
  mats(c, p) {
    for (let i = 0; i < 3; i++) { const x = p.x + i * 30 - 40, y = p.y + (i % 2) * 14; c.fillStyle = SH; c.fillRect(x + 4, y + 5, 24, 40); c.fillStyle = ["#4b4436", "#3a4348", "#55402c"][i]; c.fillRect(x, y, 24, 40); c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = 1; c.strokeRect(x + 3, y + 3, 18, 34); }
  },
  tcrane(c, p, t, layer) {
    const a = p.ph + 0.5 * Math.sin(t * 0.18 + p.ph), dx = Math.cos(a), dy = Math.sin(a);
    if (layer === 1) {
      c.strokeStyle = "rgba(0,0,0,.28)"; c.lineWidth = 9; c.beginPath(); c.moveTo(p.x + 14 - dx * 70, p.y + 18 - dy * 70); c.lineTo(p.x + 14 + dx * p.len, p.y + 18 + dy * p.len); c.stroke();
      c.fillStyle = "#30393d"; c.fillRect(p.x - 22, p.y - 22, 44, 44);
      c.strokeStyle = "rgba(233,226,208,.18)"; c.lineWidth = 1.5; c.strokeRect(p.x - 22, p.y - 22, 44, 44);
    } else {
      c.strokeStyle = "#b98a2c"; c.lineWidth = 7; c.beginPath(); c.moveTo(p.x - dx * 70, p.y - dy * 70); c.lineTo(p.x + dx * p.len, p.y + dy * p.len); c.stroke();
      c.strokeStyle = "rgba(13,20,23,.55)"; c.lineWidth = 1.5; c.setLineDash([2, 10]); c.beginPath(); c.moveTo(p.x - dx * 70, p.y - dy * 70); c.lineTo(p.x + dx * p.len, p.y + dy * p.len); c.stroke(); c.setLineDash([]);
      c.fillStyle = "#3b464b"; c.fillRect(p.x - dx * 62 - 13, p.y - dy * 62 - 13, 26, 26);
      c.fillStyle = "#d0a03a"; c.fillRect(p.x - 11, p.y - 11, 22, 22);
      const h = p.len * (0.55 + 0.25 * Math.sin(t * 0.25 + p.ph));
      c.fillStyle = "#1a2023"; disc(c, p.x + dx * h, p.y + dy * h, 5); c.fill();
    }
  },
  lawn(c, p) {
    const x = p.x - p.w / 2, y = p.y - p.h / 2;
    c.fillStyle = "#12241e"; rr(c, x, y, p.w, p.h, 10); c.fill();
    c.strokeStyle = "rgba(233,226,208,.12)"; c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = "#1e2a28"; c.lineWidth = 12; c.beginPath(); c.moveTo(x + 8, y + 8); c.lineTo(x + p.w - 8, y + p.h - 8); c.moveTo(x + p.w - 8, y + 8); c.lineTo(x + 8, y + p.h - 8); c.stroke();
    c.fillStyle = "#1e2a28"; disc(c, p.x, p.y, 34); c.fill();
    c.strokeStyle = "rgba(233,226,208,.16)"; c.lineWidth = 1.5; disc(c, p.x, p.y, 20); c.stroke();
  },
  plaza(c, p) {
    c.fillStyle = "#172024"; disc(c, p.x, p.y, p.rad); c.fill();
    c.lineWidth = 1.5;
    for (let k = 1; k <= 3; k++) { c.strokeStyle = `rgba(233,226,208,${0.08 + k * 0.04})`; disc(c, p.x, p.y, (p.rad * k) / 3.3); c.stroke(); }
    c.fillStyle = "#0f2a30"; disc(c, p.x, p.y, 16); c.fill();
  },
  boat(c, p) {
    c.save(); c.translate(p.x, p.y); c.rotate(p.ph);
    c.fillStyle = "#2b3a40"; c.beginPath(); c.moveTo(0, -26); c.quadraticCurveTo(13, -8, 10, 22); c.lineTo(-10, 22); c.quadraticCurveTo(-13, -8, 0, -26); c.fill();
    c.strokeStyle = "rgba(233,226,208,.22)"; c.lineWidth = 1; c.stroke();
    c.fillStyle = "rgba(240,162,59,.7)"; disc(c, 0, 8, 2); c.fill();
    c.restore();
  },
  lighthouse(c, p, t, layer) {
    if (layer === 1) {
      c.fillStyle = "#1a2327"; disc(c, p.x, p.y, 46); c.fill();
      c.strokeStyle = "rgba(233,226,208,.22)"; c.lineWidth = 1.5; disc(c, p.x, p.y, 46); c.stroke();
      c.fillStyle = SH; disc(c, p.x + 8, p.y + 11, 24); c.fill();
      c.fillStyle = C.cream; disc(c, p.x, p.y, 24); c.fill();
      c.fillStyle = C.red; disc(c, p.x, p.y, 17); c.fill();
      c.fillStyle = C.cream; disc(c, p.x, p.y, 10); c.fill();
    } else {
      const a = t * 0.5;
      for (const o of [0, Math.PI]) {
        c.fillStyle = "rgba(240,200,130,.075)"; c.beginPath(); c.moveTo(p.x, p.y); c.arc(p.x, p.y, 820, a + o - 0.11, a + o + 0.11); c.closePath(); c.fill();
      }
      c.fillStyle = "#fff3d6"; disc(c, p.x, p.y, 5); c.fill();
    }
  },
  lamp(c, p) {
    c.fillStyle = SH; disc(c, p.x + 3, p.y + 4, 4); c.fill();
    c.strokeStyle = "#4d595f"; c.lineWidth = 2.5; c.lineCap = "round"; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.sg * 30, p.y); c.stroke();
    c.fillStyle = "#59666c"; disc(c, p.x, p.y, 3.5); c.fill();
    c.fillStyle = "#ffd9a0"; c.fillRect(p.x - p.sg * 30 - 4, p.y - 2.5, 8, 5);
  },
};
