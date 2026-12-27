export function blocksFrom(root, { include = () => true, textOf = node => node.textContent } = {}) {
  const out = [];
  let line = "";
  const flush = () => {
    const value = line.replace(/\s+/g, " ").trim();
    if (value) out.push(value);
    line = "";
  };
  function visit(node) {
    if (!include(node)) return;
    if (node.nodeType === 3) {
      line += textOf(node);
      return;
    }
    if (node.nodeType !== 1) return;
    if (node.tagName === "PRE") {
      flush();
      const code = node.querySelector("code") || node;
      const language =
        [...code.classList, ...node.classList]
          .map((name) => /^(?:language|lang)-(.+)$/.exec(name)?.[1])
          .find(Boolean) ||
        code.getAttribute("data-language") ||
        node.getAttribute("data-language") ||
        node.getAttribute("lang") ||
        (node.classList.contains("mermaid") ? "mermaid" : "");
      out.push({ code: textOf(code), language });
      return;
    }
    const block =
      /^(ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|BR|DD|DIV|DL|DT|FIGCAPTION|H[1-6]|HR|LI|MAIN|OL|P|PRE|SECTION|TABLE|TD|TH|TR|UL)$/.test(
        node.tagName,
      );
    if (block) flush();
    if (node.tagName === "IMG")
      line += " " + (node.getAttribute("alt") || "") + " ";
    else node.childNodes.forEach(visit);
    if (block) flush();
  }
  visit(root);
  flush();
  return out;
}
