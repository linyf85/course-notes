"use strict";
const assert = require("node:assert/strict");
const {test} = require("node:test");
const MarkdownIt = require("markdown-it");
const katex = require("katex");
const register = require("./math-blocks.cjs");

function parser() {
  const md = new MarkdownIt();
  register(md, "formula", () => "fixture", tex =>
    katex.renderToString(tex, {displayMode:true, throwOnError:true}));
  return md;
}

test("all fence forms preserve the same exact TeX", () => {
  const tex = "\\frac{1}{x}\n+2";
  const variants = ["$$"+tex+"$$", "$$\n"+tex+"$$", "$$"+tex+"\n$$", "$$\n"+tex+"\n$$"];
  for (const block of variants) {
    const input = "推导：\n" + block + "\n继续。";
    const tokens = parser().parse(input, {});
    const formula = tokens.filter(t => t.type === "formula");
    assert.equal(formula.length, 1);
    assert.equal(formula[0].content, tex);
    assert.match(parser().render(input), /<\/p>\n<div class="math-block".*katex-display/);
    assert.match(parser().render(input), /<\/div>\n<p>继续。<\/p>/);
  }
});

test("standalone, nested list and quoted math are separate blocks", () => {
  for (const input of ["$$x+y$$", "- 项目\n  $$x+\n  y$$", "> $$x+\n> y$$", "- 项目\n$$x+y$$", "- 项目\n$$\nx+\ny\n$$\n后文"]) {
    assert.equal(parser().parse(input, {}).filter(t => t.type === "formula").length, 1);
  }
});

test("code examples are not treated as mathematics", () => {
  const input = "~~~tex\n$$example$$\n~~~\n\n    $$example$$";
  assert.equal(parser().parse(input, {}).filter(t => t.type === "formula").length, 0);
});

test("unclosed standalone fences fail instead of displaying raw TeX", () => {
  assert.throws(() => parser().render("$$x+y"), /fixture: unclosed display formula/);
});
