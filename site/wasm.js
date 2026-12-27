// Shared loader for Necronomicon's pure-Blood WebAssembly compute engine (`necronomicon.wasm`).
// Zero JS imports; views auto-refresh if linear memory grows.
const url = new URL("./necronomicon.wasm", import.meta.url);
const resp = await fetch(url);
if (!resp.ok) throw new Error(`Failed to load ${url}: ${resp.status}`);
const { instance } = WebAssembly.instantiateStreaming && resp.headers.get("content-type")?.includes("application/wasm")
  ? await WebAssembly.instantiateStreaming(resp)
  : await WebAssembly.instantiate(await resp.arrayBuffer());

export const wasm = instance.exports;
wasm.__wasm_call_ctors?.();

export const enc = new TextEncoder();
export const dec = new TextDecoder();

const pad16 = (bytes) => Math.max(16, Math.ceil(bytes / 16) * 16);

export function alloc(Type, count) {
  const bytes = pad16(count * Type.BYTES_PER_ELEMENT);
  const ptr = wasm.blood_alloc(bytes, 16) >>> 0;
  if (!ptr) throw new Error("Blood WASM allocation failed");
  let cached;
  return {
    ptr,
    n: count,
    bytes,
    view() {
      if (cached?.buffer !== wasm.memory.buffer) cached = new Type(wasm.memory.buffer, ptr, count);
      return cached;
    },
    free() { wasm.blood_free(ptr, bytes); },
  };
}

export function scratchBytes(initial = 4096) {
  let buf = alloc(Uint8Array, initial);
  return {
    put(bytes) {
      if (bytes.length > buf.n) {
        buf.free();
        buf = alloc(Uint8Array, Math.max(bytes.length, buf.n * 2));
      }
      buf.view().set(bytes);
      return [buf.ptr, bytes.length];
    },
    view(len) { return buf.view().subarray(0, len); },
  };
}
