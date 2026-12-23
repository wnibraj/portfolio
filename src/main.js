import { person, phases } from "./data.js";
import { classicHTML, startPanel, phasePanel, finishPanel, checkpoints, esc } from "./render.js";
import { createGame } from "./game.js";

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const KEY = "whn-view";
const coarse = matchMedia("(pointer: coarse)").matches;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const narrow = matchMedia("(max-width: 820px)");
const stops = checkpoints();
let mode = root.classList.contains("mode-ride") ? "ride" : "classic";
let game = null, sheetIndex = -1, lastFocus = null, sheetOpener = null, moved = false;

// ---- classic view ------------------------------------------------------------
$("main").innerHTML = classicHTML();

function markMissing(img) { const a = img.closest(".shot"); if (a) a.classList.add("is-missing"); }
document.addEventListener("error", (e) => { if (e.target instanceof HTMLImageElement) markMissing(e.target); }, true);
function sweepImages(scope) { scope.querySelectorAll(".shot img").forEach((img) => { if (img.complete && img.naturalWidth === 0 && img.currentSrc) markMissing(img); }); }
sweepImages(document);

// ---- lightbox ----------------------------------------------------------------
const lb = $("lightbox");
let lbList = [], lbAt = 0;
function lbShow(i) {
  lbAt = (i + lbList.length) % lbList.length;
  const a = lbList[lbAt], img = $("lb-img");
  $("lb-stage").classList.remove("tall");
  img.onload = () => $("lb-stage").classList.toggle("tall", img.naturalHeight / img.naturalWidth > 1.5 && !a.classList.contains("shot-phone") || img.naturalHeight / img.naturalWidth > 2.6);
  $("lb-stage").classList.remove("zoom"); $("lb-full").href = a.href;
  img.src = a.href; img.alt = a.querySelector("img")?.alt || "";
  $("lb-cap").textContent = a.dataset.cap || "";
  const rec = $("lb-rec"); rec.hidden = !a.dataset.rec; rec.textContent = a.dataset.rec || "";
  $("lb-count").textContent = lbList.length > 1 ? `${lbAt + 1} / ${lbList.length}` : "";
  $("lb-prev").hidden = $("lb-next").hidden = lbList.length < 2;
  $("lb-stage").scrollTop = 0;
}
document.addEventListener("click", (e) => {
  const a = e.target.closest?.("a.shot");
  if (!a) return;
  e.preventDefault();
  if (a.classList.contains("is-missing")) return;
  lbList = [...a.closest("figure").querySelectorAll("a.shot:not(.is-missing)")];
  lastFocus = a;
  lbShow(lbList.indexOf(a)); lb.showModal(); $("lb-close").focus();
});
$("lb-prev").onclick = () => lbShow(lbAt - 1);
$("lb-next").onclick = () => lbShow(lbAt + 1);
$("lb-close").onclick = () => lb.close();
// Tap the image to see it at full width (pan by scrolling); useful for wide screens on phones.
$("lb-img").addEventListener("click", () => $("lb-stage").classList.toggle("zoom"));
lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });
lb.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") lbShow(lbAt - 1); if (e.key === "ArrowRight") lbShow(lbAt + 1); });
lb.addEventListener("close", () => { $("lb-img").removeAttribute("src"); lastFocus?.focus?.(); });

// ---- sound (off until asked for) ----------------------------------------------
const audio = { on: false, ctx: null, osc: null, gain: null };
function soundOn() {
  if (!audio.ctx) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = (audio.ctx = new AC()), f = c.createBiquadFilter();
    audio.osc = c.createOscillator(); audio.gain = c.createGain();
    audio.osc.type = "sawtooth"; f.type = "lowpass"; f.frequency.value = 420; audio.gain.gain.value = 0;
    audio.osc.connect(f).connect(audio.gain).connect(c.destination); audio.osc.start();
  }
  audio.ctx.resume();
}
function blip(freqs, type = "sine", vol = 0.07, len = 0.5) {
  if (!audio.on || !audio.ctx) return;
  const c = audio.ctx, now = c.currentTime;
  freqs.forEach((f, i) => {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, now + i * 0.11); g.gain.linearRampToValueAtTime(vol, now + i * 0.11 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.11 + len);
    o.connect(g).connect(c.destination); o.start(now + i * 0.11); o.stop(now + i * 0.11 + len + 0.05);
  });
}
function setSound(on) {
  audio.on = on; if (on) soundOn(); else if (audio.gain) audio.gain.gain.value = 0;
  const b = $("sound"); b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "Sound on" : "Sound off";
}

