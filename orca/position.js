// Desktop isolates localStorage by plugin. Orca also keeps view state per tab.
export function openPosition(editor, id, count) {
  const key = "stillword:document:" + id;
  let saved = editor.getViewState?.();
  if (saved?.id !== id) {
    try {
      saved = JSON.parse(localStorage.getItem(key));
    } catch {
      saved = null;
    }
  }
  const initialIndex = Number.isSafeInteger(saved?.index)
    ? Math.max(0, Math.min(saved.index, count - 1)) : 0;
  return {
    initialIndex,
    initialEnded: saved?.ended === true && initialIndex === count - 1,
    flush() {}, // Every move is saved synchronously before the frame can unload.
    update(index, ended) {
      const state = { id, index, ended };
      editor.setViewState?.(state);
      try {
        localStorage.setItem(key, JSON.stringify(state));
      } catch {
        // The current tab can still resume using Orca's view state.
      }
    },
  };
}
