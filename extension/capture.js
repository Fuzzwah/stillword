import { blocksFrom } from "../lib/blocks.js";

const ignore = "script,style,noscript,template,iframe,svg,canvas,form,button,input,select,textarea,nav,[hidden],[aria-hidden=true]";

function selectedPart(node, range) {
  const clipped = document.createRange();
  clipped.selectNodeContents(node);
  if (range.compareBoundaryPoints(Range.START_TO_START, clipped) > 0)
    clipped.setStart(range.startContainer, range.startOffset);
  if (range.compareBoundaryPoints(Range.END_TO_END, clipped) < 0)
    clipped.setEnd(range.endContainer, range.endOffset);
  return clipped.toString();
}

function readBlocks(root, range) {
  return blocksFrom(root, {
    include(node) {
      if (range && !range.intersectsNode(node)) return false;
      if (node.nodeType !== Node.ELEMENT_NODE) return true;
      if (node.matches(ignore)) return false;
      const style = getComputedStyle(node);
      return style.display !== "none" && style.visibility !== "hidden";
    },
    textOf(node) {
      return range ? selectedPart(node, range) : node.textContent;
    },
  });
}

export function capture(selectionOnly) {
  const source = location.hostname || "Local file";
  const title = document.title || source;
  const selection = getSelection();
  if (selectionOnly && (!selection || selection.isCollapsed)) return null;
  if (document.contentType === "text/plain" || document.contentType === "text/markdown") {
    const markdown = selectionOnly ? selection.toString() : document.body.innerText;
    return { title, source, markdown };
  }
  if (!selectionOnly) return { title, source, blocks: readBlocks(document.body, null) };

  const blocks = [];
  for (let i = 0; i < selection.rangeCount; i++) {
    const range = selection.getRangeAt(i);
    if (range.collapsed) continue;
    const ancestor = range.commonAncestorContainer;
    const element = ancestor.nodeType === Node.ELEMENT_NODE ? ancestor : ancestor.parentElement;
    if (element) {
      for (const block of readBlocks(element.closest("pre") || element, range)) blocks.push(block);
    }
  }
  return { title, source, blocks };
}