// ---- ride ---------------------------------------------------------------------
const sheet = $("sheet"), sheetBody = $("sheet-body");

function buildRideUI() {
  $("brand").innerHTML = `<strong>${esc(person.name)}</strong><span>${esc(person.role)}</span>`;
  $("start").innerHTML = `<h1 id="start-name">${esc(person.name)}</h1>
<p class="start-role">${esc(person.role)}, ${esc(person.company)}<span>${esc(person.location)}</span></p>
<p class="tagline">${esc(person.tagline)}</p>
<p class="start-how">${coarse ? "Press and hold anywhere to ride." : "Hold <kbd>Space</kbd> to ride."} Each barrier is a chapter of my work.</p>
<p class="start-actions"><button type="button" class="hud-btn" id="about">Read the introduction</button><button type="button" class="hud-btn" id="skip2">Skip the ride, show the page</button></p>`;
  $("strip").innerHTML = `<div class="strip-track" aria-hidden="true"><i id="strip-fill"></i><b id="strip-bike"></b></div><ol>${stops.map((s, i) => `<li><button type="button" data-i="${i}" aria-label="${esc(s.label === s.title ? s.label : `${s.label}: ${s.title}`)}"><span class="s-dot"></span><span class="s-no">${esc(s.short)}</span><span class="s-label">${esc(i === 0 ? "Introduction" : s.title)}</span></button></li>`).join("")}</ol>`;
  $("strip").style.setProperty("--n", stops.length);
  $("strip").addEventListener("click", (e) => { const b = e.target.closest("button[data-i]"); if (b) goTo(+b.dataset.i); });
  $("about").onclick = () => openSheet(0);
  $("skip2").onclick = () => setMode("classic", true);
}

function setHint(text) { const h = $("hint"); if (h.dataset.t !== text) { h.dataset.t = text; h.innerHTML = text; } }
const HINT = coarse ? "Press and hold to ride" : "Hold <kbd>Space</kbd> to ride";

let lastApproach = "", reached = 0;
function onTick(o) {
  if (audio.on && audio.gain) {
    audio.osc.frequency.value = 48 + o.v * 0.13;
    audio.gain.gain.value += ((o.v > 4 || game.input.throttle ? 0.018 + (o.v / 600) * 0.03 : 0) - audio.gain.gain.value) * 0.2;
  }
  const moving = o.v > 30;
  if (moving && !moved) { moved = true; }
  $("ride").classList.toggle("is-moving", moving);
  $("ride").classList.toggle("has-left", o.s > 330);
  $("strip-fill").style.transform = `scaleX(${o.frac.toFixed(4)})`;
  $("strip-bike").style.left = `${(o.frac * 100).toFixed(2)}%`;
  let text = "";
  if (o.gate > 0 && o.dist > 8 && o.dist < 1100 && sheetIndex < 0) text = `${stops[o.gate].label} <b>${esc(stops[o.gate].title)}</b> ${Math.max(10, Math.round(o.dist / 40) * 10)} m`;
  if (text !== lastApproach) { lastApproach = text; $("approach").innerHTML = text; $("approach").classList.toggle("on", !!text); }
  if (o.atEnd) setHint('End of the road. <button type="button" class="hint-btn" data-act="again">Ride it again</button>');
  else setHint(HINT);
  const r = o.gate < 0 ? stops.length - 1 : o.gate - 1;
  if (r !== reached) { reached = r; markStrip(); }
}
function markStrip() {
  $("strip").querySelectorAll("button").forEach((b, i) => { b.classList.toggle("done", i <= reached); b.toggleAttribute("aria-current", i === (sheetIndex >= 0 ? sheetIndex : -1)); });
}

