// The ride: a top-down canvas scene. One control (throttle), a camera that follows,
// and barrier gates that stop the bike until the panel for that checkpoint is closed.
import { buildWorld, roadX, roadSlope, DRAW, LAYERS, C, HALF, S0, STOP } from "./world.js";

const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const VMAX = 600, ACC = 520, COAST = 380, BRAKE = 1300, GATE_DEC = 820;

function sprite(w, h, paint) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h); return c;
}

export function createGame(canvas, { phaseIds, titles, onArrive, onTick }) {
  const ctx = canvas.getContext("2d", { alpha: false });
  const world = buildWorld(phaseIds);
  const { cps, zones, props, waters, end } = world;
  const input = { throttle: false, brake: false };
  const st = { s: S0 - 46, v: 0, lean: 0, camS: S0 - 6, camX: 0, shift: 0, shiftT: 0, zoom: 1, t: 0, waiting: -1, tween: null, running: false, rain: false, boot: 0 };
  let W = 0, H = 0, dpr = 1, base = 1, anchor = 0.68, raf = 0, last = 0;
  const trail = [];

  const pool = sprite(256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, "rgba(240,170,80,.30)"); gr.addColorStop(0.45, "rgba(240,162,59,.10)"); gr.addColorStop(1, "rgba(240,162,59,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  });
  const cone = sprite(260, 420, (g) => {
    const gr = g.createLinearGradient(0, 420, 0, 0);
    gr.addColorStop(0, "rgba(255,236,196,.42)"); gr.addColorStop(0.35, "rgba(255,230,180,.16)"); gr.addColorStop(1, "rgba(255,230,180,0)");
    g.fillStyle = gr; g.beginPath(); g.moveTo(122, 420); g.lineTo(138, 420); g.quadraticCurveTo(250, 200, 260, 0); g.lineTo(0, 0); g.quadraticCurveTo(10, 200, 122, 420); g.fill();
  });
  let vignette = null;

  function resize() {
    const r = canvas.getBoundingClientRect();
    W = Math.max(320, r.width); H = Math.max(320, r.height);
    dpr = Math.min(window.devicePixelRatio || 1, W < 700 ? 2 : 1.75);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    base = clamp(Math.min(W, H * 1.25) / 1000, 0.6, 1.2);
    anchor = W < 700 ? 0.66 : 0.62;
    vignette = sprite(64, 64, (g) => {
      const gr = g.createRadialGradient(32, 34, 14, 32, 32, 46);
      gr.addColorStop(0, "rgba(6,10,12,0)"); gr.addColorStop(1, "rgba(6,10,12,.5)");
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    });
    if (!st.running) draw();
  }

  const zoneAt = (s) => zones.find((z) => s < z.to) || zones[zones.length - 1];
  const nextGate = () => { for (let i = 1; i < cps.length; i++) if (!cps[i].cleared && cps[i].s - STOP >= st.s - 1) return i; return -1; };

  function update(dt) {
    st.t += dt; st.boot = Math.min(1, st.boot + dt / 1.1);
    for (const c of cps) if (c.kind !== "start") c.open += ((c.cleared ? 1 : 0) - c.open) * (1 - Math.exp(-dt * 5));
    if (st.tween) {
      const tw = st.tween; tw.k = Math.min(1, tw.k + dt / tw.dur);
      const e = tw.k < 0.5 ? 4 * tw.k ** 3 : 1 - (-2 * tw.k + 2) ** 3 / 2;
      st.s = tw.from + (tw.to - tw.from) * e; st.v = 0; trail.length = 0;
      st.camS = st.s + 40; st.camX = roadX(st.camS + 60) * 0.9;
      if (tw.k >= 1) { st.tween = null; tw.done && tw.done(); }
    } else {
      const go = input.throttle && st.waiting < 0;
      if (go) st.v += ACC * dt; else st.v -= (input.brake ? BRAKE : COAST) * dt;
      st.v = clamp(st.v, 0, VMAX);
      const gi = nextGate(), limit = gi > 0 ? cps[gi].s - STOP : end;
      const d = limit - st.s;
      st.v = Math.min(st.v, Math.sqrt(2 * GATE_DEC * Math.max(d, 0)) + (go && d > 0 ? 14 : 0));
      st.s += st.v * dt;
      if (st.s >= limit - 0.5 && d < 40) {
        st.s = limit; st.v = 0;
        if (gi > 0 && st.waiting !== gi) { st.waiting = gi; onArrive(gi); }
      }
      const curv = (Math.atan(roadSlope(st.s + 30)) - Math.atan(roadSlope(st.s - 30))) / 60;
      st.lean += (clamp(curv * st.v * 2.6, -1, 1) - st.lean) * (1 - Math.exp(-dt * 7));
      const k = 1 - Math.exp(-dt * 5);
      st.camS += (st.s + 40 + st.v * 0.3 - st.camS) * k;
      st.camX += (roadX(st.camS + 60) * 0.9 - st.camX) * k;
      if (st.v > 60) { trail.push({ s: st.s - 38, x: roadX(st.s - 38) }); if (trail.length > 16) trail.shift(); }
      else if (trail.length) trail.shift();
    }
    st.zoom += ((1 - 0.07 * (st.v / VMAX)) - st.zoom) * (1 - Math.exp(-dt * 3));
    st.shift += (st.shiftT - st.shift) * (1 - Math.exp(-dt * 7));
    const gi = nextGate();
    onTick && onTick({ s: st.s, v: st.v, frac: clamp((st.s - S0) / (cps[cps.length - 1].s - S0), 0, 1), gate: gi, dist: gi > 0 ? cps[gi].s - STOP - st.s : 0, atEnd: st.s >= end - 1 });
  }

  function roadText(cp, idx) {
    const a = Math.atan(roadSlope(cp.s - 300));
    ctx.save(); ctx.translate(roadX(cp.s - 300), -(cp.s - 300)); ctx.rotate(a);
    ctx.textAlign = "center"; ctx.fillStyle = "rgba(233,226,208,.5)";
    const label = cp.kind === "finish" ? "FINISH" : String(idx).padStart(2, "0");
    ctx.font = `600 ${cp.kind === "finish" ? 44 : 76}px "Barlow Condensed", "Arial Narrow", sans-serif`;
    ctx.fillText(label, 0, -8);
    const words = (cp.kind === "finish" ? "Contact" : titles[idx - 1] || "").toUpperCase().split(" ");
    ctx.font = '600 21px "Barlow Condensed", "Arial Narrow", sans-serif';
    const lines = []; let cur = "";
    for (const w of words) { const nx = cur ? cur + " " + w : w; if (cur && ctx.measureText(nx).width > 122) { lines.push(cur); cur = w; } else cur = nx; }
    if (cur) lines.push(cur);
    lines.forEach((l, i) => ctx.fillText(l, 0, 22 + i * 24));
    ctx.restore();
  }

  function gate(cp, layer) {
    const a = Math.atan(roadSlope(cp.s));
    ctx.save(); ctx.translate(roadX(cp.s), -cp.s); ctx.rotate(a);
    const px = HALF + 16;
    if (layer === 0) {
      ctx.fillStyle = "rgba(233,226,208,.7)"; ctx.fillRect(-HALF + 10, 22, 2 * HALF - 20, 5);
    } else if (layer === 1) {
      const len = (2 * HALF + 6) * (1 - 0.86 * cp.open);
      ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.fillRect(-px + 6, 6, len, 7);
      ctx.fillStyle = C.cream; ctx.fillRect(-px + 4, -3.5, len, 7);
      ctx.fillStyle = C.red; for (let x = 10; x < len - 8; x += 28) ctx.fillRect(-px + 4 + x, -3.5, 14, 7);
      for (const sx of [-px, px]) { ctx.fillStyle = "rgba(0,0,0,.34)"; ctx.fillRect(sx - 5, -3, 22, 22); ctx.fillStyle = "#39464c"; ctx.fillRect(sx - 11, -11, 22, 22); ctx.strokeStyle = "rgba(233,226,208,.25)"; ctx.lineWidth = 1.5; ctx.strokeRect(sx - 11, -11, 22, 22); }
    } else {
      ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(-px + 8, -22, 2 * px, 12);
      ctx.fillStyle = "#2f3a40"; ctx.fillRect(-px, -36, 2 * px, 12);
      ctx.strokeStyle = "rgba(233,226,208,.2)"; ctx.lineWidth = 1; ctx.strokeRect(-px, -36, 2 * px, 12);
      const lit = cp.open > 0.5;
      for (let i = -2; i <= 2; i++) { ctx.fillStyle = lit ? "#f6c06a" : i % 2 ? "rgba(200,69,46,.9)" : "rgba(200,69,46,.45)"; ctx.fillRect(i * 30 - 5, -32, 10, 4); }
    }
    ctx.restore();
  }

  function bike() {
    const a = Math.atan(roadSlope(st.s)), x = roadX(st.s), y = -st.s, L = st.lean;
    // tail-light trail
    if (trail.length > 2) {
      ctx.lineCap = "round";
      for (let i = 1; i < trail.length; i++) {
        const p = trail[i - 1], q = trail[i], al = (i / trail.length) * 0.5 * (st.v / VMAX);
        ctx.strokeStyle = `rgba(214,72,46,${al})`; ctx.lineWidth = 1 + (i / trail.length) * 3;
        ctx.beginPath(); ctx.moveTo(p.x, -p.s); ctx.lineTo(q.x, -q.s); ctx.stroke();
      }
    }
    ctx.save(); ctx.translate(x, y); ctx.rotate(a + L * 0.07);
    // headlight on the road
    const flick = st.boot < 1 ? (st.boot > 0.35 && Math.sin(st.boot * 60) > -0.3 ? st.boot : 0) : 1;
    ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = flick;
    ctx.drawImage(cone, -130, -42 - 420, 260, 420);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
    ctx.scale(1.18, 1.18);
    // shadow
    ctx.fillStyle = "rgba(0,0,0,.4)"; ctx.beginPath(); ctx.ellipse(6 + L * 3, 7, 15, 36, 0, 0, TAU); ctx.fill();
    ctx.transform(1 - Math.abs(L) * 0.1, 0, 0, 1, L * 2, 0);
    // tyres
    ctx.fillStyle = "#07090a"; ctx.beginPath(); ctx.roundRect(-5.5, 16, 11, 22, 4); ctx.fill(); ctx.beginPath(); ctx.roundRect(-4.5, -37, 9, 20, 4); ctx.fill();
    // exhaust, frame
    ctx.strokeStyle = "#7d868b"; ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(9, 10); ctx.lineTo(10.5, 31); ctx.stroke();
    ctx.fillStyle = "#1b2125"; ctx.beginPath(); ctx.roundRect(-6, 20, 12, 13, 3); ctx.fill();
    ctx.fillStyle = "#d8442f"; ctx.fillRect(-4, 32, 8, 3);
    // fork and headlight
    ctx.strokeStyle = "#8b949a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, -30); ctx.lineTo(-5, -16); ctx.moveTo(4, -30); ctx.lineTo(5, -16); ctx.stroke();
    ctx.fillStyle = "#b5381f"; ctx.beginPath(); ctx.roundRect(-5, -31, 10, 9, 4); ctx.fill();
    ctx.fillStyle = "#fff1cf"; ctx.beginPath(); ctx.ellipse(0, -26, 4, 2.6, 0, 0, TAU); ctx.fill();
    // tank
    ctx.fillStyle = "#b5381f"; ctx.beginPath(); ctx.ellipse(0, -7, 8.5, 13, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(233,226,208,.85)"; ctx.fillRect(-1, -19, 2, 22);
    // handlebars
    ctx.strokeStyle = "#0e1214"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-17, -14); ctx.quadraticCurveTo(0, -20, 17, -14); ctx.stroke();
    ctx.fillStyle = "#59646a"; ctx.beginPath(); ctx.arc(-17, -19, 2.4, 0, TAU); ctx.arc(17, -19, 2.4, 0, TAU); ctx.fill();
    // rider: shifts into the curve
    ctx.translate(L * 3.5, 0);
    ctx.fillStyle = "#1a2731"; ctx.beginPath(); ctx.ellipse(-9.5, 6, 4.3, 10, 0.12, 0, TAU); ctx.ellipse(9.5, 6, 4.3, 10, -0.12, 0, TAU); ctx.fill();
    ctx.strokeStyle = "#2a3035"; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(-9, 1); ctx.lineTo(-16, -13); ctx.moveTo(9, 1); ctx.lineTo(16, -13); ctx.stroke();
    ctx.fillStyle = "#0e1214"; ctx.beginPath(); ctx.arc(-16.5, -14, 3, 0, TAU); ctx.arc(16.5, -14, 3, 0, TAU); ctx.fill();
    ctx.fillStyle = "#2a3035"; ctx.beginPath(); ctx.ellipse(0, 6, 12, 12.5, 0, 0, TAU); ctx.fill();
    // backpack
    ctx.fillStyle = "#454d52"; ctx.beginPath(); ctx.roundRect(-7.5, 4, 15, 15, 4); ctx.fill();
    ctx.strokeStyle = "rgba(240,162,59,.9)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-4, 9); ctx.lineTo(4, 9); ctx.stroke();
    // helmet
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.arc(1.5, -3, 9, 0, TAU); ctx.fill();
    ctx.fillStyle = C.cream; ctx.beginPath(); ctx.arc(0, -5, 8.6, 0, TAU); ctx.fill();
    ctx.fillStyle = "#b5381f"; ctx.fillRect(-1.3, -13.4, 2.6, 16.6);
    ctx.fillStyle = "#12181b"; ctx.beginPath(); ctx.arc(0, -5, 8.6, -Math.PI * 0.82, -Math.PI * 0.18); ctx.quadraticCurveTo(0, -9.5, -7.1, -9.9); ctx.fill();
    ctx.restore();
  }

  function draw() {
    if (!W) return;
    const sc = base * st.zoom, t = st.t;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sTop = st.camS + (H * anchor) / sc, sBot = st.camS - (H * (1 - anchor)) / sc;
    const ox = W / 2 + st.shift;
    const xMin = st.camX - ox / sc, xMax = st.camX + (W - ox) / sc;
    // ground
    const g = ctx.createLinearGradient(0, 0, 0, H), pos = (s) => clamp((sTop - s) / (sTop - sBot), 0, 1);
    g.addColorStop(0, zoneAt(sTop).ground); g.addColorStop(1, zoneAt(sBot).ground);
    for (let i = 0; i < zones.length - 1; i++) { const b = zones[i].to; if (b > sBot - 200 && b < sTop + 200) { g.addColorStop(pos(b + 180), zones[i + 1].ground); g.addColorStop(pos(b - 180), zones[i].ground); } }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * (ox - st.camX * sc), dpr * (H * anchor + st.camS * sc));
    // survey ticks
    ctx.strokeStyle = "rgba(233,226,208,.07)"; ctx.lineWidth = 1; ctx.beginPath();
    for (let gy = Math.floor(sBot / 240) * 240; gy < sTop; gy += 240) for (let gx = Math.floor(xMin / 240) * 240; gx < xMax; gx += 240) { ctx.moveTo(gx - 5, -gy); ctx.lineTo(gx + 5, -gy); ctx.moveTo(gx, -gy - 5); ctx.lineTo(gx, -gy + 5); }
    ctx.stroke();
    // water
    for (const w of waters) {
      const a = Math.max(w.from, sBot - 40), b = Math.min(w.to, sTop + 40);
      if (b <= a) continue;
      ctx.beginPath();
      const far = w.side * 9000;
      ctx.moveTo(far, -a);
      for (let s = a; s <= b; s += 30) ctx.lineTo(roadX(s) + w.side * w.off(s), -s);
      ctx.lineTo(roadX(b) + w.side * w.off(b), -b); ctx.lineTo(far, -b); ctx.closePath();
      ctx.fillStyle = C.water; ctx.fill();
      ctx.strokeStyle = "rgba(233,226,208,.2)"; ctx.lineWidth = 2; ctx.beginPath();
      for (let s = a; s <= b; s += 30) { const x = roadX(s) + w.side * w.off(s); s === a ? ctx.moveTo(x, -s) : ctx.lineTo(x, -s); }
      ctx.stroke();
      ctx.strokeStyle = "rgba(233,226,208,.09)"; ctx.lineWidth = 1.2; ctx.beginPath();
      for (let gy = Math.floor(a / 84) * 84; gy < b; gy += 84) {
        const edge = roadX(gy) + w.side * w.off(gy);
        for (let k = 0; k < 9; k++) {
          const x = edge + w.side * (46 + k * 118 + ((gy / 84) % 2) * 50) + Math.sin(t * 0.6 + gy + k) * 6;
          if (x < xMin - 30 || x > xMax + 30) continue;
          ctx.moveTo(x - 12, -gy); ctx.quadraticCurveTo(x, -gy - 5, x + 12, -gy);
        }
      }
      ctx.stroke();
    }
    // visible props
    const vis = [];
    for (const p of props) { if (p.s + p.r < sBot) continue; if (p.s - p.r > sTop) break; if (p.x + p.r + 200 < xMin || p.x - p.r - 200 > xMax) continue; vis.push(p); }
    const layer = (n) => { for (const p of vis) if (LAYERS[p.k].includes(n)) DRAW[p.k](ctx, p, t, n); };
    layer(0);

    // road
    const s0 = Math.max(-1400, Math.floor((sBot - 80) / 24) * 24), s1 = Math.min(end, sTop + 80);
    if (s1 > s0) {
      const path = (off) => { ctx.beginPath(); for (let s = s0; s <= s1 + 23; s += 24) { const ss = Math.min(s, s1), sl = roadSlope(ss), n = off / Math.hypot(1, sl); const x = roadX(ss) + n, y = -ss + n * sl; s === s0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } };
      ctx.lineJoin = "round"; ctx.lineCap = "butt";
      path(0); ctx.strokeStyle = C.verge; ctx.lineWidth = 2 * HALF + 40; ctx.stroke();
      ctx.strokeStyle = C.asphalt; ctx.lineWidth = 2 * HALF; ctx.stroke();
      if (sTop > end - 200) {
        ctx.fillStyle = C.verge; ctx.beginPath(); ctx.arc(0, -(end + 96), 150, 0, TAU); ctx.fill();
        ctx.fillStyle = C.asphalt; ctx.beginPath(); ctx.arc(0, -(end + 96), 130, 0, TAU); ctx.fill();
        ctx.strokeStyle = "rgba(233,226,208,.3)"; ctx.lineWidth = 2; ctx.setLineDash([14, 14]); ctx.beginPath(); ctx.arc(0, -(end + 96), 88, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
      ctx.strokeStyle = "rgba(233,226,208,.42)"; ctx.lineWidth = 2.5;
      path(HALF - 9); ctx.stroke(); path(-(HALF - 9)); ctx.stroke();
      ctx.strokeStyle = "rgba(240,190,110,.55)"; ctx.lineWidth = 3; ctx.beginPath();
      for (let s = Math.floor(s0 / 64) * 64; s < s1 - 30; s += 64) { ctx.moveTo(roadX(s), -s); ctx.lineTo(roadX(s + 28), -(s + 28)); }
      ctx.stroke();
    }
    // start line
    if (sBot < S0 + 60) {
      for (let r = 0; r < 2; r++) for (let k = 0; k < 12; k++) { ctx.fillStyle = (r + k) % 2 ? "rgba(233,226,208,.75)" : "rgba(233,226,208,.12)"; ctx.fillRect(-HALF + 6 + k * ((2 * HALF - 12) / 12), -S0 - 12 + r * 12, (2 * HALF - 12) / 12, 12); }
    }
    cps.forEach((cp, i) => { if (i && cp.s > sBot - 400 && cp.s < sTop + 400) { roadText(cp, i); gate(cp, 0); } });

    bike();
    layer(1);
    cps.forEach((cp, i) => { if (i && cp.s > sBot - 100 && cp.s < sTop + 100) gate(cp, 1); });
    // lamp pools
    ctx.globalCompositeOperation = "lighter";
    for (const p of vis) if (p.k === "lamp") ctx.drawImage(pool, p.x - p.sg * 46 - 170, p.y - 170, 340, 340);
    cps.forEach((cp, i) => { if (i && cp.s > sBot - 200 && cp.s < sTop + 200) ctx.drawImage(pool, roadX(cp.s) - 190, -cp.s - 200, 380, 380); });
    ctx.globalCompositeOperation = "source-over";
    layer(2);
    cps.forEach((cp, i) => { if (i && cp.s > sBot - 100 && cp.s < sTop + 100) gate(cp, 2); });

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (st.rain) {
      ctx.strokeStyle = "rgba(200,215,225,.16)"; ctx.lineWidth = 1; ctx.beginPath();
      for (let i = 0; i < 90; i++) { const x = ((i * 137.5 + t * 260) % (W + 80)) - 40, y = ((i * 71.3 + t * 1100) % (H + 60)) - 30; ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 22); }
      ctx.stroke();
    }
    if (vignette) ctx.drawImage(vignette, 0, 0, W, H);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    update(dt); draw();
  }

  return {
    input, state: st, cps, resize,
    start() { if (st.running) return; st.running = true; last = performance.now(); raf = requestAnimationFrame(frame); },
    stop() { st.running = false; cancelAnimationFrame(raf); },
    renderOnce() { draw(); },
    setShift(px) { st.shiftT = px; },
    toggleRain() { st.rain = !st.rain; return st.rain; },
    release(i) { if (cps[i]) { cps[i].cleared = true; } if (st.waiting === i) st.waiting = -1; },
    // Move straight to a checkpoint (0 = start line). Gates ahead close again.
    jumpTo(i, instant, done) {
      cps.forEach((c, k) => { if (k) c.cleared = k < i; });
      st.waiting = -1;
      const to = i === 0 ? S0 - 46 : cps[i].s - STOP;
      const finish = () => { if (i > 0) { st.waiting = i; onArrive(i); } done && done(); };
      if (instant || Math.abs(to - st.s) < 4) { st.s = to; st.v = 0; st.camS = to + 40; st.camX = roadX(st.camS + 60) * 0.9; st.tween = null; cps.forEach((c, k) => { if (k) c.open = c.cleared ? 1 : 0; }); if (!st.running) draw(); finish(); }
      else st.tween = { from: st.s, to, k: 0, dur: clamp(Math.abs(to - st.s) / 5200, 0.7, 1.5), done: finish };
    },
  };
}
