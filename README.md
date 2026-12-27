# Stillword

[Open the reader](https://fuzzwah.github.io/stillword/) · [Try a Mermaid diagram](https://fuzzwah.github.io/stillword/?sample=diagram)

Stillword reads Markdown, text files and public web articles one word at a time. A fixed focal letter and punctuation-aware timing follow the original [jetzt](https://github.com/Fuzzwah/jetzt) reader. Drop a file, paste text or enter a URL. Files and diagrams are processed in your browser.

Fenced code stays in an indented panel beneath the reader. Mermaid fences render as diagrams with an expandable source view. Playback pauses at each block by default. Press Space to continue with the diagram or code in view.

Playback starts at 500 WPM. Use the speed buttons or arrow keys to set your pace. Stillword remembers your choice in this browser profile for future visits.

Arrow keys change speed (up/down) or jump sentences (left/right). Hold Alt with left/right to jump paragraphs. F toggles focus view, 0 switches theme and ? opens all shortcuts.

## URL imports

Link straight to a document with `?url=<encoded-document-url>`. [Open this README in Stillword](https://fuzzwah.github.io/stillword/?url=https%3A%2F%2Fgithub.com%2FFuzzwah%2Fstillword%2Fblob%2Fmain%2FREADME.md). The reader opens paused at your last reading position for that URL, or at the first word on your first visit. Under **Open a source**, **Recently opened** lists your ten most recently opened URLs with their titles and reading progress. Select one to resume. Older bookmarks show a filename and saved position until you reopen them. Bookmarks stay in your browser profile. A shared link opens at each reader’s own place. Opening a document from the URL tab also creates a shareable address you can copy from your browser.

When generating links, encode the whole source URL so its own query parameters stay intact:

```js
const link = new URL("https://fuzzwah.github.io/stillword/");
link.searchParams.set("url", documentUrl);
```

The GitHub Pages build reads URLs directly when their origin permits browser access, including GitHub Markdown file links. For sites that block direct reading, the URL tab offers an explicit retry via markdown.new. This sends the address to that service. You can also paste the article.

## Orca Desktop plug-in

1. In Orca Desktop 1.4.248 or later, open **Settings → Plugins → Add plugin → From a Git URL…**.
2. Paste `https://github.com/Fuzzwah/stillword`, select **Continue**, then **Install**. Enable Stillword if prompted.
3. Open a `.md` or `.markdown` file, select **Stillword** in the editor view switcher, then press **Space**.

The repository URL resolves to the latest version tag. To pin version 1.0.0, use `https://github.com/Fuzzwah/stillword#v1.0.0`. For a folder install, extract [stillword-orca.zip](https://github.com/Fuzzwah/stillword/raw/refs/heads/gh-pages/stillword-orca.zip) and select the folder containing `orca-plugin.json`.

Orca supplies the open document, including files on paired hosts. Code and Mermaid diagrams render locally. Stillword pauses when the buffer changes. Each distinct version of a document has its own bookmark, so reopening unchanged text resumes at the saved word. Identical copies share progress. Use Orca’s Quick Open to revisit a file. The desktop plug-in keeps speed and bookmarks in its own local storage.

To develop the plug-in, run `npm ci` and `npm run build:orca` with Node.js 24 and `zip` available. Load `build/stillword-orca/` as an Orca development folder. Run `orca plugin validate build/stillword-orca` and `orca plugin check build/stillword-orca` to check the package. The Pages build publishes the ZIP on each push. To release a new Git-installable version, bump `version` in `orca/orca-plugin.json`. The publishing workflow tags the packaged editor with that version.

## Development

Use Node.js 24. Run `npm ci`, then `npm start` for a local preview, or `npm run build` to produce the static site in `dist/`. Mermaid is bundled as a local asset and loaded only for diagram blocks. The Pages workflow builds and deploys pushes to main.

Third-party licences and the original jetzt notice are in `public/licenses/`.
