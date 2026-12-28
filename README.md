# Stillword

[Open the reader](https://fuzzwah.github.io/stillword/) · [Try a Mermaid diagram](https://fuzzwah.github.io/stillword/?sample=diagram)

Stillword reads Markdown, text files and public web articles one word at a time. A fixed focal letter and punctuation-aware timing follow the original [jetzt](https://github.com/Fuzzwah/jetzt) reader. Drop a file, paste text or enter a URL. Files and diagrams are processed in your browser.

Fenced code stays in an indented panel beneath the reader. Mermaid fences render as diagrams with an expandable source view. Playback pauses at each block by default. Press Space to continue with the diagram or code in view.

Opening a document starts playback automatically at your saved speed, or 500 WPM on your first visit. Press Space to pause or resume. Use the speed buttons or arrow keys to set your pace. Stillword remembers your choice in this browser profile for future visits.

Arrow keys change speed (up/down) or jump sentences (left/right). Hold Alt with left/right to jump paragraphs. F toggles focus view, 0 switches theme and ? opens all shortcuts.

## URL imports

Link straight to a document with `?url=<encoded-document-url>`. [Open this README in Stillword](https://fuzzwah.github.io/stillword/?url=https%3A%2F%2Fgithub.com%2FFuzzwah%2Fstillword%2Fblob%2Fmain%2FREADME.md). The reader starts at your last reading position for that URL, or at the first word on your first visit. Completed documents stay at Replay. Under **Open a source**, **Recently opened** lists your ten most recently opened URLs with their titles and reading progress. Select one to resume. Older bookmarks show a filename and saved position until you reopen them. Bookmarks stay in your browser profile. A shared link opens at each reader’s own place. Opening a document from the URL tab also creates a shareable address you can copy from your browser.

When generating links, encode the whole source URL so its own query parameters stay intact:

```js
const link = new URL("https://fuzzwah.github.io/stillword/");
link.searchParams.set("url", documentUrl);
```

The GitHub Pages build reads URLs directly when their origin permits browser access, including GitHub Markdown file links. For sites that block direct reading, the URL tab offers an explicit retry via markdown.new. This sends the address to that service. You can also paste the article.

## Zen browser extension

[Download the Zen extension ZIP](https://github.com/Fuzzwah/stillword/raw/refs/heads/gh-pages/stillword-zen.zip). In Zen, open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and select the ZIP. Pin Stillword to the toolbar from the Extensions menu.

- Click **Stillword** on the toolbar to read the visible page content in a new tab. This uses the page already loaded in Zen, including signed-in articles.
- Highlight a passage, right-click and choose **Read selection in Stillword**. Selecting part of a code block reads just that part in the code panel. Frames that only expose plain text use the selected text.
- Both actions start reading immediately at your saved speed. To bring over your existing web preference, open the [Stillword web reader](https://fuzzwah.github.io/stillword/), right-click its background and choose **Copy reading speed to Stillword for Zen**. The toolbar badge shows the copied WPM.
- Code and Mermaid diagrams appear beneath the word stream. Captures stay in browser memory for the reader tab. Refreshing the tab keeps the capture. After a browser restart, reopen it from the source page.

The ZIP is an unsigned development build. Temporary installation lasts until Zen restarts. A permanent installation needs a [Mozilla-signed extension](https://extensionworkshop.com/documentation/publish/self-distribution/). From a source checkout, `npm ci && npm run build:zen` creates `dist/stillword-zen.zip` with the manifest at its root, ready for Mozilla’s unlisted signing process.

## Orca Desktop plug-in

1. In Orca Desktop 1.4.248 or later, open **Settings → Plugins → Add plugin → From a Git URL…**.
2. Paste `https://github.com/Fuzzwah/stillword`, select **Continue**, then **Install**. Enable Stillword if prompted.
3. Open a `.md` or `.markdown` file, then select **Stillword** in the editor view switcher to start reading.

The plain repository URL installs the latest release. To start with a particular release, append its tag, for example `https://github.com/Fuzzwah/stillword#v1.0.3`. For a folder install, extract [stillword-orca.zip](https://github.com/Fuzzwah/stillword/raw/refs/heads/gh-pages/stillword-orca.zip) and select the folder containing `orca-plugin.json`.

Orca supplies the open document, including files on paired hosts. Code and Mermaid diagrams render locally. Stillword pauses when the buffer changes. Each distinct version of a document has its own bookmark, so reopening unchanged text resumes at the saved word. Identical copies share progress. Use Orca’s Quick Open to revisit a file. The desktop plug-in keeps speed and bookmarks in its own local storage.

### Update a Git install

Run this on the machine running Orca Desktop, including when you read files from a paired host:

```sh
orca plugin update fuzzwah.stillword
```

This picks up the latest release even if you originally installed with `#v1.0.3`. You can keep the existing install URL. To stay on one exact revision, use a full commit SHA as the ref. Orca carries approval forward for updates from the same repository that request the same access.

If the **Stillword** pen nib disappears, check `orca plugin list`. A status of `pending` means Orca is waiting for approval. Run `orca plugin enable fuzzwah.stillword --json`, review the access it lists, and run the approval command Orca prints if you accept. Return to the Markdown tab and select **Stillword**. A status of `idle` is normal for this editor.

### Develop the plug-in

Run `npm ci` and `npm run build:orca` with Node.js 24 and `zip` available. Load `build/stillword-orca/` as an Orca development folder. Run `orca plugin validate build/stillword-orca` and `orca plugin check build/stillword-orca` to check the package. The Pages build publishes the ZIP on each push. To release a new Git-installable version, bump `version` in `orca/orca-plugin.json`. The publishing workflow tags the packaged editor with that version.

## Development

Use Node.js 24. Run `npm ci`, then `npm start` for a local preview, or `npm run build` to produce the static site in `dist/`. Mermaid is bundled as a local asset and loaded only for diagram blocks. The Pages workflow builds and deploys pushes to main.

Third-party licences and the original jetzt notice are in `public/licenses/`.
