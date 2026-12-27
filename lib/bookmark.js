import { publicUrl } from "./import-source.js";

export const bookmarkPrefix = "stillword:position:";

function readRecord(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function progressPercent(index, frameCount, ended) {
  return ended
    ? 100
    : Math.min(100, Math.round((index / Math.max(1, frameCount - 1)) * 100));
}

export function recentDocuments() {
  const entries = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(bookmarkPrefix)) continue;
      const saved = readRecord(key);
      if (!Number.isSafeInteger(saved?.index) || saved.index < 0) continue;
      const id = key.slice(bookmarkPrefix.length);
      try {
        const url = new URL(saved.url || id);
        if (publicUrl(url.href).href !== id) continue;
        entries.push({
          id,
          url: url.href,
          title:
            (typeof saved.title === "string" && saved.title) ||
            url.pathname.split("/").pop() ||
            url.hostname,
          source: url.host + url.pathname + url.search,
          openedAt: saved.openedAt || 0,
          converted: saved.converted === true,
          index: saved.index,
          ended: saved.ended === true,
          frameCount: saved.frameCount || 0,
        });
      } catch {
        /* Skip an unreadable URL without hiding other documents. */
      }
    }
  } catch {
    /* Browser storage may be disabled. */
  }
  return entries
    .sort((a, b) => b.openedAt - a.openedAt || a.id.localeCompare(b.id))
    .slice(0, 10);
}

// Use the fetch URL so GitHub's file view and raw Markdown share a bookmark.
export function openBookmark(documentUrl, frameCount, title, converted) {
  const id = publicUrl(documentUrl).href;
  const key = bookmarkPrefix + id;
  const lastIndex = frameCount - 1;
  let index = 0;
  let ended = false;
  const saved = readRecord(key);
  if (Number.isSafeInteger(saved?.index) && saved.index >= 0) {
    index = Math.min(saved.index, lastIndex);
    ended = saved.ended === true && saved.index === lastIndex;
  }

  const details = {
    url: documentUrl,
    title,
    frameCount,
    converted,
    openedAt: Date.now(),
  };
  try {
    localStorage.setItem(key, JSON.stringify({ ...details, index, ended }));
  } catch {}

  let dirty = false;
  let lastWrite = 0;
  function flush() {
    if (!dirty) return;
    try {
      // Reading in an older tab must not change the most recent open time.
      const latest = readRecord(key) || details;
      localStorage.setItem(key, JSON.stringify({ ...latest, index, ended }));
      dirty = false;
    } catch {}
    lastWrite = Date.now();
  }

  return {
    id,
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
