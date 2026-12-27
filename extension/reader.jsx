import { createRoot } from "react-dom/client";
import Desk from "../src/reader";
import Diagram from "../orca/diagram";
import { extract, makeDocument } from "../lib/documents";
import "../src/globals.css";
import "../orca/editor.css";

const root = createRoot(document.getElementById("root"));
async function open() {
  const tab = await browser.tabs.getCurrent();
  const key = "reading-" + tab.id;
  const reading = (await browser.storage.session.get(key))[key];
  if (!reading) throw Error("Open the source page and click Stillword again to start a new reading.");
  if (reading.error) throw Error(reading.error);
  const doc = reading.markdown !== undefined
    ? extract(reading.markdown, { name: reading.title, source: reading.source })
    : makeDocument(reading.title, reading.source, reading.blocks);
  document.title = doc.title + " — Stillword";
  root.render(<Desk session={{ doc }} DiagramView={Diagram} />);
}
open().catch(error => root.render(<main className="editor-message" role="status">{error.message}</main>));
