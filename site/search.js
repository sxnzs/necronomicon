// Thin JS bridge to Blood WASM ranked BM25 search, Damerau-Levenshtein distance, and highlighting.
import { alloc, dec, enc, scratchBytes, wasm } from "./wasm.js";

const SCOPES = { all: 0, name: 1, about: 2 };
const qScratch = scratchBytes(512);
const dScratchA = scratchBytes(128);
const dScratchB = scratchBytes(128);
const hlText = scratchBytes(4096);
const hlWords = scratchBytes(4096);
let hlSpans = alloc(Uint32Array, 4096 * 3);

export function distance(a, b, most) {
  const [ap, an] = dScratchA.put(enc.encode(a));
  const [bp, bn] = dScratchB.put(enc.encode(b));
  return wasm.necro_distance(ap, an, bp, bn, most) >>> 0;
}

export function createIndex(docs) {
  // Pack docs: u32 count, then per doc: f64 love + 4x (u32 len + utf8 bytes).
  const encoded = docs.map((d) => [
    d.love || 0,
    enc.encode(d.name ?? ""),
    enc.encode(d.owner ?? ""),
    enc.encode(d.about ?? ""),
    enc.encode(d.tags ?? ""),
  ]);
  let totalBytes = 4;
  for (const [, a, b, c, d] of encoded) totalBytes += 8 + 16 + a.length + b.length + c.length + d.length;

  const packed = alloc(Uint8Array, totalBytes);
  const bytes = packed.view();
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  dv.setUint32(0, docs.length, true);
  let at = 4;
  for (const [love, ...fields] of encoded) {
    dv.setFloat64(at, love, true);
    at += 8;
    for (const f of fields) {
      dv.setUint32(at, f.length, true);
      at += 4;
      bytes.set(f, at);
      at += f.length;
    }
  }

  const needed = wasm.necro_search_build(packed.ptr, packed.n, 0, 0) >>> 0;
  if (!needed) { packed.free(); throw new Error("Failed to build Blood search index"); }
  const indexBuf = alloc(Uint8Array, needed);
  const written = wasm.necro_search_build(packed.ptr, packed.n, indexBuf.ptr, indexBuf.n) >>> 0;
  packed.free();
  if (!written) { indexBuf.free(); throw new Error("Failed to write Blood search index"); }

  const outHits = alloc(Uint32Array, docs.length + 2);
  const outWords = alloc(Uint8Array, 65536);

  return function search(query, scope = "all") {
    const [qp, qn] = qScratch.put(enc.encode(query ?? ""));
    const wlen = wasm.necro_search_query(
      indexBuf.ptr, written, qp, qn, SCOPES[scope] ?? 0,
      outHits.ptr, outHits.n, outWords.ptr, outWords.n,
    ) >>> 0;
    if (wlen === 0xffffffff) return { hits: [], full: 0, words: new Set() };
    const hv = outHits.view();
    const count = hv[0], full = hv[1];
    const hits = new Array(count);
    for (let i = 0; i < count; i++) hits[i] = { index: hv[2 + i], score: 0 };
    const wText = wlen ? dec.decode(outWords.view().subarray(0, wlen)) : "";
    return { hits, full, words: new Set(wText ? wText.split("\n") : []) };
  };
}

export function highlight(text, words) {
  if (!text) return [];
  const tBytes = enc.encode(text);
  const [tp, tn] = hlText.put(tBytes);
  const [wp, wn] = hlWords.put(enc.encode([...words].join("\n")));
  const need = Math.max(64, tBytes.length + 1) * 3;
  if (need > hlSpans.n) { hlSpans.free(); hlSpans = alloc(Uint32Array, need); }
  const count = wasm.necro_search_highlight(tp, tn, wp, wn, hlSpans.ptr, hlSpans.n) >>> 0;
  const sv = hlSpans.view();
  const out = new Array(count);
  for (let i = 0; i < count; i++) {
    const s = sv[i * 3], e = sv[i * 3 + 1], m = sv[i * 3 + 2];
    out[i] = [dec.decode(tBytes.subarray(s, e)), m === 1];
  }
  return out;
}
