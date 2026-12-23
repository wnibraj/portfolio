// Refreshes the no-JavaScript copy of the classic view inside index.html.
// Run after editing src/data.js:   node tools/prerender.mjs
// (The live page re-renders from data.js anyway; this keeps the no-JS and
// search-engine copy in step.)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { classicHTML } from "../src/render.js";

const file = fileURLToPath(new URL("../index.html", import.meta.url));
const html = readFileSync(file, "utf8");
const a = "<!--prerender:start-->", b = "<!--prerender:end-->";
const i = html.indexOf(a), j = html.indexOf(b);
if (i < 0 || j < 0) throw new Error("prerender markers not found in index.html");
writeFileSync(file, html.slice(0, i + a.length) + "\n" + classicHTML() + "\n" + html.slice(j));
console.log("index.html: classic view prerendered");
