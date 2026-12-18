"use strict";

// Register display math before paragraphs so even fenced formulas immediately
// following prose are parsed as blocks. Both fences may touch the TeX itself.
module.exports = function registerDisplayMath(md, rule, label, render) {
  const delimiter = /(?<!\\)(?:\\\\)*\$\$/g;
  const closing = text => {
    const trailing = /(?<!\\)(?:\\\\)*\$\$\s*$/.exec(text);
    return trailing ? trailing.index + trailing[0].indexOf("$$") : -1;
  };
  md.block.ruler.before("fence", rule, (state, start, end, silent) => {
    if (state.sCount[start] - state.blkIndent >= 4) return false;
    const line = n => state.src.slice(state.bMarks[n] + state.tShift[n], state.eMarks[n]);
    const first = line(start);
    if (!first.startsWith("$$")) return false;
    let last = start;
    const parts = [];
    for (; last < end; last++) {
      if (!silent && last > start && state.sCount[last] < state.blkIndent && !state.isEmpty(last)) break;
      const value = last === start ? first.slice(2) : line(last);
      const close = closing(value);
      if (close >= 0) {
        parts.push(value.slice(0, close));
        const tex = parts.join("\n").trim();
        if (!tex || [...tex.matchAll(delimiter)].length) {
          throw new Error(label() + ": invalid display formula near line " + (start + 1));
        }
        if (!silent) {
          const token = state.push(rule, "", 0);
          token.block = true;
          token.map = [start, last + 1];
          token.content = tex;
          state.line = last + 1;
        }
        return true;
      }
      if ([...value.matchAll(delimiter)].length) break;
      parts.push(value);
    }
    if (silent) return false;
    throw new Error(label() + ": unclosed display formula near line " + (start + 1));
  }, {alt: ["paragraph", "reference", "blockquote", "list"]});
  md.renderer.rules[rule] = (tokens, i) =>
    '<div class="math-block" role="region" aria-label="公式，可横向滚动" tabindex="0">' +
    render(tokens[i].content, true) + '</div>\n';
};
