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
  const text=(value,x,y,anchor="middle")=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${escape(value)}</text>`;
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
      const left=px>X(xmax)-40, below=py<Y(ymax)+18;
      labels+=text(point.label,px+(left?-7:7),py+(below?14:-7),left?"end":"start");
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 215" role="img" aria-labelledby="${id}-title"><title id="${id}-title">${escape(title)}</title><defs><clipPath id="${id}-plot"><rect x="${X(xmin)}" y="${Y(ymax)}" width="${num((xmax-xmin)*s)}" height="${num((ymax-ymin)*s)}"/></clipPath></defs><g fill="none" stroke="#111" stroke-linecap="round" stroke-linejoin="round">${axes}<g clip-path="url(#${id}-plot)">${guides}${shape}${mark}</g></g><g fill="#111" font-family="serif" font-size="12">${labels}</g></svg>`;
}

export const examples = [
  {id:"line-demo", title:"직선 y = x + 1", x:[-4,4], y:[-4,4], xTicks:[-2,2], yTicks:[-2,2], curve:{type:"line",through:[[-2,-1],[2,3]]}, point:{at:[2,3],label:"P",guides:true}},
  {id:"parabola-demo", title:"포물선 y = x² − 2", x:[-4,4], y:[-4,4], xTicks:[-2,2], yTicks:[-2,2], curve:{type:"parabola",a:1,vertex:[0,-2]}, point:{at:[0,-2],label:"V"}},
  {id:"circle-demo", title:"중심 (1, 1), 반지름 2인 원", x:[-4,4], y:[-4,4], xTicks:[-2,2], yTicks:[-2,2], curve:{type:"circle",center:[1,1],radius:2}, point:{at:[1,1],label:"C"}},
];
