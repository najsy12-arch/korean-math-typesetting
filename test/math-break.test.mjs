import test from "node:test";
import assert from "node:assert/strict";
import { groupMath, splitAtCommas, splitAtEquals, tokenizeMath } from "../dist/index.js";

test("glues a Korean particle to the inline equation", () => {
  assert.deepEqual(groupMath("함수 $f(x)=x^2$의 그래프를 그리시오."), [
    {kind:"text", text:"함수 "},
    {kind:"word", prefix:"", pieces:["f(x)","{}=x^2"], suffix:"의", raw:"$f(x)=x^2$"},
    {kind:"text", text:" 그래프를 그리시오."},
  ]);
});
test("keeps both directly attached Korean fragments with the formula", () => {
  assert.deepEqual(groupMath("식$x=2$에서")[0], {
    kind:"word", prefix:"식", pieces:["x","{}=2"], suffix:"에서", raw:"$x=2$",
  });
});
test("splits before outer relations only", () => {
  assert.deepEqual(splitAtEquals(String.raw`\frac{x=1}{2}=q=r`), [String.raw`\frac{x=1}{2}`,"{}=q","{}=r"]);
  assert.deepEqual(splitAtEquals("(x=1)=y"), ["(x=1)", "{}=y"]);
});
test("preserves aligned math and delimiter groups", () => {
  const aligned = String.raw`\begin{aligned}a&=b\\c&=d\end{aligned}`;
  assert.deepEqual(splitAtEquals(aligned), [aligned]);
  assert.deepEqual(splitAtEquals(String.raw`\left|x=1\right|=2`), [String.raw`\left|x=1\right|`,"{}=2"]);
});
test("splits after outer commas only", () => {
  assert.deepEqual(splitAtCommas("(a,b),c,{d,e},f"), ["(a,b),","c,","{d,e},","f"]);
});
test("recognizes all four delimiter styles", () => {
  const input = "$a$ $$b$$ " + String.raw`\(c\) \[d\]`;
  assert.deepEqual(tokenizeMath(input).filter(t=>t.kind==="math").map(t=>[t.src,t.display]), [["a",false],["b",true],["c",false],["d",true]]);
});
test("leaves a lone dollar sign or an unclosed formula as plain text", () => {
  assert.deepEqual(tokenizeMath("$500"), [{kind:"text",text:"$500"}]);
  assert.deepEqual(tokenizeMath(String.raw`\(x`), [{kind:"text",text:String.raw`\(x`}]);
});
