import { groupMath, splitAtCommas } from "../dist/index.js";
import { examples } from "./examples.mjs";
const input = document.querySelector("#input");
const original = document.querySelector("#original");
const list = document.querySelector("#segments");
const count = document.querySelector("#count");
const add = (owner, tag, value) => { const el = document.createElement(tag); el.textContent = value; owner.append(el); };
function render() {
  original.textContent = input.value;
  list.replaceChildren();
  const data = groupMath(input.value);
  let breaks = 0;
  for (const item of data) {
    const row = document.createElement("li");
    if (item.kind === "text") { add(row, "span", "텍스트: "); add(row, "code", item.text); }
    if (item.kind === "display") { add(row, "span", "별도 수식: "); add(row, "code", item.src); }
    if (item.kind === "word") {
      add(row, "span", "함께 묶기: ");
      add(row, "code", item.prefix + item.raw + item.suffix);
      const options = [];
      if (item.pieces.length > 1) {
        options.push("등호 앞: " + item.pieces.map(x=>x.replace(/^\{\}/,"")).join("  |  "));
        breaks += item.pieces.length - 1;
      }
      for (const fragment of item.pieces) {
        const commas = splitAtCommas(fragment);
        if (commas.length > 1) {
          options.push("쉼표 뒤: " + commas.join("  |  "));
          breaks += commas.length - 1;
        }
      }
      for (const option of options) { row.append(document.createElement("br")); add(row, "mark", option); }
    }
    list.append(row);
  }
  count.textContent = data.length ? "줄바꿈 후보 " + breaks + "곳" : "문장을 입력해 주세요.";
}
for (const button of document.querySelectorAll("[data-example]"))
  button.addEventListener("click", () => { input.value = examples[button.dataset.example]; render(); });
input.addEventListener("input", render);
input.value = examples.particle;
render();
