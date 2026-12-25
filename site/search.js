// Ranked search over the catalog: BM25 across weighted fields, with word endings, prefixes and typos.
// It never touches the page, so `node --test tests/*.test.mjs` can check it.

const FIELDS = { name: { weight: 6, b: 0.3 }, owner: { weight: 2, b: 0 }, about: { weight: 2, b: 0.6 }, tags: { weight: 1.5, b: 0.3 } };
const SCOPES = { all: ["name", "owner", "about", "tags"], name: ["name", "owner"], about: ["about"] };
const K1 = 1.2;
const FILLER = new Set("a an and are as at by for from in into is it of on or that the this to with your".split(" "));
/** With fewer full matches than this, projects that hold only some of the words follow, up to FILL_TO in all. */
const ENOUGH = 5, FILL_TO = 10;

const fold = (s) => s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();
const split = (s) => fold(s).match(/[\p{L}\p{N}]+/gu) ?? [];

function stem(w) {
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  return w.length > 3 && w.endsWith("s") && !w.endsWith("ss") ? w.slice(0, -1) : w;
}

/** Cuts the ending that turns a deed into its doer, so "parsing" finds "parser". */
function root(w) {
  const s = stem(w), cut = ["ing", "er"].find((e) => s.endsWith(e) && s.length >= e.length + 4);
  return cut ? s.slice(0, -cut.length) : s;
}

/** Words of a name: `bloodHttp-kit` gives blood, http, kit and bloodhttpkit. */
function nameWords(s) {
  const parts = split(s.replace(/(\p{Ll}|\p{N})(\p{Lu})/gu, "$1 $2"));
  return parts.length > 1 ? [...parts, parts.join("")] : parts;
}

/** Edits between two words, counting a swap of neighbours as one. Gives up past `most`. */
export function distance(a, b, most) {
  if (Math.abs(a.length - b.length) > most) return most + 1;
  let older = [], old = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(old[j] + 1, row[j - 1] + 1, old[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], older[j - 2] + 1);
      low = Math.min(low, row[j]);
    }
    if (low > most) return most + 1;
    older = old;
    old = row;
  }
  return old[b.length];
}

/** How well a catalog word answers a typed one, from 0 to 1. */
function likeness(typed, word) {
  if (typed === word) return 1;
  if (stem(typed) === stem(word)) return 0.95;
  if (root(typed) === root(word)) return 0.7;
  if (word.startsWith(typed)) return 0.5 + 0.35 * (typed.length / word.length);
  return 0;
}

/** `docs` are `{ name, owner, about, tags, love }`. Results point back at them by position. */
export function createIndex(docs) {
  const vocabulary = new Map(), lengths = {}, average = {};
  for (const f in FIELDS) {
    lengths[f] = docs.map((d, i) => {
      const words = f === "name" ? nameWords(d.name) : split(d[f]);
      for (const w of words) {
        if (!vocabulary.has(w)) vocabulary.set(w, {});
        const seen = ((vocabulary.get(w)[f] ??= new Map()));
        seen.set(i, (seen.get(i) ?? 0) + 1);
      }
      return words.length;
    });
    average[f] = lengths[f].reduce((a, b) => a + b, 0) / docs.length || 1;
  }
  const names = docs.map((d) => split(d.name).join(""));

  /** Every document that answers one typed word, with its weighted frequency. */
  function answers(typed, fields, words) {
    const found = new Map();
    const gather = (rate) => {
      for (const [word, places] of vocabulary) {
        if (!fields.some((f) => places[f])) continue;
        const q = rate(word);
        if (!q) continue;
        words.add(word);
        for (const f of fields) for (const [i, count] of places[f] ?? []) {
          const { weight, b } = FIELDS[f];
          const tf = (q * weight * count) / (1 - b + b * (lengths[f][i] / average[f]));
          // The best matching word speaks for a field, so near-duplicates do not pile up.
          const parts = found.get(i) ?? {};
          parts[f] = Math.max(parts[f] ?? 0, tf);
          found.set(i, parts);
        }
      }
    };
    gather((w) => likeness(typed, w));
    // Looser readings only when the word as typed leads nowhere.
    if (!found.size && typed.length > 2) gather((w) => (w.includes(typed) ? 0.4 : 0));
    const slips = typed.length > 7 ? 2 : typed.length > 3 ? 1 : 0;
    if (!found.size && slips) gather((w) => {
      if (w[0] !== typed[0] && w[1] !== typed[1]) return 0;
      const d = distance(typed, w, slips);
      return d > slips ? 0 : 0.45 / d;
    });
    return found;
  }

  /**
   * Best first. Projects that hold every typed word lead, in any order. When there are few, the closest of those that
   * hold only some follow. `full` counts the first kind, and `words` are the catalog words that matched.
   */
  return function search(query, scope = "all") {
    let typed = [...new Set(split(query))];
    const telling = typed.filter((w) => !FILLER.has(w));
    if (telling.length) typed = telling;
    const words = new Set();
    if (!typed.length) return { hits: docs.map((_, index) => ({ index, score: 0 })), full: docs.length, words };
    const scores = new Map();
    for (const t of typed) {
      const mine = new Set(), found = answers(t, SCOPES[scope] ?? SCOPES.all, mine);
      const idf = Math.log(1 + (docs.length - found.size + 0.5) / (found.size + 0.5));
      for (const w of mine) words.add(w);
      for (const [i, parts] of found) {
        const tf = Object.values(parts).reduce((a, b) => a + b, 0), old = scores.get(i) ?? { held: 0, sum: 0 };
        scores.set(i, { held: old.held + 1, sum: old.sum + (idf * tf) / (K1 + tf) });
      }
    }
    const whole = split(query).join("");
    const all = [...scores].map(([index, { held, sum }]) => {
      if (scope !== "about") sum += names[index] === whole ? 10 : names[index].startsWith(whole) ? 1 : 0;
      return { index, held, score: sum + 0.08 * Math.log1p(docs[index].love) };
    }).sort((a, b) => b.score - a.score || a.index - b.index);
    const hits = all.filter((h) => h.held === typed.length), full = hits.length;
    // A project's own name needs no lookalikes behind it.
    if (full < ENOUGH && !hits.some((h) => names[h.index] === whole)) hits.push(...all.filter((h) => h.held < typed.length).slice(0, FILL_TO - full));
    return { hits: hits.map(({ index, score }) => ({ index, score })), full, words };
  };
}

/** Cuts text into `[piece, matched]` pairs for highlighting. */
export function highlight(text, words) {
  return text.split(/([\p{L}\p{N}\p{M}]+)/u).filter(Boolean).map((piece) => [piece, words.has(fold(piece))]);
}
