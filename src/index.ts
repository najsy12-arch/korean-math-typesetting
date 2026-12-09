// 줄바꿈 규칙 (모든 문제 화면 공통)
// 1) 낱말과 식은 중간에서 끊지 않는다: 식은 앞뒤에 붙은 글자(조사 등)와 한 덩어리로 다음 줄로 내려간다.
// 2) 덩어리가 한 줄보다 길면, 맨 바깥의 등호(=) 앞에서만 끊어 등호부터 다음 줄로 내린다.
// 3) 등호에서 끊은 조각 하나가 그래도 한 줄보다 길면(그때만) 그 조각 안에서 맨 바깥 쉼표 뒤, 또는 KaTeX 기본 끊김(+, -, 부등호 뒤)에서 끊는다.

/** 인라인 식을 맨 바깥 '=' 앞에서 나눈다. 뒤 조각은 '{}=' 로 시작해 등호 간격을 지킨다. */
export function splitAtEquals(src:string):string[]{
  if(/\\begin|\\end/.test(src))return [src];
  const lefts=(src.match(/\\left(?![a-zA-Z])/g)||[]).length,rights=(src.match(/\\right(?![a-zA-Z])/g)||[]).length;
  if(lefts!==rights)return [src];
  const cuts:number[]=[];let depth=0,lr=0;
  for(let i=0;i<src.length;i++){
    const c=src[i];
    if(c==='\\'){
      if(src.startsWith('\\left',i)&&!/[a-zA-Z]/.test(src[i+5]||''))lr++;
      else if(src.startsWith('\\right',i)&&!/[a-zA-Z]/.test(src[i+6]||''))lr--;
      else if(/[{}]/.test(src[i+1]||''))lr+=src[i+1]==='{'?1:-1;
      i++;while(i+1<src.length&&/[a-zA-Z]/.test(src[i])&&/[a-zA-Z]/.test(src[i+1]))i++;
      continue;
    }
    if(c==='{'||c==='('||c==='[')depth++;else if(c==='}'||c===')'||c===']')depth--;
    else if(c==='='&&depth===0&&lr===0&&i>0&&src.slice(0,i).trim()!=='')cuts.push(i);
  }
  if(!cuts.length)return [src];
  const out:string[]=[];let prev=0;
  for(const k of cuts){out.push(src.slice(prev,k));prev=k;}
  out.push(src.slice(prev));
  return out.map((s,j)=>j===0?s:'{}'+s).filter(s=>s.trim()!==''&&s!=='{}');
}

export type MathToken={kind:'text';text:string}|{kind:'math';src:string;display:boolean;raw:string};
export function tokenizeMath(text:string):MathToken[]{
  const parts=text.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+?\$|\\\[[\s\S]*?\\\]|\\\([^\n]*?\\\))/g);
  const out:MathToken[]=[];
  for(const [index,p] of parts.entries()){
    if(!p)continue;
    if(index%2===0){out.push({kind:'text',text:p});continue;}
    const display=p.startsWith('$$')||p.startsWith('\\[');
    const math=display||p.startsWith('$')||p.startsWith('\\(');
    if(!math){out.push({kind:'text',text:p});continue;}
    const src=p.slice(display?2:p.startsWith('$')?1:2,display?-2:p.startsWith('$')?-1:-2);
    out.push({kind:'math',src,display,raw:p});
  }
  return out;
}

/** 글 + 식 덩어리. word = 앞에 붙은 글자 + 식 조각들 + 뒤에 붙은 글자 */
export type MathSeg={kind:'text';text:string}|{kind:'display';src:string;raw:string}|{kind:'word';prefix:string;pieces:string[];suffix:string;raw:string};
export function groupMath(text:string):MathSeg[]{
  const toks=tokenizeMath(text);const out:MathSeg[]=[];
  let owner:Extract<MathSeg,{kind:'word'}>|null=null,prefix='';
  for(let t=0;t<toks.length;t++){
    const tok=toks[t];
    if(tok.kind==='text'){
      let s=tok.text;
      if(owner){const m=s.match(/^[^\s]+/);if(m&&m[0].length<=8){owner.suffix=m[0];s=s.slice(m[0].length);}owner=null;}
      const next=toks[t+1];
      if(next&&next.kind==='math'&&!next.display){
        const m=s.match(/[^\s]+$/);
        if(m&&m[0].length<=8){prefix=m[0];s=s.slice(0,s.length-m[0].length);}
      }
      if(s)out.push({kind:'text',text:s});
      continue;
    }
    if(tok.display){owner=null;prefix='';out.push({kind:'display',src:tok.src,raw:tok.raw});continue;}
    const w:Extract<MathSeg,{kind:'word'}>={kind:'word',prefix,pieces:splitAtEquals(tok.src),suffix:'',raw:tok.raw};
    prefix='';out.push(w);owner=w;
  }
  return out;
}

/** 조각 안의 맨 바깥 쉼표 뒤에서 나눈다(괄호·중괄호 안의 쉼표는 그대로). 조각이 한 줄보다 길 때만 실제로 끊긴다. */
export function splitAtCommas(src:string):string[]{
  if(/\\begin|\\end/.test(src))return [src];
  const out:string[]=[];let depth=0,prev=0;
  for(let i=0;i<src.length;i++){
    const c=src[i];
    if(c==='\\'){
      if(src.startsWith('\\left',i)&&!/[a-zA-Z]/.test(src[i+5]||''))depth++;
      else if(src.startsWith('\\right',i)&&!/[a-zA-Z]/.test(src[i+6]||''))depth--;
      else if(/[{}]/.test(src[i+1]||'')){/* \{ \} 는 집합 괄호 */depth+=src[i+1]==='{'?1:-1;}
      i++;while(i+1<src.length&&/[a-zA-Z]/.test(src[i])&&/[a-zA-Z]/.test(src[i+1]))i++;
      continue;
    }
    if(c==='{'||c==='('||c==='[')depth++;else if(c==='}'||c===')'||c===']')depth--;
    else if(c===','&&depth===0&&i<src.length-1){out.push(src.slice(prev,i+1));prev=i+1;}
  }
  out.push(src.slice(prev));
  return out.filter(s=>s.trim()!=='');
}