function openSheet(i) {
  sheetIndex = i;
  const s = stops[i], last = i === stops.length - 1;
  sheetBody.innerHTML = i === 0 ? startPanel() : last ? finishPanel() : phasePanel(i - 1);
  $("sheet-where").innerHTML = i === 0 ? "Start line" : last ? "Finish line" : `${esc(s.label)} <span>of ${phases.length}</span>`;
  $("sheet-close-label").textContent = last ? "Close" : i === 0 ? "Start riding" : "Ride on";
  const next = stops[i + 1];
  $("sheet-foot").innerHTML = last
    ? `<button type="button" class="foot-btn" data-act="again">Ride it again</button><button type="button" class="foot-btn" data-act="classic">Open the full page</button>`
    : `<button type="button" class="foot-btn foot-go" data-act="close">${i === 0 ? "Start riding" : "Ride on"}</button><p>Next: <b>${esc(next.short)}</b> ${esc(next.title)}</p>`;
  if (!sheet.contains(document.activeElement)) sheetOpener = document.activeElement;
  sheet.hidden = false; $("veil").hidden = false;
  sheetBody.scrollTop = 0;
  requestAnimationFrame(() => { $("ride").classList.add("sheet-open"); });
  for (const el of document.querySelectorAll(".hud-top, .start, .strip, .hint")) el.inert = true;
  game.input.throttle = false; game.input.brake = false;
  game.setShift(narrow.matches ? 0 : -sheet.getBoundingClientRect().width / 2);
  $("sheet-title")?.focus({ preventScroll: true });
  sweepImages(sheetBody);
  markStrip();
  if (i > 0) blip([660, 880]);
  if (narrow.matches) setTimeout(() => { if (sheetIndex >= 0) game.stop(); }, 500);
}
function closeSheet() {
  if (sheetIndex < 0) return;
  const i = sheetIndex; sheetIndex = -1;
  $("ride").classList.remove("sheet-open");
  for (const el of document.querySelectorAll(".hud-top, .start, .strip, .hint")) el.inert = false;
  setTimeout(() => { if (sheetIndex < 0) { sheet.hidden = true; $("veil").hidden = true; sheetBody.innerHTML = ""; } }, 420);
  game.setShift(0); game.release(i);
  if (mode === "ride" && !document.hidden) game.start();
  markStrip();
  // return focus to the control that opened the panel (strip, start buttons), else to the road
  const back = sheetOpener && sheetOpener.isConnected && sheetOpener !== document.body ? sheetOpener : $("road");
  sheetOpener = null;
  back.focus({ preventScroll: true });
}
function goTo(i) {
  if (sheetIndex >= 0) { const was = sheetIndex; closeSheet(); if (was === i) return; }
  if (mode === "ride" && !document.hidden) game.start();
  if (i === 0) game.jumpTo(0, reduced.matches, () => openSheet(0));
  else game.jumpTo(i, reduced.matches);
}

