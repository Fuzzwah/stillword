import { createRoot } from "react-dom/client";
import Desk from "../src/reader";
import { extract } from "../lib/documents";
import { openPosition } from "./position";
import Diagram from "./diagram";
import "../src/globals.css";
import "./editor.css";

const root = createRoot(document.getElementById("root"));
const editor = window.orca?.document;
let revision = 0;
let previousText;

function message(text) {
  root.render(<main className="editor-message" role="status">{text}</main>);
}

async function receive({ content }) {
  if (content.kind !== "text") {
    revision++;
    previousText = undefined;
    message("Open a Markdown document to read it in Stillword.");
    return;
  }
  if (content.text === previousText) return;
  const updated = previousText !== undefined;
  previousText = content.text;
  const generation = ++revision;
  message("Opening Markdown…");
  try {
    const bytes = new TextEncoder().encode(content.text);
    if (bytes.length > 2 * 1024 * 1024) throw Error("Choose a document up to 2 MiB.");
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    if (generation !== revision) return;
    const id = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
    const doc = extract(content.text, { name: "Markdown document", source: "Orca workspace" });
    const bookmark = openPosition(editor, id, doc.frames.length);
    root.render(<Desk key={generation} session={{ doc, bookmark, updated }} DiagramView={Diagram} />);
  } catch (error) {
    if (generation === revision) message(error.message || "Unable to open this document.");
  }
}

if (editor) {
  message("Opening Markdown…");
  editor.onDidChange(receive);
} else {
  message("Open this reader from a Markdown tab in Orca Desktop.");
}
