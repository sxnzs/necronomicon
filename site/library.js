// The library: finds projects as you type, and moves the books that match together.
import { createCard } from "./card.js";
import { createPages, mount } from "./pages.js";
import { createIndex } from "./search.js";

const library = document.getElementById("library");
const shelves = library.querySelector(".shelves");
const finder = library.querySelector(".finder");
const box = document.getElementById("q");
const scopes = document.getElementById("scope"), orders = document.getElementById("order");
const mostlyBlood = document.getElementById("mostly-blood");
const hasSkill = document.getElementById("has-skill");
const status = document.getElementById("found"), clearer = finder.querySelector(".clear");
const none = document.getElementById("no-match"), some = document.getElementById("some-match");
const chapters = [...document.querySelectorAll(".chapter")];
const index = document.getElementById("index"), list = document.getElementById("list");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const GLIDE = { duration: 420, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" };

const spines = new Map([...shelves.querySelectorAll(".book")].map((b) => [b.dataset.name, b]));
const books = [...document.querySelectorAll(".tile")].map((tile) => ({
  tile, spine: spines.get(tile.dataset.name), chapter: tile.dataset.chapter,
  name: tile.querySelector("b").textContent, owner: tile.querySelector("a + .quiet").textContent,
  about: tile.dataset.about ?? tile.querySelector("p:not(.love):not(.skill-note)")?.textContent ?? "",
  tags: tile.dataset.style, love: Number(tile.dataset.love),
  stars: Number(tile.dataset.stars), pushed: tile.dataset.pushed,
  blood: Number(tile.dataset.blood ?? -1), skill: tile.dataset.skill === "1",
}));
const search = createIndex(books);
for (const b of books) mount(b.tile);
// A shared link brings its search and its pages along.
const asked = new URLSearchParams(location.search);
// The chapters and the list pass the same cards between them, so only the open view is laid out.
const titleOf = (c) => c.querySelector("h2").textContent;
const pages = new Map(chapters.filter((c) => c.querySelector(".tiles")).map((c) => [c.id, createPages(c, { size: 8, title: titleOf(c), start: asked.get(c.id), turned: remember })]));
const ledger = createPages(list, { size: 14, title: "the list", start: asked.get("page"), turned: remember });
const placards = [...shelves.querySelectorAll(".placard")];
// Equal books keep the order the search gave them.
const ORDERS = { love: (a, b) => b.love - a.love, new: (a, b) => (a.pushed < b.pushed) - (a.pushed > b.pushed) };
const views = [...finder.querySelectorAll('input[name="view"]')];
const viewNow = () => views.find((v) => v.checked).value;
const ribbons = [...finder.querySelectorAll('input[name="chapter"]')];
let words = new Set();
const bySpine = new Map(books.map((b) => [b.spine, b]));
const card = createCard(shelves, (spine) => bySpine.get(spine), () => words);

const inView = (r) => r.width > 0 && r.bottom > -100 && r.top < innerHeight + 100;
const rects = (items) => new Map(items.filter((el) => !el.hidden).map((el) => [el, el.getBoundingClientRect()]));

let leaving = [], gliding = [];
function settleNow() {
  for (const a of gliding) a.cancel();
  for (const el of leaving) { el.classList.remove("leaving"); el.removeAttribute("style"); el.hidden = true; }
  gliding = [];
  leaving = [];
}

/** Runs `change`, then plays every visible book from where it was to where it now stands. */
function rearrange(change) {
  const frame = shelves.getBoundingClientRect();
  if (still.matches || !shelves.animate || !inView(frame)) { settleNow(); change(); return; }
  const items = [...shelves.children];
  const before = rects(items.filter((el) => !leaving.includes(el)));
  settleNow();
  change();
  const after = rects(items), now = shelves.getBoundingClientRect();
  const play = (el, frames, timing) => { const a = el.animate(frames, timing); gliding.push(a); return a; };

  for (const [el, to] of after) {
    const from = before.get(el);
    if (!from) { if (inView(to)) play(el, [{ opacity: 0, transform: "translateY(1.5rem)" }, { opacity: 1, transform: "none" }], GLIDE); continue; }
    // Measured against the shelf, which may itself have moved on the screen.
    const dx = from.left - frame.left - (to.left - now.left), dy = from.top - frame.top - (to.top - now.top);
    if ((!inView(from) && !inView(to)) || (Math.abs(dx) < 1 && Math.abs(dy) < 1)) continue;
    // Books from far down the case come in from just below the screen.
    const drop = Math.max(-innerHeight, Math.min(innerHeight, dy));
    play(el, [{ transform: `translate(${dx}px, ${drop}px)` }, { transform: "none" }], GLIDE);
  }
  for (const [el, from] of before) {
    if (after.has(el) || !inView(from)) continue;
    el.hidden = false;
    el.classList.add("leaving");
    el.style.left = `${from.left - frame.left}px`;
    el.style.top = `${from.top - frame.top - shelves.clientTop}px`;
    leaving.push(el);
    play(el, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(2.5rem)" }], { duration: 200, easing: "ease-in", fill: "forwards" });
  }
  // Only the part of the case on screen has a height worth showing.
  const most = Math.max(now.height, innerHeight - frame.top + 100);
  const tall = Math.min(frame.height, most);
  if (Math.abs(tall - now.height) > 1) play(shelves, [{ height: `${tall}px`, overflow: "clip" }, { height: `${now.height}px`, overflow: "clip" }], GLIDE);
  const mine = gliding;
  Promise.all(mine.map((a) => a.finished)).then(() => { if (gliding === mine) settleNow(); }, () => {});
}

/** Keeps the search, the view and its pages in the address, for sharing and for the way back from a project. */
function remember() {
  const url = new URL(location.href), view = viewNow();
  const set = (key, value, usual) => { if (value === usual) url.searchParams.delete(key); else url.searchParams.set(key, value); };
  set("view", view, "library");
  set("q", box.value.trim(), "");
  set("in", scopes.value, "all");
  set("chapter", ribbons.find((r) => r.checked).value, "all");
  set("sort", orders.value, "best");
  set("blood", mostlyBlood.checked ? "1" : "", "");
  set("skill", hasSkill.checked ? "1" : "", "");
  set("page", view === "list" ? ledger.page : 1, 1);
  for (const [id, p] of pages) set(id, view === "chapters" ? p.page : 1, 1);
  // The name of a chapter opens the chapters, so it leaves with them.
  if (view !== "chapters" && chapters.some((c) => `#${c.id}` === url.hash)) url.hash = "library";
  if (url.href !== location.href) history.replaceState(history.state, "", url);
}

let last = "";
function update() {
  const query = box.value.trim(), scope = scopes.value, chapter = ribbons.find((r) => r.checked).value, sort = orders.value, view = viewNow();
  const bloodOnly = mostlyBlood.checked, skillOnly = hasSkill.checked;
  const key = JSON.stringify([query, scope, chapter, sort, view, bloodOnly, skillOnly]);
  if (key === last) return;
  last = key;
  card.hide();

  const { hits, full, words: matched } = search(query, scope);
  words = matched;
  const whole = new Set(hits.slice(0, full).map((h) => books[h.index]));
  const found = hits.map((h) => books[h.index]).filter((b) => (!bloodOnly || b.blood >= 50) && (!skillOnly || b.skill)), shown = found.filter((b) => chapter === "all" || b.chapter === chapter);
  // Books that match the whole search stay in front in every order.
  if (ORDERS[sort]) shown.sort((a, b) => whole.has(b) - whole.has(a) || ORDERS[sort](a, b));
  // Shelved by chapter, or in one run across all of them.
  const run = query !== "" || sort !== "best";
  const filtered = query !== "" || chapter !== "all" || bloodOnly || skillOnly;
  const counts = new Map();
  for (const b of found) counts.set(b.chapter, (counts.get(b.chapter) ?? 0) + 1);

  rearrange(() => {
    const place = new Map(shown.map((b, i) => [b, i]));
    for (const b of books) {
      b.spine.hidden = !place.has(b);
      b.spine.style.order = run && place.has(b) ? place.get(b) : "";
    }
    for (const p of placards) p.hidden = run || (chapter !== "all" && p.dataset.chapter !== chapter);
    shelves.hidden = view !== "library" || !shown.length;
    index.hidden = view !== "chapters" || !shown.length;
    list.hidden = view !== "list" || !shown.length;
    if (view === "chapters") for (const c of chapters) {
      const tiles = shown.filter((b) => b.chapter === c.id).map((b) => b.tile), tally = c.querySelector(".tally");
      c.hidden = filtered && !tiles.length;
      tally.textContent = tiles.length < tally.dataset.all ? `${tiles.length} of ${tally.dataset.all} projects` : tally.dataset.whole ??= tally.textContent;
      pages.get(c.id)?.show(tiles);
    }
    // With nothing to match, the best of every chapter together are the most loved.
    if (view === "list") ledger.show((run ? shown : shown.toSorted(ORDERS.love)).map((b) => b.tile));
    walkTo(shown.find((b) => b.spine === walked) ? walked : shown[0]?.spine);
  });

  for (const r of ribbons) {
    const n = r.value === "all" ? found.length : (counts.get(r.value) ?? 0);
    r.parentElement.querySelector(".count").textContent = n;
    r.parentElement.classList.toggle("bare", !n);
  }
  none.hidden = shown.length > 0;
  const wholes = shown.filter((b) => whole.has(b)).length;
  some.hidden = wholes === shown.length;
  some.textContent = wholes ? "Few books match every word, so some match only part of the search." : `No book ${chapter === "all" && !bloodOnly && !skillOnly ? "" : "here "}matches every word. These match some of them.`;
  clearer.hidden = !filtered;
  status.textContent = `${filtered ? `${shown.length} of ` : ""}${books.length} ${books.length === 1 ? "project" : "projects"}`;
  remember();
}

// One book is in the tab order, and the arrow keys walk from it along the shelves.
let walked = null;
function walkTo(spine) {
  walked?.firstElementChild.setAttribute("tabindex", "-1");
  walked = spine ?? null;
  walked?.firstElementChild.setAttribute("tabindex", "0");
}
shelves.addEventListener("keydown", (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }[e.key];
  if (!step || e.ctrlKey || e.metaKey || e.altKey || !e.target.closest(".book")) return;
  e.preventDefault();
  const row = [...shelves.querySelectorAll(".book:not([hidden], .leaving)")].sort((a, b) => a.style.order - b.style.order), at = row.indexOf(walked);
  let to = Math.min(row.length - 1, Math.max(0, at + step));
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    // The nearest book on the next shelf that way.
    const here = walked.getBoundingClientRect();
    let level = null, best = Infinity;
    to = at;
    for (let i = at + step; row[i]; i += step) {
      const r = row[i].getBoundingClientRect(), off = Math.abs(r.left + r.width / 2 - here.left - here.width / 2);
      if (Math.abs(r.top - here.top) < 2) continue;
      if (level !== null && Math.abs(r.top - level) > 2) break;
      level = r.top;
      if (off < best) { best = off; to = i; }
    }
  }
  walkTo(row[to]);
  walked.firstElementChild.focus({ preventScroll: true });
  walked.scrollIntoView({ block: "nearest", behavior: "instant" });
});

