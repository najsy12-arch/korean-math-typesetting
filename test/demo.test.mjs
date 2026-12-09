import { test } from "node:test";
import assert from "node:assert/strict";
import { groupMath, splitAtCommas } from "../dist/index.js";
import { examples } from "../demo/examples.mjs";
test("the teaching example stays attached to its Korean particle", () => {
  const segment = groupMath(examples.particle).find(x => x.kind === "word");
  assert.equal(segment.suffix, "의");
  assert.deepEqual(segment.pieces, ["f(x)", "{}=x^2"]);
});
test("the nested example distinguishes parentheses from outer break candidates", () => {
  const words = groupMath(examples.outer).filter(x => x.kind === "word");
  assert.equal(words[0].pieces.length, 2);
  assert.deepEqual(splitAtCommas(words[1].pieces[1]), ["{}=(a,b),", "c"]);
});
test("the display example produces a distinct math block", () => {
  assert.equal(groupMath(examples.display).find(x => x.kind === "display").src, "a+b=3");
});
