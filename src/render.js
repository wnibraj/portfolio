// Pure HTML-string rendering shared by the ride panels, the classic view and
// tools/prerender.mjs (Node). No DOM access in this file.
import * as data from "./data.js";
const { person, experience, phases, skills, certifications, education, extras, evidenceLabels } = data;
const testimonials = data.testimonials || [];

export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const pad = (n) => String(n).padStart(2, "0");

const OUT_ICON =
  '<svg class="ico" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M3.5 2.5h6v6M9.5 2.5l-7 7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/></svg>';

const ext = (url, label, cls = "") =>
  `<a class="${cls}" href="${esc(url)}"${/^https?:/.test(url) ? ' target="_blank" rel="noopener"' : ""}>${esc(label)}${/^https?:/.test(url) ? OUT_ICON : ""}</a>`;

export const badge = (ev) =>
  evidenceLabels[ev] ? `<span class="ev ev-${esc(ev)}">${esc(evidenceLabels[ev])}</span>` : "";

function shotsOf(it) {
  const list = [
    ...(it.image ? [{ image: it.image, caption: it.caption }] : []),
    ...(Array.isArray(it.gallery) ? it.gallery : []),
  ];
  return list.filter((x) => x && x.image);
}

// Smaller copies made with ImageMagick sit beside each original (name-640/-1200.webp, phone shots
// name-320.webp). Cards load those; the lightbox link still opens the full-size original.
function srcAttrs(path, sizes) {
  if (!/\.webp$/.test(path)) return `src="${esc(path)}"`;
  const base = path.replace(/\.webp$/, "");
  if (/-mobile\.webp$/.test(path)) return `src="${esc(base)}-320.webp" srcset="${esc(base)}-320.webp 320w, ${esc(path)} 780w" sizes="${sizes}"`;
  const full = /\/recreations\//.test(path) ? 2400 : 2160;
  return `src="${esc(base)}-640.webp" srcset="${esc(base)}-640.webp 640w, ${esc(base)}-1200.webp 1200w, ${esc(path)} ${full}w" sizes="${sizes}"`;
}

function media(it) {
  const list = shotsOf(it);
  if (!list.length && !it.mobileImage) return "";
  const kind = it.recreated ? "recreated visual" : "screenshot";
  const recText = it.evidence === "lab" ? "Recreated from my lab notes" : "Recreated from my notes";
  const rec = it.recreated ? `<span class="rec">${recText}</span>` : "";
  const shot = (s, i, cls) => {
    const cap = s.caption || "";
    const alt = cap ? `${it.title}: ${cap} (${kind})` : `${it.title} (${kind}${list.length > 1 ? " " + (i + 1) : ""})`;
    return `<a class="shot ${cls}" href="${esc(s.image)}" data-cap="${esc(cap || it.title)}"${it.recreated ? ` data-rec="${recText}"` : ""}><img ${srcAttrs(s.image, cls === "shot-thumb" ? "170px" : "(max-width: 820px) 92vw, 520px")} alt="${esc(alt)}" loading="lazy" decoding="async"><span class="shot-missing" aria-hidden="true">Image on its way</span></a>`;
  };
  const phone = it.mobileImage
    ? `<a class="shot shot-phone" href="${esc(it.mobileImage)}" data-cap="${esc(it.title)} on a phone"><img ${srcAttrs(it.mobileImage, "132px")} alt="${esc(it.title)} on a phone (screenshot)" loading="lazy" decoding="async"><span class="shot-missing" aria-hidden="true">Phone view on its way</span></a>`
    : "";
  const main = list.length ? shot(list[0], 0, "shot-main") : "";
  const thumbs = list.length > 1
    ? `<div class="thumbs">${list.slice(1).map((s, i) => shot(s, i + 1, "shot-thumb")).join("")}</div>`
    : "";
  const cap = list.length > 1
    ? `<figcaption>${list[0].caption ? esc(list[0].caption) + ". " : ""}${list.length} views, select one to enlarge.</figcaption>`
    : "";
  return `<figure class="media${it.mobileImage ? " has-phone" : ""}${!list.length ? " phone-only" : ""}"><div class="frame">${main}${phone}${rec}</div>${thumbs}${cap}</figure>`;
}

