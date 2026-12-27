export const limit = 2 * 1024 * 1024;
export function publicUrl(value) {
  const url = new URL(value);
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.port ||
    !host.includes(".") ||
    /^[\d.]+$/.test(host) ||
    host.includes(":") ||
    /(?:^|\.)(?:local|internal|localhost|test|invalid|onion)$/.test(host)
  ) {
    throw Error("Enter a public HTTP or HTTPS web address.");
  }
  if (
    host === "github.com" &&
    /^\/[^/]+\/[^/]+\/blob\/.+\.(?:md|markdown|txt)$/i.test(url.pathname)
  ) {
    url.hostname = "raw.githubusercontent.com";
    url.pathname = url.pathname.replace(/^(\/[^/]+\/[^/]+)\/blob\//, "$1/");
  }
  url.hash = "";
  return url;
}
export async function readBody(response, target) {
  const type = (response.headers.get("content-type") || "")
    .split(";")[0]
    .toLowerCase();
  const markdownPath = /\.(?:md|markdown|mdown|txt)$/i.test(target.pathname);
  if (
    ![
      "text/html",
      "application/xhtml+xml",
      "text/plain",
      "text/markdown",
      "text/x-markdown",
    ].includes(type) &&
    !(markdownPath && (!type || type === "application/octet-stream"))
  ) {
    await response.body?.cancel();
    throw Error("This address does not serve a web article or text document.");
  }
  const reader = response.body?.getReader();
  if (!reader) throw Error("The source is empty.");
  let bytes = 0,
    content = "";
  const decoder = new TextDecoder();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > limit) {
      await reader.cancel();
      throw Error("Choose a document smaller than 2 MiB.");
    }
    content += decoder.decode(value, { stream: true });
  }
  content += decoder.decode();
  return { content, url: target.href, html: type.includes("html") };
}
