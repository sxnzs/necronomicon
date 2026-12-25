import assert from "node:assert/strict";
import test from "node:test";
import { createIndex, distance, highlight } from "../site/search.js";

const docs = [
  { name: "crypt", owner: "anomalyco", about: "A local-first mail client for every machine", tags: "", love: 300 },
  { name: "mailbox", owner: "ann", about: "Reads mbox archives", tags: "", love: 1 },
  { name: "bloodHttp-kit", owner: "bob", about: "Routing and middleware", tags: "networking", love: 0 },
  { name: "tessera", owner: "cat", about: "JSON parsers, and a café menu", tags: "gothic", love: 4 },
  { name: "json", owner: "dan", about: "Tiny codec", tags: "", love: 0 },
  { name: "json-schema", owner: "eve", about: "Validates JSON documents against a JSON schema", tags: "", love: 90 },
];
const search = createIndex(docs);
const every = (q, scope) => search(q, scope).hits.map((h) => docs[h.index].name);
/** Only the projects that hold every word. */
const names = (q, scope) => every(q, scope).slice(0, search(q, scope).full);

test("an empty query keeps every project in its given order", () => {
  assert.deepEqual(names("  "), docs.map((d) => d.name));
});
test("a name outranks a description, and an exact name outranks love", () => {
  assert.deepEqual(names("mail"), ["mailbox", "crypt"]);
  assert.equal(names("json")[0], "json");
});
test("every word has to match, in any order, and filler is ignored", () => {
  assert.deepEqual(names("client mail"), ["crypt"]);
  assert.deepEqual(names("a client for the mail"), ["crypt"]);
  assert.deepEqual(names("mail json"), []);
});
test("one word too many still finds the closest projects, after any full match", () => {
  assert.deepEqual(every("mail spaceship").sort(), every("mail").sort());
  assert.equal(search("mail spaceship").full, 0);
  assert.deepEqual(every("mail client"), ["crypt", "mailbox"]);
  assert.equal(search("mail client").full, 1);
  assert.equal(every("json middleware")[0], "bloodHttp-kit", "a rare word outweighs a common one");
  assert.deepEqual(every("spaceship"), []);
  assert.deepEqual(every("json schema"), ["json-schema"], "a project's own name brings no lookalikes");
});
test("a deed finds its doer", () => {
  assert.deepEqual(names("json parsing"), ["tessera"]);
});
test("scope limits where words may match", () => {
  assert.deepEqual(names("mail", "name"), ["mailbox"]);
  assert.deepEqual(names("mail", "about"), ["crypt"]);
  assert.deepEqual(names("gothic", "about"), []);
});
test("compound names match by part and as a whole", () => {
  for (const q of ["http", "bloodhttp", "blood http kit", "BloodHttp-Kit"]) assert.deepEqual(names(q), ["bloodHttp-kit"], q);
});
test("plurals, accents and typos still match", () => {
  for (const q of ["parser", "parsers", "cafe", "tesera", "tessrea"]) assert.deepEqual(names(q), ["tessera"], q);
  assert.deepEqual(names("zzzz"), []);
});
test("markup and pattern characters are plain text", () => {
  assert.deepEqual(names("<q>.*("), []);
  assert.deepEqual(names("(.*"), docs.map((d) => d.name));
});
test("distance counts a swap once and gives up early", () => {
  assert.equal(distance("mial", "mail", 1), 1);
  assert.equal(distance("mail", "parser", 1), 2);
});
test("highlight keeps the text whole", () => {
  const pieces = highlight("JSON parsers, a café", search("parser cafe").words);
  assert.equal(pieces.map((p) => p[0]).join(""), "JSON parsers, a café");
  assert.deepEqual(pieces.filter((p) => p[1]).map((p) => p[0]), ["parsers", "café"]);
});