export function item(it, h = 3) {
  const m = media(it);
  const steps = it.steps?.length
    ? `<details class="more"><summary><span>How it went</span></summary><ol>${it.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></details>`
    : "";
  const outcome = it.outcome ? `<p class="outcome"><span class="lbl">Outcome</span> ${esc(it.outcome)}</p>` : "";
  const tags = it.tags?.length ? `<ul class="tags" aria-label="Tools and topics">${it.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
  const links = [
    it.live ? ext(it.live, "Visit the live site", "btn-link") : "",
    it.repo ? ext(it.repo, "Source on GitHub", "btn-link") : "",
  ].filter(Boolean).join("");
  return `<article class="item${m ? " has-media" : ""}">
<div class="item-head"><h${h} class="item-title">${esc(it.title)}</h${h}>
<p class="item-meta">${badge(it.evidence)}${it.when ? `<span class="when">${esc(it.when)}</span>` : ""}</p></div>
${m}<div class="item-text"><p class="summary">${esc(it.summary)}</p>
${outcome}${steps}${tags}${links ? `<p class="links">${links}</p>` : ""}</div>
</article>`;
}

export function phaseHead(p, i, idAttr = "") {
  return `<header class="phase-head">
<p class="phase-no"><span class="vh">Checkpoint </span>${pad(i + 1)}</p>
<div class="phase-intro"><h2${idAttr} tabindex="-1">${esc(p.title)}</h2>
<p class="kicker">${esc(p.kicker)}</p>
<p class="blurb">${esc(p.blurb)}</p></div></header>`;
}

export const phaseItems = (p) => `<div class="items">${p.items.map((it) => item(it)).join("")}</div>`;

export function statsBlock() {
  return `<dl class="stats">${person.stats.map((s) => `<div><dt>${esc(s.value)}</dt><dd>${esc(s.label)}</dd></div>`).join("")}</dl>`;
}

export function experienceBlock(h = 3) {
  return `<ol class="timeline">${experience.map((e) => `<li>
<p class="t-dates">${esc(e.dates)}</p>
<div class="t-body"><h${h}>${esc(e.role)}</h${h}>
<p class="t-org">${esc(e.org)} <span>${esc(e.place)}</span></p>
<ul>${e.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div></li>`).join("")}</ol>`;
}

export function skillsBlock(h = 3) {
  return `<div class="skills">${skills.map((g) => `<div class="skill-group"><h${h}>${esc(g.group)}</h${h}>
<ul>${g.items.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>${g.note ? `<p class="note">${esc(g.note)}</p>` : ""}</div>`).join("")}</div>`;
}

export function certsBlock() {
  return `<ul class="certs">${certifications.map((c) => `<li><span class="c-name">${esc(c.name)}</span><span class="c-issuer">${esc(c.issuer)}</span><span class="c-year">${esc(c.year)}</span></li>`).join("")}</ul>`;
}

export function educationBlock(h = 3) {
  return `<ol class="edu">${education.map((e) => `<li><p class="t-dates">${esc(e.dates)}</p><div class="t-body"><h${h}>${esc(e.title)}</h${h}>
<p class="t-org">${esc(e.org)}</p>${e.detail ? `<p>${esc(e.detail)}</p>` : ""}
${e.modules?.length ? `<p class="lbl">Selected modules</p><ul class="modules">${e.modules.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>` : ""}</div></li>`).join("")}</ol>`;
}

export function extrasBlock(h = 3) {
  return `<div class="extras"><div><h${h}>Languages</h${h}><ul>${extras.languages.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div>
<div><h${h}>Outside work</h${h}><ul>${extras.activities.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></div></div>`;
}

export function testimonialsBlock() {
  if (!testimonials.length) return "";
  return `<div class="quotes">${testimonials.map((q) => `<figure class="quote"><blockquote><p>${esc(q.quote)}</p></blockquote>
<figcaption><span class="q-name">${esc(q.name)}</span><span class="q-title">${esc(q.title)}</span></figcaption></figure>`).join("")}</div>`;
}

export function contactBlock() {
  const tel = person.phone.replace(/[^+\d]/g, "");
  const others = person.links.filter((l) => !/^mailto:/.test(l.url));
  return `<div class="contact">
<p class="avail">${esc(person.availability)}</p>
<p class="mail"><a href="mailto:${esc(person.email)}">${esc(person.email)}</a></p>
<ul class="contact-list">
<li><span class="lbl">Phone</span> <a href="tel:${esc(tel)}">${esc(person.phone)}</a></li>
${others.map((l) => `<li><span class="lbl">${esc(l.label)}</span> ${ext(l.url, l.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""))}</li>`).join("")}
<li><span class="lbl">Based in</span> ${esc(person.location)}</li>
</ul></div>`;
}

// A drawn route that doubles as the table of contents in the classic view.
export function routeMap() {
  const stops = phases.map((p, i) => ({ href: `#${p.id}`, no: pad(i + 1), label: p.title, n: p.items.length }));
  const row = 54, top = 30, h = top * 2 + row * (stops.length + 1);
  const xs = (i) => 40 + 18 * Math.sin(i * 1.9 + 0.4);
  let d = `M${xs(-1).toFixed(1)} 0`;
  const pts = [];
  for (let i = 0; i <= stops.length + 1; i++) pts.push([xs(i), top + row * i]);
  let prev = [xs(-1), 0];
  for (const p of [...pts, [xs(stops.length + 2), h]]) {
    const my = (prev[1] + p[1]) / 2;
    d += ` C${prev[0].toFixed(1)} ${my.toFixed(1)} ${p[0].toFixed(1)} ${my.toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    prev = p;
  }
  const dots = pts.map((p, i) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1]}" r="${i === 0 || i === pts.length - 1 ? 6 : 5}" class="${i === 0 || i === pts.length - 1 ? "end" : "stop"}"/>`).join("");
  return `<nav class="route" aria-label="Sections of this page">
<svg viewBox="0 0 80 ${h}" width="80" height="${h}" aria-hidden="true" focusable="false"><path class="r-bed" d="${d}"/><path class="r-dash" d="${d}"/>${dots}</svg>
<ol style="--row:${row}px;--top:${top}px">
<li><a href="#experience"><span class="r-no">Start</span><span class="r-label">Experience</span></a></li>
${stops.map((s) => `<li><a href="${s.href}"><span class="r-no">${s.no}</span><span class="r-label">${esc(s.label)}</span></a></li>`).join("")}
<li><a href="#contact"><span class="r-no">Finish</span><span class="r-label">Contact</span></a></li>
</ol></nav>`;
}

export function heroBlock() {
  return `<section class="hero" aria-labelledby="hero-name">
<div class="hero-text">
<h1 id="hero-name">${esc(person.name)}</h1>
<p class="hero-role">${esc(person.role)}, ${esc(person.company)} <span>${esc(person.location)}</span></p>
<p class="tagline">${esc(person.tagline)}</p>
<p class="intro">${esc(person.intro)}</p>
<p class="hero-avail">${esc(person.availability)}</p>
<p class="hero-links">${person.links.map((l) => ext(l.url, l.label === "Email" ? person.email : l.label, "btn-link")).join("")}</p>
</div>
${routeMap()}
</section>`;
}

export function classicHTML() {
  return `${heroBlock()}
<section class="band" aria-label="In numbers">${statsBlock()}</section>
<section class="block" id="experience" aria-labelledby="h-experience"><header class="block-head"><h2 id="h-experience" tabindex="-1">Experience</h2></header>${experienceBlock()}</section>
${phases.map((p, i) => `<section class="phase" id="${esc(p.id)}">${phaseHead(p, i)}${phaseItems(p)}</section>`).join("\n")}
<section class="block" id="skills" aria-labelledby="h-skills"><header class="block-head"><h2 id="h-skills" tabindex="-1">Skills</h2></header>${skillsBlock()}</section>
<section class="block" id="certifications" aria-labelledby="h-certs"><header class="block-head"><h2 id="h-certs" tabindex="-1">Certifications</h2></header>${certsBlock()}</section>
<section class="block" id="education" aria-labelledby="h-edu"><header class="block-head"><h2 id="h-edu" tabindex="-1">Education</h2></header>${educationBlock()}</section>
<section class="block" id="more" aria-labelledby="h-more"><header class="block-head"><h2 id="h-more" tabindex="-1">Also</h2></header>${extrasBlock()}</section>
${testimonials.length ? `<section class="block" id="recommendations" aria-labelledby="h-rec"><header class="block-head"><h2 id="h-rec" tabindex="-1">In their words</h2></header>${testimonialsBlock()}</section>` : ""}
<section class="finish" id="contact" aria-labelledby="h-contact"><h2 id="h-contact" tabindex="-1">Contact</h2>${contactBlock()}</section>`;
}

// ---- Ride panels -------------------------------------------------------
export function startPanel() {
  return `<header class="phase-head start-head"><p class="phase-no">Start</p>
<div class="phase-intro"><h2 id="sheet-title" tabindex="-1">${esc(person.name)}</h2>
<p class="kicker">${esc(person.role)}, ${esc(person.company)}, ${esc(person.location)}</p>
<p class="blurb">${esc(person.intro)}</p></div></header>
<p class="tagline">${esc(person.tagline)}</p>
${statsBlock()}
<section class="sub"><h3 class="sub-h">Experience</h3>${experienceBlock(4)}</section>`;
}

export function phasePanel(i) {
  const p = phases[i];
  return `${phaseHead(p, i, ' id="sheet-title"')}${phaseItems(p)}`;
}

export function finishPanel() {
  return `<header class="phase-head"><p class="phase-no">Finish</p>
<div class="phase-intro"><h2 id="sheet-title" tabindex="-1">Contact</h2>
<p class="kicker">${esc(person.location)}</p></div></header>
${contactBlock()}
${testimonials.length ? `<section class="sub"><h3 class="sub-h">In their words</h3>${testimonialsBlock()}</section>` : ""}
<section class="sub"><h3 class="sub-h">Skills</h3>${skillsBlock(4)}</section>
<section class="sub"><h3 class="sub-h">Certifications</h3>${certsBlock()}</section>
<section class="sub"><h3 class="sub-h">Education</h3>${educationBlock(4)}</section>
<section class="sub"><h3 class="sub-h">Also</h3>${extrasBlock(4)}</section>`;
}

export const checkpoints = () => [
  { id: "start", short: "Start", label: "Start", title: person.name },
  ...phases.map((p, i) => ({ id: p.id, short: pad(i + 1), label: p.checkpoint || `Checkpoint ${i + 1}`, title: p.title })),
  { id: "contact", short: "Finish", label: "Finish", title: "Contact" },
];
