import { publicUrl } from "./import-source.js";

// Use the fetch URL so GitHub's file view and raw Markdown share a bookmark.
export function openBookmark(documentUrl, frameCount) {
  const key = "stillword:position:" + publicUrl(documentUrl).href;
  const lastIndex = frameCount - 1;
  let index = 0;
  let ended = false;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Number.isSafeInteger(saved?.index) && saved.index >= 0) {
      index = Math.min(saved.index, lastIndex);
      ended = saved.ended === true && saved.index === lastIndex;
    }
  } catch {}

  let dirty = false;
  let lastWrite = 0;
  function flush() {
    if (!dirty) return;
    try {
      localStorage.setItem(key, JSON.stringify({ index, ended }));
      dirty = false;
    } catch {}
    lastWrite = Date.now();
  }

  return {
    initialIndex: index,
    initialEnded: ended,
    flush,
    update(nextIndex, nextEnded, immediate) {
      if (index === nextIndex && ended === nextEnded) return;
      index = nextIndex;
      ended = nextEnded;
      dirty = true;
      if (immediate || Date.now() - lastWrite >= 1000) flush();
    },
  };
}
