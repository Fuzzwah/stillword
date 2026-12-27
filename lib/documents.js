import { marked } from "./marked.js";
import Readability from "./readability.js";
import { parseWords, weights } from "./jetzt.js";

export const sampleTitle = "Midnight on the Derwent";
export const sampleBlocks = [
  "Midnight settles over the Derwent. From the end of the jetty, the city looks close enough to touch. A ferry light slips behind a moored yacht and comes out the other side.",
  "On the timber beside me, a fisherman unclips a tiny bell from the tip of his rod. He puts it in his coat pocket. For a minute we can hear the water working its way through the mussels underneath our feet.",
  "Across the river a kitchen window goes dark. The reflection stays a moment longer, broken into little yellow pieces by the wake of a boat I never saw.",
];
export function makeDocument(title, source, blocks) {
  const frames = [],
    sentences = [],
    paragraphs = [];
  let count = 0,
    codeIndex = -1,
    codeCount = 0;
  for (const [p, block] of blocks.entries()) {
    if (typeof block !== "string") {
      codeIndex = p;
      codeCount++;
      paragraphs.push(frames.length);
      sentences.push(frames.length);
      frames.push({
        token: "",
        decorator: "",
        weight: 2.8,
        p,
        codeIndex,
        codeNumber: codeCount,
        isCode: true,
        ordinal: count,
      });
      continue;
    }
    const parsed = parseWords(block);
    if (!parsed.length) continue;
    paragraphs.push(frames.length);
    let nextSentence = true;
    for (const [i, inst] of parsed.entries()) {
      const word = inst.token.trim();
      if (nextSentence && word) {
        sentences.push(frames.length);
        nextSentence = false;
      }
      let weight = weights[inst.modifier];
      if (inst.modifier === "normal")
        weight =
          [1, 1, 1, 1, 1, 1, 1.2, 1.2, 1.4, 1.4, 1.8, 1.8, 2, 2][word.length] ||
          1;
      if (i === 0) weight = Math.max(2, weight);
      if (i === parsed.length - 1) weight = Math.max(2.8, weight);
      if (word && !(i && parsed[i - 1].decorator === "-")) count++;
      frames.push({
        ...inst,
        weight,
        p,
        codeIndex,
        codeNumber: codeCount,
        ordinal: count,
      });
      if (/[.!?…]$/.test(inst.token + inst.decorator)) nextSentence = true;
    }
  }
  if (!frames.length) throw Error("This source contains no readable text.");
  return {
    title,
    source,
    blocks,
    frames,
    count,
    codeCount,
    sentences,
    paragraphs,
  };
}
function inertDocument(markup) {
  const doc = document.implementation.createHTMLDocument("");
  const template = doc.createElement("template");
  template.innerHTML = markup;
  doc.body.append(template.content);
  doc
    .querySelectorAll(
      'script,style,noscript,template,iframe,svg,form,button,nav,aside,footer,[hidden],[aria-hidden="true"]',
    )
    .forEach((el) => el.remove());
  return doc;
}
function blocksFrom(root) {
  const out = [];
  let line = "";
  const flush = () => {
    const value = line.replace(/\s+/g, " ").trim();
    if (value) out.push(value);
    line = "";
  };
  function visit(node) {
    if (node.nodeType === 3) {
      line += node.nodeValue;
      return;
    }
    if (node.nodeType !== 1) return;
    if (
      node.tagName === "PRE" ||
      (node.tagName === "CODE" && node.textContent.length > 20)
    ) {
      flush();
      const code = node.querySelector("code") || node;
      const language =
        [...code.classList, ...node.classList]
          .map((name) => /^(?:language|lang)-(.+)$/.exec(name)?.[1])
          .find(Boolean) ||
        code.getAttribute("data-language") ||
        node.getAttribute("data-language") ||
        "";
      out.push({ code: code.textContent, language });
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
export function extract(content, { name, source, html = false }) {
  if (!content.trim()) throw Error("This source is empty.");
  const doc = inertDocument(
    html
      ? content
      : marked.parse(content.replace(/^---\r?\n[\s\S]*?\r?\n---\s*\r?\n/, "")),
  );
  let root = doc.body;
  let title = doc.querySelector("h1")?.textContent.trim() || name;
  if (html) {
    const article = new Readability(doc.cloneNode(true), {
      charThreshold: 80,
      keepClasses: true,
    }).parse();
    if (article?.content) {
      root = inertDocument(article.content).body;
      title = article.title || title;
    } else root = doc.querySelector('article,main,[role="main"]') || doc.body;
  }
  root.querySelectorAll("title,meta,link,head").forEach((el) => el.remove());
  return makeDocument(title || "Untitled document", source, blocksFrom(root));
}
