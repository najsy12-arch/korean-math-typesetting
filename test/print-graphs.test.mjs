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

function pointPlacement(svg,label){
 const m=[...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)" text-anchor="(start|end|middle)" data-placement="(clear|review)">([^<]+)<\/text>/g)].find(m=>m[5]===label);
 assert.ok(m, `Expected placement metadata for ${label}`);
 return {x:Number(m[1]),y:Number(m[2]),anchor:m[3],status:m[4]};
}

test("a point on a rising line moves its label to the clear side",()=>{
 const p=pointPlacement(plotSvg(examples[0]),"P");
 assert.deepEqual(p,{x:190,y:42,anchor:"end",status:"clear"});
});

test("parabola and circle examples still place their single labels",()=>{
 for(const [spec,label] of [[examples[1],"V"],[examples[2],"C"]]){
  assert.equal(pointPlacement(plotSvg(spec),label).status,"clear");
 }
});

test("a crowded point keeps its label but flags it for review",()=>{
 const svg=plotSvg({...examples[0],point:{at:[-2.25,-.5],label:"P′",guides:true}});
 assert.equal(pointPlacement(svg,"P′").status,"review");
});

test("a point by the top edge keeps its label inside the SVG",()=>{
 const svg=plotSvg({...examples[0],curve:{type:"line",through:[[4,-4],[4,4]]},point:{at:[4,4],label:"끝",guides:true}});
 const p=pointPlacement(svg,"끝");
 assert.equal(p.status,"clear");
 assert.ok(p.y>=15 && p.x<=302);
});
