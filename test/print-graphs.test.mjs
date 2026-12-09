import {test} from "node:test";
import assert from "node:assert/strict";
import {examples,plotSvg} from "../demo/print-graphs/plot.mjs";
test("three fixtures have named SVGs with distinct clipping IDs",()=>{
 for(const x of examples){const s=plotSvg(x);assert.ok(s.includes('viewBox="0 0 320 215"'));assert.ok(s.includes(`aria-labelledby="${x.id}-title"`));assert.ok(s.includes(`clip-path="url(#${x.id}-plot)"`));}
});
test("parabola uses a quadratic, and the circle uses one radius even for unequal bounds",()=>{
 assert.match(plotSvg(examples[1]),/ Q /);
 assert.match(plotSvg({...examples[2],x:[-3,3]}),/<circle cx="[\d.]+" cy="[\d.]+" r="38" stroke-width="1.7"\/>/);
});
test("first fixture adds dashed projections; offscreen axes do not get origin labels",()=>{
 assert.match(plotSvg(examples[0]),/stroke-dasharray="4 3"/);
 assert.doesNotMatch(plotSvg({...examples[0],x:[1,4]}),/>O<|>y</);
});
test("invalid geometry is rejected and text escapes markup",()=>{
 assert.throws(()=>plotSvg({...examples[0],x:[1,1]}),TypeError);
 assert.throws(()=>plotSvg({...examples[0],id:'"><fake>'}),TypeError);
 assert.doesNotMatch(plotSvg({...examples[0],title:"<fake>",point:{...examples[0].point,label:"<fake>"}}),/<fake>/);
});