function clear() {
  box.value = "";
  scopes.value = "all";
  mostlyBlood.checked = false;
  hasSkill.checked = false;
  ribbons[0].checked = true;
  update();
}

box.value = asked.get("q") ?? box.value;
mostlyBlood.checked = asked.get("blood") === "1";
hasSkill.checked = asked.get("skill") === "1";
for (const [name, list] of [["in", scopes], ["sort", orders]]) if ([...list.options].some((o) => o.value === asked.get(name))) list.value = asked.get(name);
(ribbons.find((r) => r.value === asked.get("chapter")) ?? ribbons.find((r) => r.checked) ?? ribbons[0]).checked = true;
// The name of a chapter in the address opens the chapters.
const named = () => chapters.find((c) => `#${c.id}` === location.hash);
(views.find((v) => v.value === (named() ? "chapters" : asked.get("view"))) ?? views[0]).checked = true;
finder.hidden = false;

let waiting = 0;
finder.addEventListener("input", () => { cancelAnimationFrame(waiting); waiting = requestAnimationFrame(update); });
clearer.addEventListener("click", () => { clear(); box.focus(); });
document.addEventListener("keydown", (e) => {
  if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  if (e.target.closest?.('input:not([type="radio"]), textarea, select, [contenteditable]')) return;
  e.preventDefault();
  box.focus({ preventScroll: true });
  box.select();
  library.scrollIntoView({ behavior: still.matches ? "auto" : "smooth" });
});
/** Opens the chapters, and brings everything back when the search has put this one away. */
function openChapter(chapter) {
  views.find((v) => v.value === "chapters").checked = true;
  update();
  if (chapter.hidden || index.hidden) clear();
}
document.addEventListener("click", (e) => {
  const chapter = e.target.closest?.("a[data-chapter]")?.dataset.chapter;
  if (chapter) openChapter(document.getElementById(chapter));
}, true);
addEventListener("hashchange", () => { const c = named(); if (c) { openChapter(c); c.scrollIntoView(); } });
update();
// The browser looked for the chapter before its view was open.
named()?.scrollIntoView({ behavior: "instant" });
