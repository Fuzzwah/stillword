"use client";
import { useEffect, useRef, useState } from "react";

let assetPromise;
function loadRenderer() {
  if (!assetPromise) {
    assetPromise = Promise.all(
      ["vendor/mermaid-11.17.2.min.js", "diagram-render.js"].map(
        async (path) => {
          const result = await fetch(new URL(path, document.baseURI));
          if (!result.ok) throw Error("Renderer unavailable");
          return (await result.text()).replace(/<\/script/gi, "<\\/script");
        },
      ),
    ).catch((error) => {
      assetPromise = null;
      throw error;
    });
  }
  return assetPromise;
}

export default function Diagram({ source, light }) {
  const frame = useRef(null);
  const [page, setPage] = useState("");
  const [status, setStatus] = useState("loading");
  const [height, setHeight] = useState(170);
  useEffect(() => {
    let active = true;
    const timeout = setTimeout(() => setStatus("error"), 25000);
    function receive(event) {
      if (
        event.source !== frame.current?.contentWindow ||
        event.origin !== "null" ||
        event.data?.type !== "stillword-diagram"
      )
        return;
      clearTimeout(timeout);
      if (event.data.error) setStatus("error");
      else if (Number.isFinite(event.data.height)) {
        setHeight(Math.max(80, Math.ceil(event.data.height)));
        setStatus("ready");
      }
    }
    window.addEventListener("message", receive);
    loadRenderer()
      .then(([library, renderer]) => {
        if (!active) return;
        // The Pages custom domain also serves HTTP, where randomUUID is unavailable.
        const bytes = crypto.getRandomValues(new Uint8Array(16));
        const nonce = btoa(String.fromCharCode(...bytes));
        const payload = JSON.stringify({ source, light }).replaceAll(
          "<",
          "\\u003c",
        );
        setPage(`<!doctype html><html lang="en"><head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>Mermaid diagram</title><style>*{box-sizing:border-box}body{margin:0;font:16px system-ui,sans-serif}main{width:max-content;min-width:100%;padding:12px}main svg{display:block;margin:auto;max-width:none!important}a{pointer-events:none}</style>
</head><body><main></main><script nonce="${nonce}" type="application/json" id="input">${payload}</script><script nonce="${nonce}">${library}</script><script nonce="${nonce}">${renderer}</script></body></html>`);
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
      clearTimeout(timeout);
      window.removeEventListener("message", receive);
    };
  }, [source, light]);
  return (
    <div className="diagram">
      {status === "loading" && <p role="status">Drawing diagram…</p>}
      {status === "error" && (
        <p role="status">
          Couldn’t draw this diagram. Its Mermaid source is shown below.
        </p>
      )}
      {page && status !== "error" && (
        <iframe
          ref={frame}
          title="Mermaid diagram"
          sandbox="allow-scripts"
          srcDoc={page}
          style={{ height }}
        />
      )}
      <details
        key={status === "error" ? "error" : "source"}
        open={status === "error" || undefined}
      >
        <summary>Mermaid source</summary>
        <pre tabIndex={0}>
          <code>{source}</code>
        </pre>
      </details>
    </div>
  );
}
