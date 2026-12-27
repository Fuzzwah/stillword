(async function drawDiagram() {
  const output = document.querySelector("main");
  function report(value) {
    parent.postMessage({ type: "stillword-diagram", ...value }, "*");
  }
  try {
    const { source, light } = JSON.parse(
      document.querySelector("#input").textContent,
    );
    document.body.style.color = light ? "#17222b" : "#eff1f1";
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: "strict",
      suppressErrorRendering: true,
      theme: light ? "default" : "dark",
      htmlLabels: false,
      fontFamily: "system-ui,sans-serif",
      flowchart: { htmlLabels: false },
    });
    document.documentElement.style.backgroundColor=light?"#f6f7f8":"#101316";
    const { svg } = await mermaid.render("stillword-figure", source, output);
    output.innerHTML = svg;
    const drawing = output.querySelector("svg");
    drawing.style.width =
      Math.ceil(drawing.viewBox.baseVal.width || 640) + "px";
    drawing.style.height = "auto";
    drawing.setAttribute("role", "img");
    if (!drawing.hasAttribute("aria-labelledby"))
      drawing.setAttribute("aria-label", "Rendered Mermaid diagram");
    report({ height: output.getBoundingClientRect().height });
  } catch {
    output.replaceChildren();
    report({ error: true });
  }
})();