function initRide() {
  if (game) return;
  buildRideUI();
  const canvas = $("road"); canvas.tabIndex = -1;
  game = createGame(canvas, { phaseIds: phases.map((p) => p.id), titles: phases.map((p) => p.title), onArrive: openSheet, onTick });
  window.__ride = game;
  addEventListener("resize", () => { if (mode === "ride") game.resize(); });
  document.fonts?.load('600 20px "Barlow Condensed"').then(() => game.renderOnce()).catch(() => {});

  const hold = (on) => (e) => {
    if (on && (e.button > 0 || sheetIndex >= 0)) return;
    if (on && e.target.closest("button, a, .sheet")) return;
    game.input.throttle = on;
    if (on) e.preventDefault();
  };
  const rideEl = $("ride");
  rideEl.addEventListener("pointerdown", hold(true));
  for (const ev of ["pointerup", "pointercancel", "blur"]) addEventListener(ev, hold(false));
  rideEl.addEventListener("contextmenu", (e) => { if (!e.target.closest(".sheet")) e.preventDefault(); });

  rideEl.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "close") closeSheet();
    if (act === "classic") { closeSheet(); setMode("classic", true); }
    if (act === "again") { closeSheet(); goTo(0); }
  });
  $("sheet-close").onclick = closeSheet;
  $("veil").onclick = closeSheet;
  $("skip").onclick = () => { closeSheet(); setMode("classic", true); };
  $("sound").onclick = () => setSound(!audio.on);

  const konami = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight"]; let kAt = 0;
  addEventListener("keydown", (e) => {
    if (mode !== "ride" || lb.open || e.metaKey || e.ctrlKey || e.altKey) return;
    if (sheetIndex >= 0) {
      if (e.key === "Escape") closeSheet();
      if (e.key === "Tab") { // keep focus inside the open panel
        const f = [...sheet.querySelectorAll('a[href], button, summary, [tabindex="0"]')].filter((el) => el.offsetParent);
        if (!f.length) return;
        const first = f[0], lastEl = f[f.length - 1];
        if (e.shiftKey && (document.activeElement === first || !sheet.contains(document.activeElement))) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); first.focus(); }
      }
      return;
    }
    kAt = e.key === konami[kAt] ? kAt + 1 : e.key === konami[0] ? 1 : 0;
    if (kAt === konami.length) { kAt = 0; const on = game.toggleRain(); $("approach").innerHTML = on ? "Monsoon season." : "Skies cleared."; $("approach").classList.add("on"); lastApproach = "*"; }
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    const onControl = e.target.closest?.("button, a, summary, input");
    if (k === " " || k === "w" || k === "ArrowUp") { if (k === " " && onControl) return; game.input.throttle = true; e.preventDefault(); }
    else if (k === "s" || k === "ArrowDown") { game.input.brake = true; e.preventDefault(); }
    else if (k === "h" && !e.repeat) blip([311, 392], "square", 0.05, 0.35);
  });
  addEventListener("keyup", (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === " " || k === "w" || k === "ArrowUp") game.input.throttle = false;
    if (k === "s" || k === "ArrowDown") game.input.brake = false;
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { game.stop(); game.input.throttle = false; if (audio.gain) audio.gain.gain.value = 0; }
    else if (mode === "ride" && !(sheetIndex >= 0 && narrow.matches)) game.start();
  });
}

// ---- switching views ------------------------------------------------------------
function setMode(next, persist) {
  mode = next;
  root.classList.toggle("mode-ride", next === "ride");
  root.classList.toggle("mode-classic", next === "classic");
  if (persist) { try { localStorage.setItem(KEY, next); } catch (e) {} }
  if (next === "ride") {
    initRide(); scrollTo(0, 0); game.resize(); game.start();
    if (location.hash && location.hash !== "#ride") history.replaceState(null, "", location.pathname + location.search);
  } else {
    if (game) { game.stop(); game.input.throttle = false; if (audio.gain) audio.gain.gain.value = 0; }
    if (location.hash === "#ride") history.replaceState(null, "", location.pathname + location.search);
    if (persist) { scrollTo(0, 0); $("main").focus({ preventScroll: true }); }
  }
}
$("take-ride").onclick = () => setMode("ride", true);
addEventListener("hashchange", () => {
  if (location.hash === "#ride" && mode !== "ride") setMode("ride", false);
  else if (location.hash === "#classic" && mode !== "classic") setMode("classic", false);
});
setMode(mode, false);
if (mode === "classic" && location.hash.length > 1 && location.hash !== "#classic") {
  // the section was re-rendered after load, so bring the deep link back into view
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
console.info("%cHello. The ride is plain canvas, no libraries. Press H for the horn; there is weather if you know the old code.", "font: 13px Georgia, serif; color:#8a4a05");
