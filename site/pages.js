// Pages of project cards, for a chapter or the whole list, and the pictures on them.
import { coverOf } from "./card.js";

const SLOTS = 7;
const REST = 65_000; // GitHub limits how many covers one visitor may load, so a refused one is asked for again later.
const still = matchMedia("(prefers-reduced-motion: reduce)");

/** Hides the insect behind a picture that loads. One that fails gives way to the GitHub cover, and that to the insect. */
export function mount(tile) {
  const frame = tile.querySelector(".picture"), img = frame.querySelector("img");
  let tries = 0;
  const loaded = () => {
    const shape = img.naturalWidth / img.naturalHeight;
    if (shape > 2.9 || shape < 1.3) frame.classList.add("whole");
    img.hidden = false;
    frame.classList.add("in");
  };
  const failed = () => {
    frame.classList.remove("in");
    if (!frame.classList.contains("cover")) {
      frame.classList.remove("whole");
      frame.classList.add("cover");
      frame.querySelector("source")?.remove();
      img.src = coverOf(tile);
      return;
    }
    img.hidden = true;
    if (tries++ < 3) setTimeout(() => { img.hidden = false; img.src = coverOf(tile); }, REST);
  };
  img.addEventListener("load", loaded);
  img.addEventListener("error", failed);
  if (img.complete && img.currentSrc) { if (img.naturalWidth) loaded(); else failed(); }
}

/** The numbers on the pager. Past seven pages the first and last stay, and gaps (0) stand for the rest, so no button moves. */
export function numbers(page, pages) {
  if (pages <= SLOTS) return Array.from({ length: pages }, (_, i) => i + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, 0, pages];
  if (page >= pages - 3) return [1, 0, pages - 4, pages - 3, pages - 2, pages - 1, pages];
  return [1, 0, page - 1, page, page + 1, 0, pages];
}

/** Gives a list of cards its pager. `start` is the page to open first, and `turned` hears of every turn. */
export function createPages(section, { size, title, start = 1, turned }) {
  const list = section.querySelector(".tiles");
  const make = (tag, className, label) => { const el = document.createElement(tag); el.className = className; if (tag === "button") el.type = "button"; if (label) el.setAttribute("aria-label", label); return el; };
  const nav = make("nav", "pager", `Pages of ${title}`), back = make("button", "turn", "Previous page"), next = make("button", "turn", "Next page"), slots = make("span", "slots"), said = make("span", "unseen");
  back.value = "-1";
  next.value = "1";
  said.setAttribute("role", "status");
  nav.append(back, slots, next, said);
  list.after(nav);
  list.classList.add("paged");

  let tiles = null, page = 1, pages = 1;

  function draw(to, dealt) {
    const from = page;
    pages = Math.max(1, Math.ceil(tiles.length / size));
    page = Math.min(Math.max(1, Math.trunc(to) || 1), pages);
    list.dataset.turn = !dealt || from === page ? "" : page > from ? "next" : "back";
    list.classList.toggle("many", pages > 1);
    list.replaceChildren(...tiles.slice((page - 1) * size, page * size));
    nav.hidden = pages < 2;
    back.disabled = page === 1;
    next.disabled = page === pages;
    const inside = slots.contains(document.activeElement);
    slots.replaceChildren(...numbers(page, pages).map((n) => {
      if (!n) { const gap = make("span", "gap"); gap.textContent = "…"; return gap; }
      const b = make("button", "leaf", `Page ${n}`);
      b.value = b.textContent = n;
      if (n === page) b.setAttribute("aria-current", "page");
      return b;
    }));
    if (inside) slots.querySelector("[aria-current]").focus({ preventScroll: true });
  }

  nav.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.hasAttribute("aria-current")) return;
    draw(b.classList.contains("turn") ? page + Number(b.value) : Number(b.value), true);
    // An arrow that just reached the end cannot keep the focus.
    if (b.disabled) (b === next ? back : next).focus({ preventScroll: true });
    said.textContent = `Page ${page} of ${pages}`;
    turned();
    // On a tall page the reader is at its foot. The next one starts at its head.
    if (list.getBoundingClientRect().top < -80) section.scrollIntoView({ behavior: still.matches ? "auto" : "smooth" });
  });

  return {
    get page() { return page; },
    /** Lays out these cards from the first page. The same cards again, after another view had them, keep their page. */
    show(some) {
      const same = tiles?.length === some.length && some.every((t, i) => t === tiles[i]), to = !tiles ? start : same ? page : 1;
      tiles = some;
      draw(to, false);
    },
  };
}
