const escape = v => String(v).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
const num = v => +v.toFixed(3);
const pair = p => Array.isArray(p) && p.length === 2 && p.every(n=>Number.isFinite(n) && Math.abs(n) <= 100);
const safeRange = r => pair(r) && r[1] > r[0] && r[1]-r[0] >= 0.1;

export function plotSvg(spec) {
  const {id, x:[xmin,xmax], y:[ymin,ymax], curve, point, title} = spec;
  if (!/^[a-z][a-z0-9-]*$/.test(id) || !safeRange(spec.x) || !safeRange(spec.y))
    throw new TypeError("Expected an ID and finite plot bounds");
  const s=Math.min(236/(xmax-xmin),152/(ymax-ymin));
  const X=x=>num(160+(x-(xmin+xmax)/2)*s), Y=y=>num(107-(y-(ymin+ymax)/2)*s);
  const line=(x1,y1,x2,y2,style="")=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${style}/>`;
  const path=(d,style="")=>`<path d="${d}"${style}/>`;
  const circle=(cx,cy,r,style="")=>`<circle cx="${cx}" cy="${cy}" r="${r}"${style}/>`;
  // Conservative estimates for the demo's 12px font; no browser font measurements.
  const bounds=(value,x,y,anchor)=>{
    const width=[...String(value)].reduce((w,c)=>w+(/[\x00-\x7F]/.test(c)?8:13),0);
    const start=x-(anchor==="end"?width:anchor==="middle"?width/2:0);
    return {l:start-2,r:start+width+2,t:y-12,b:y+4};
  };
  const overlaps=(a,b)=>a.l<=b.r && a.r>=b.l && a.t<=b.b && a.b>=b.t;
  const labelBoxes=[];
  const text=(value,x,y,anchor="middle",extra="")=>{
    labelBoxes.push(bounds(value,x,y,anchor));
    return `<text x="${x}" y="${y}" text-anchor="${anchor}"${extra}>${escape(value)}</text>`;
  };
  const inX=x=>x>=xmin&&x<=xmax, inY=y=>y>=ymin&&y<=ymax;
  let axes="", labels="", guides="", mark="";
  const tick=t=>Number.isFinite(t)&&t!==0;
  if(inY(0)) {
    const ey=Y(0), rx=X(xmax);
    axes+=line(X(xmin),ey,rx,ey)+path(`M ${rx-6} ${ey-4} L ${rx} ${ey} L ${rx-6} ${ey+4}`);
    for(const t of (spec.xTicks??[]).filter(v=>tick(v)&&v>xmin&&v<xmax)) {
      const x=X(t);
      axes+=line(x,ey-3,x,ey+3);
      labels+=text(t,x,ey+16);
    }
    labels+=text("x",rx+11,ey+4,"start");
  }
  if(inX(0)) {
    const ex=X(0), ty=Y(ymax);
    axes+=line(ex,Y(ymin),ex,ty)+path(`M ${ex-4} ${ty+6} L ${ex} ${ty} L ${ex+4} ${ty+6}`);
    for(const t of (spec.yTicks??[]).filter(v=>tick(v)&&v>ymin&&v<ymax)) {
      const y=Y(t);
      axes+=line(ex-3,y,ex+3,y);
      labels+=text(t,ex-7,y+4,"end");
    }
    labels+=text("y",ex,ty-9);
  }
  if(inX(0)&&inY(0)) labels+=text("O",X(0)-7,Y(0)+14,"end");
  let shape="";
  const thick=' stroke-width="1.7"';
  if(curve?.type==="line" && pair(curve.through?.[0]) && pair(curve.through?.[1])){
    const [[ax,ay],[bx,by]]=curve.through;
    if(ax===bx && ay===by) throw new TypeError("Two distinct points are required");
    if(ax===bx) shape=line(X(ax),Y(ymin),X(ax),Y(ymax),thick);
    else { const f=x=>ay+(by-ay)*(x-ax)/(bx-ax); shape=line(X(xmin),Y(f(xmin)),X(xmax),Y(f(xmax)),thick); }
  } else if(curve?.type==="parabola" && pair(curve.vertex) && Number.isFinite(curve.a) && Math.abs(curve.a)<=10 && curve.a!==0) {
    const [h,k]=curve.vertex, f=x=>curve.a*(x-h)**2+k;
    const x1=xmin,x2=xmax,mid=(x1+x2)/2;
    const controlY=2*f(mid)-(f(x1)+f(x2))/2;
    shape=path(`M ${X(x1)} ${Y(f(x1))} Q ${X(mid)} ${Y(controlY)} ${X(x2)} ${Y(f(x2))}`,thick);
  } else if(curve?.type==="circle" && pair(curve.center) && Number.isFinite(curve.radius) && curve.radius>0 && curve.radius<=100) {
    shape=circle(X(curve.center[0]),Y(curve.center[1]),num(curve.radius*s),thick);
  } else throw new TypeError("Unsupported curve");
  if(point && pair(point.at) && inX(point.at[0]) && inY(point.at[1])) {
    const [x,y]=point.at;
    const px=X(x), py=Y(y);
    if(point.guides) {
      const dash=' stroke="#555" stroke-dasharray="4 3"';
      if(inY(0)) guides+=line(px,Y(0),px,py,dash);
      if(inX(0)) guides+=line(X(0),py,px,py,dash);
    }
    mark=circle(px,py,2.7,' fill="#111"');
    if(point.label) {
      const axisOrGuide=[];
      const avoidLine=(x1,y1,x2,y2)=>axisOrGuide.push({
        l:Math.min(x1,x2)-3,r:Math.max(x1,x2)+3,
        t:Math.min(y1,y2)-3,b:Math.max(y1,y2)+3
      });
      if(inY(0)) avoidLine(X(xmin),Y(0),X(xmax),Y(0));
      if(inX(0)) avoidLine(X(0),Y(ymin),X(0),Y(ymax));
      if(point.guides && inY(0)) avoidLine(px,Y(0),px,py);
      if(point.guides && inX(0)) avoidLine(X(0),py,px,py);

      function touchesCurve(box){
        // Limit the collision check to the visible, clipped part of the curve.
        const l=Math.max(xmin,(box.l-160)/s+(xmin+xmax)/2);
        const r=Math.min(xmax,(box.r-160)/s+(xmin+xmax)/2);
        const low=Math.max(ymin,(107-box.b)/s+(ymin+ymax)/2);
        const high=Math.min(ymax,(107-box.t)/s+(ymin+ymax)/2);
        if(l>r || low>high) return false;
        if(curve.type==="circle"){
          const [cx,cy]=curve.center;
          const near=Math.hypot(Math.max(l-cx,0,cx-r),Math.max(low-cy,0,cy-high));
          const far=Math.hypot(Math.max(Math.abs(l-cx),Math.abs(r-cx)),Math.max(Math.abs(low-cy),Math.abs(high-cy)));
          return near<=curve.radius && far>=curve.radius;
        }
        let samples;
        if(curve.type==="line"){
          const [[ax,ay],[bx,by]]=curve.through;
          if(ax===bx) return ax>=l && ax<=r;
          const f=x=>ay+(by-ay)*(x-ax)/(bx-ax);
          samples=[f(l),f(r)];
        }else{
          const [h,k]=curve.vertex;
          const f=x=>curve.a*(x-h)**2+k;
          samples=[f(l),f(r),f(Math.max(l,Math.min(r,h)))];
        }
        return Math.min(...samples)<=high && Math.max(...samples)>=low;
      }

      const slots=[
        [8,-8,"start"],[-8,-8,"end"],[8,17,"start"],[-8,17,"end"],
        [12,4,"start"],[-12,4,"end"],[0,-10,"middle"],[0,21,"middle"]
      ].map(([dx,dy,anchor])=>[num(px+dx),num(py+dy),anchor]);
      const inside=b=>b.l>=3 && b.r<=317 && b.t>=3 && b.b<=212;
      const fits=slot=>inside(bounds(point.label,...slot));
      const pointBox={l:px-3,r:px+3,t:py-3,b:py+3};
      const clear=slots.find(slot=>{
        const b=bounds(point.label,...slot);
        return inside(b) && ![...labelBoxes,...axisOrGuide,pointBox].some(o=>overlaps(b,o)) && !touchesCurve(b);
      });
      const [lx,ly,anchor]=clear??slots.find(fits)??slots[0];
      labels+=text(point.label,lx,ly,anchor,clear?' data-placement="clear"':' data-placement="review"');
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 215" role="img" aria-labelledby="${id}-title"><title id="${id}-title">${escape(title)}</title><defs><clipPath id="${id}-plot"><rect x="${X(xmin)}" y="${Y(ymax)}" width="${num((xmax-xmin)*s)}" height="${num((ymax-ymin)*s)}"/></clipPath></defs><g fill="none" stroke="#111" stroke-linecap="round" stroke-linejoin="round">${axes}<g clip-path="url(#${id}-plot)">${guides}${shape}${mark}</g></g><g fill="#111" font-family="serif" font-size="12">${labels}</g></svg>`;
}

export const examples = [
  {id:"line-demo", title:"직선 y = x + 1", x:[-4,4], y:[-4,4], xTicks:[-2,2], yTicks:[-2,2], curve:{type:"line",through:[[-2,-1],[2,3]]}, point:{at:[2,3],label:"P",guides:true}},
  {id:"parabola-demo", title:"포물선 y = x² − 2", x:[-4,4], y:[-4,4], xTicks:[-2,2], yTicks:[-2,2], curve:{type:"parabola",a:1,vertex:[0,-2]}, point:{at:[0,-2],label:"V"}},
  {id:"circle-demo", title:"중심 (1, 1), 반지름 2인 원", x:[-4,4], y:[-4,4], xTicks:[-2,2], yTicks:[-2,2], curve:{type:"circle",center:[1,1],radius:2}, point:{at:[1,1],label:"C"}},
];
