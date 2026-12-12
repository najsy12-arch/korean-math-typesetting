# Korean Math Typesetting Kit

A small TypeScript library that finds **line-break candidates** in Korean prose mixed with LaTeX. It does not render formulas or calculate line widths. The renderer decides which candidates actually fit.

```js
import { groupMath, splitAtCommas } from "korean-math-typesetting";

const segments = groupMath("함수 $f(x)=x^2$의 그래프를 그리시오.");
const formula = segments.find((segment) => segment.kind === "word");
// formula.pieces: ["f(x)", "{}=x^2"]
// formula.suffix: "의"

splitAtCommas("(a,b),c"); // ["(a,b),", "c"]
```

## Behavior

- Recognizes inline `$…$` and `\(…\)` and display `$$…$$` and `\[…\]`.
- Keeps short, directly attached text (e.g. a Korean particle) with an inline formula. This is a whitespace-based heuristic, not a Korean morphological analyzer.
- Prefers a break immediately **before** a top-level equals sign. The `{}` keeps the relation spacing when the fragment is passed to a LaTeX renderer.
- Offers breaks **after** top-level commas as a fallback. Delimiter nesting and matrix environments are preserved for the supported cases.

This is not a full TeX parser and does not cover all macros, delimiter escapes or malformed TeX. KaTeX/MathJax and CSS are left to the consumer.

## Try your own text

**[Open the live demo / 설치 없이 데모 열기](https://korean-math-typesetting-demo.vercel.app/)**. It includes both tools and runs in your browser without a login.

The local [browser demo](demo/index.html) has three original examples and shows the source text, attached Korean particles, and candidate breaks side by side. It does not send your text anywhere or display a rendered equation.

```sh
npm install
npm run build
python3 -m http.server 4173 --bind 127.0.0.1
```

Open `http://127.0.0.1:4173/demo/` while the server is running. 브라우저에서 직접 문장을 바꾸며 결과를 볼 수 있습니다.

## Print-oriented coordinate graphs

The [graph demo](demo/print-graphs/index.html), served at `/demo/print-graphs/` by the local server above, uses three original fixtures: a line, a parabola and a circle. It shows equal axis scaling, sparse ticks, grayscale guides and an optional narrow worksheet column. The SVG renderer is independent of the line-breaking API and does not parse arbitrary formulas. The single point label tries eight positions against the visible curve, axes, guides and existing text. If none is clear, the SVG marks the label `data-placement="review"` and the demo asks for a preview check. This is estimated placement, not a guarantee across printer fonts.

같은 로컬 서버에서 **흑백 시험지 그래프** 예제를 열면 직선·포물선·원을 좁은 칸과 넓은 칸으로 비교할 수 있습니다. 실물 인쇄물은 검증하지 않았습니다.

## Build the static demo

Run `npm run build:demo` after installing dependencies. It collects only the demo pages and compiled browser JavaScript into `site/`. Serve or upload that directory as static files; no backend or credentials are needed. The hosted demo is deployed separately from the MathDoctor app.

## Verify locally

```sh
npm install
npm test
```

## 한국어

한국어 지문에 LaTeX 수식이 섞였을 때 식과 조사가 줄 끝에서 따로 떨어지지 않도록 묶고, 긴 식을 어느 위치에서 나눌지 후보를 제공해요. 실제 수식 표시나 줄 너비 측정은 사용하는 렌더러에서 담당합니다.

Published source preview. No open-source license has been selected yet.
