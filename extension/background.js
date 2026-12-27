const menuId = "read-selection";
const paceMenuId = "copy-web-speed";
const readerUrl = browser.runtime.getURL("index.html");
const keyFor = tabId => "reading-" + tabId;

browser.runtime.onInstalled.addListener(() => {
  browser.menus.create({ id: menuId, title: "Read selection in Stillword", contexts: ["selection"] });
  browser.menus.create({
    id: paceMenuId, title: "Copy reading speed to Stillword for Zen", contexts: ["page"],
    documentUrlPatterns: ["https://fuzzwah.github.io/stillword/*", "*://github.fuzzwah.com/stillword/*"],
  });
});

async function getReading(tab, info) {
  const selectionOnly = Boolean(info);
  try {
    const [frame] = await browser.scripting.executeScript({
      target: { tabId: tab.id, frameIds: [info?.frameId ?? 0] },
      files: [selectionOnly ? "selection.js" : "page.js"],
    });
    const reading = frame?.result;
    if (reading?.blocks?.length || reading?.markdown?.trim()) return reading;
  } catch {
    // Some frames and browser pages only expose the context menu's plain text.
  }
  if (info?.selectionText?.trim())
    return { title: tab.title || "Selected text", source: "Selection", blocks: [info.selectionText] };
  return { error: selectionOnly ? "Select some readable text and try again."
    : "Stillword couldn’t read this page. Try a web article or select a passage to read." };
}

async function openReader(tab, info) {
  if (!Number.isInteger(tab?.id)) return;
  let reading = await getReading(tab, info);
  if (new Blob([JSON.stringify(reading)]).size > 2 * 1024 * 1024)
    reading = { error: "This page is too large. Select a shorter passage to read." };
  const reader = await browser.tabs.create({ windowId: tab.windowId, url: "about:blank" });
  const key = keyFor(reader.id);
  try {
    // Keep each capture in browser memory while its reader tab is open.
    await browser.storage.session.set({ [key]: reading });
    await browser.tabs.update(reader.id, { url: readerUrl });
  } catch {
    await browser.storage.session.remove(key);
    await browser.tabs.update(reader.id, { url: readerUrl + "?unavailable" }).catch(() => {});
  }
}

async function copyWebSpeed(tab) {
  const [frame] = await browser.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => Number.parseInt(document.querySelector(".readerhead .speed span")?.textContent, 10),
  });
  const speed = frame?.result;
  if (!Number.isFinite(speed) || speed < 100 || speed > 1500) return;
  // The Firefox background page and reader tabs share the extension's local origin.
  const prefs = JSON.parse(localStorage.getItem("jetzt-desk") || "{}");
  localStorage.setItem("jetzt-desk", JSON.stringify({ ...prefs, preferredWpm: speed }));
  await browser.action.setBadgeText({ tabId: tab.id, text: String(speed) });
}

browser.action.onClicked.addListener(tab => openReader(tab));
browser.menus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === paceMenuId) return copyWebSpeed(tab);
  if (info.menuItemId === menuId) return openReader(tab, info);
});
browser.tabs.onRemoved.addListener(tabId => browser.storage.session.remove(keyFor(tabId)));
