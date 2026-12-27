import { useEffect, useRef, useState } from "react";

let library;
let nextId = 0;
function loadMermaid() {
  if (!library) {
    library = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "./vendor/mermaid.min.js";
      script.onload = () => resolve(window.mermaid);
      script.onerror = () => {
        library = undefined;
        script.remove();
        reject(Error("Mermaid unavailable"));
      };
      document.head.append(script);
    });
  }
  return library;
}

export default function Diagram({ source, light }) {
  const staging = useRef(null);
  const [image, setImage] = useState("");
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    let url;
    async function draw() {
      const mermaid = await loadMermaid();
      if (!active) return;
      mermaid.initialize({
        startOnLoad: false, securityLevel: "strict", suppressErrorRendering: true,
        htmlLabels: false, flowchart: { htmlLabels: false },
        theme: light ? "default" : "dark", fontFamily: "system-ui,sans-serif",
      });
      const { svg } = await mermaid.render("stillword-" + ++nextId, source, staging.current);
      if (!active) return;
      url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
      setImage(url);
    }
    draw().catch(() => { if (active) setFailed(true); });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [source, light]);
  return <div className="diagram">
    <div ref={staging} className="diagram-staging" aria-hidden="true" inert />
    {failed ? <p role="status">Couldn’t draw this diagram. Its Mermaid source is shown below.</p>
      : image ? <img className="diagram-image" src={image} alt="Rendered Mermaid diagram" onError={() => setFailed(true)} />
      : <p role="status">Drawing diagram…</p>}
    <details key={failed ? "error" : "source"} open={failed || undefined}>
      <summary>Mermaid source</summary>
      <pre tabIndex={0}><code>{source}</code></pre>
    </details>
  </div>;
}
