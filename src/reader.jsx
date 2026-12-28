"use client";
import { useEffect, useRef, useState } from "react";
import {
  makeDocument,
  extract,
  sampleTitle,
  sampleBlocks,
} from "../lib/documents";

import { publicUrl, readBody } from "../lib/import-source";

import {
  bookmarkPrefix,
  openBookmark,
  progressPercent,
  recentDocuments,
} from "../lib/bookmark";
import RecentDocuments from "./recent-documents";
import Diagram from "./diagram";

const sample = makeDocument(sampleTitle, "Sample text", sampleBlocks);
const icons = {
  play: "M7 4l13 8-13 8z",
  pause: "M8 5v14m8-14v14",
  back: "M6 6v12m12-12-9 6 9 6z",
  next: "M18 6v12M6 6l9 6-9 6z",
  expand: "M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5",
  file: "M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6m-6 4h6",
  link: "M9 14l6-6m-5 8-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m0 8a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2",
  keys: "M3 6h18v12H3z M6 10h1m3 0h1m3 0h1m3 0h.1M7 14h10",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2 M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  moon: "M20 14A8 8 0 0 1 10 4a8.5 8.5 0 1 0 10 10z",
  upload: "M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5",
  text: "M4 6h16M4 10h16M4 14h13M4 18h9",
  close: "M6 6l12 12M6 18 18 6",
  rewind: "M5 10a7 7 0 1 1 0 5M5 4v6h6",
  minus: "M5 12h14",
  plus: "M5 12h14m-7-7v14",
  book: "M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14",
};
function Icon({ name, size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}
function IconButton({ name, label, ...props }) {
  return (
    <button type="button" aria-label={label} title={label} {...props}>
      <Icon name={name} />
    </button>
  );
}
const DEFAULT_WPM = 500;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi));
const shortcuts = [
  ["Space", "Play / pause"],
  ["↑  ↓", "Speed ±10 WPM"],
  ["←  →", "Previous / next sentence"],
  ["Alt + ←  →", "Previous / next paragraph"],
  ["+  −", "Text size"],
  ["0", "Light / dark theme"],
  ["F", "Focus view"],
  ["Esc", "Leave focus or pause"],
  ["?", "Keyboard shortcuts"],
];
export default function Desk({ session, DiagramView = Diagram }) {
  const [doc, setDoc] = useState(session?.doc ?? sample),
    [index, seek] = useState(session?.bookmark?.initialIndex ?? 0),
    [playing, run] = useState(false),
    [ended, finish] = useState(session?.bookmark?.initialEnded ?? false);
  const [startOnOpen, setStartOnOpen] = useState(!session?.updated);
  const [preferredWpm, setPreferredWpm] = useState(null),
    [scale, setScale] = useState(1),
    [light, setLight] = useState(false),
    [ready, setReady] = useState(false);
  const [focus, setFocus] = useState(false),
    [tab, setTab] = useState("File"),
    [url, setUrl] = useState(""),
    [paste, setPaste] = useState("");
  const [error, fail] = useState(""),
    [busy, setBusy] = useState(false),
    [drag, setDrag] = useState(false);
  const [recent, setRecent] = useState(() => session ? [] : recentDocuments());
  const [help, setHelp] = useState(false);
  const [pauseOnCode, setPauseOnCode] = useState(true);
  const playback = useRef(null),
    file = useRef(null),
    dialog = useRef(null),
    request = useRef(0),
    bookmark = useRef(session?.bookmark ?? null),
    focusButton = useRef(null);
  const speed = preferredWpm ?? DEFAULT_WPM;
  const frame = doc.frames[index],
    total = doc.frames.length,
    pct = progressPercent(index, total, ended);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const linkedUrl = session ? null : params.get("url");
    const sampleType = session ? null : params.get("sample");
    if (linkedUrl !== null) {
      setTab("URL");
      setUrl(linkedUrl);
      openUrl(linkedUrl);
    } else if (sampleType === "diagram") {
      const demo = extract(
        "# Reading a lap split\n\n~~~mermaid\nflowchart TD\n  A[Recorded lap] --> B{Valid time?}\n  B -->|Yes| C[Compare with best lap]\n  B -->|No| D[Skip lap]\n~~~\n\nOnly valid laps enter the comparison. The fastest of those becomes the benchmark for the next lap.",
        { name: "Reading a lap split", source: "Markdown sample" },
      );
      setDoc(demo);
      seek(demo.frames.findIndex((frame) => frame.isCode));
    } else if (sampleType === "code") {
      const demo = extract(
        "# Reading a lap split\n\n```python\ndef fastest_lap(laps):\n    valid = [lap for lap in laps if lap > 0]\n    return min(valid, default=None)\n```\n\nOnly positive lap times count. If the session has no valid laps, the function returns None.",
        { name: "Reading a lap split", source: "Markdown sample" },
      );
      setDoc(demo);
      seek(demo.frames.findIndex((f) => f.isCode));
    }
    try {
      const v = JSON.parse(localStorage.getItem("jetzt-desk") || "{}");
      // The old format always wrote 700, even when the reader never changed it.
      const savedWpm =
        "preferredWpm" in v ? v.preferredWpm : v.speed === 700 ? null : v.speed;
      if (Number.isFinite(savedWpm))
        setPreferredWpm(clamp(savedWpm, 100, 1500));
      if (Number.isFinite(v.scale)) setScale(clamp(v.scale, 0.6, 1.4));
      setLight(v.light === true);
      setPauseOnCode(v.pauseOnCode !== false);
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(
          "jetzt-desk",
          JSON.stringify({ preferredWpm, scale, light, pauseOnCode }),
        );
      } catch {}
  }, [ready, preferredWpm, scale, light, pauseOnCode]);
  useEffect(() => {
    if (!ready || !startOnOpen) return;
    function startWhenVisible() {
      if (document.hidden) return;
      setStartOnOpen(false);
      run(!help && !ended && !(pauseOnCode && frame.isCode));
    }
    startWhenVisible();
    document.addEventListener("visibilitychange", startWhenVisible);
    return () => document.removeEventListener("visibilitychange", startWhenVisible);
  }, [ready, startOnOpen, help, ended, pauseOnCode, frame]);
  useEffect(() => {
    if (!playing) {
      bookmark.current?.flush();
      return;
    }
    const timer = setTimeout(
      () => {
        if (index + 1 === total) {
          run(false);
          setPosition(index, true);
        } else {
          setPosition(index + 1, false, false);
          if (pauseOnCode && doc.frames[index + 1].isCode) run(false);
        }
      },
      (60000 / speed) * frame.weight,
    );
    return () => clearTimeout(timer);
  }, [playing, index, speed, total, frame, doc, pauseOnCode]);
  useEffect(() => {
    function savePosition() {
      bookmark.current?.flush();
    }
    function away() {
      if (document.hidden) {
        savePosition();
        run(false);
      }
    }
    document.addEventListener("visibilitychange", away);
    window.addEventListener("pagehide", savePosition);
    return () => {
      savePosition();
      document.removeEventListener("visibilitychange", away);
      window.removeEventListener("pagehide", savePosition);
    };
  }, []);
  useEffect(() => {
    if (session) return;
    function refreshRecent(event) {
      if (event.key === null || event.key.startsWith(bookmarkPrefix))
        setRecent(recentDocuments());
    }
    window.addEventListener("storage", refreshRecent);
    return () => window.removeEventListener("storage", refreshRecent);
  }, []);
  useEffect(() => {
    if (help && !dialog.current.open) dialog.current.showModal();
    if (!help && dialog.current.open) dialog.current.close();
  }, [help]);
  function setPosition(nextIndex, completed = false, immediate = true) {
    seek(nextIndex);
    finish(completed);
    bookmark.current?.update(nextIndex, completed, immediate);
  }
  function move(i) {
    const target = clamp(i, 0, total - 1);
    setPosition(target);
    if (pauseOnCode && doc.frames[target].isCode) run(false);
  }
  function jump(dir, paragraph = false) {
    const stops = paragraph ? doc.paragraphs : doc.sentences;
    move(
      dir > 0
        ? (stops.find((v) => v > index) ?? total - 1)
        : (stops.findLast((v) => v < index) ?? 0),
    );
  }
  function toggle() {
    if (ended) {
      move(0);
      run(!(pauseOnCode && doc.frames[0].isCode));
      return;
    }
    if (frame.isCode && !playing) {
      if (index + 1 === total) {
        setPosition(index, true);
        return;
      }
      move(index + 1);
      run(!(pauseOnCode && doc.frames[index + 1].isCode));
      return;
    }
    run(!playing);
  }
  function changeSpeed(d) {
    setPreferredWpm((v) => clamp((v ?? DEFAULT_WPM) + d, 100, 1500));
  }
  function toggleFocus() {
    setFocus((value) => !value);
    requestAnimationFrame(() => playback.current?.focus({ preventScroll: true }));
  }
  function showHelp() {
    run(false);
    setHelp(true);
  }
  useEffect(() => {
    function key(e) {
      if (help || e.ctrlKey || e.metaKey || e.isComposing) return;
      if (e.key === "Escape") {
        run(false);
        setFocus(false);
        e.target.blur?.();
        return;
      }
      if (e.target.matches?.("input,textarea,select,[contenteditable=true]"))
        return;
      if (
        e.key === " " &&
        e.target.closest?.("button") &&
        !e.target.closest("[data-play]")
      )
        return;
      const actions = {
        " ": toggle,
        ArrowUp: () => changeSpeed(10),
        ArrowDown: () => changeSpeed(-10),
        ArrowLeft: () => jump(-1, e.altKey),
        ArrowRight: () => jump(1, e.altKey),
        "+": () => setScale((v) => clamp(v + 0.1, 0.6, 1.4)),
        "=": () => setScale((v) => clamp(v + 0.1, 0.6, 1.4)),
        "-": () => setScale((v) => clamp(v - 0.1, 0.6, 1.4)),
        0: () => setLight(!light),
        f: toggleFocus,
        F: toggleFocus,
        "?": showHelp,
        "/": showHelp,
      };
      if (actions[e.key]) {
        e.preventDefault();
        if (
          !e.repeat ||
          ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
        )
          actions[e.key]();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  async function open(load, documentUrl = null, converted = false) {
    const generation = ++request.current;
    run(false);
    setStartOnOpen(false);
    setBusy(true);
    fail("");
    try {
      const result = await load();
      if (generation === request.current) {
        const readerUrl = new URL(window.location.href);
        readerUrl.searchParams.delete("sample");
        if (documentUrl === null) readerUrl.searchParams.delete("url");
        else readerUrl.searchParams.set("url", documentUrl);
        if (readerUrl.href !== window.location.href)
          window.history.replaceState(window.history.state, "", readerUrl);
        bookmark.current?.flush();
        bookmark.current = documentUrl
          ? openBookmark(
              documentUrl,
              result.frames.length,
              result.title,
              converted,
            )
          : null;
        setRecent(recentDocuments());
        setDoc(result);
        seek(bookmark.current?.initialIndex ?? 0);
        finish(bookmark.current?.initialEnded ?? false);
        setStartOnOpen(true);
        requestAnimationFrame(() => playback.current?.focus());
      }
    } catch (e) {
      if (generation === request.current)
        fail(e.message || "Unable to read this source.");
    } finally {
      if (generation === request.current) setBusy(false);
    }
  }
  function selectTab(t) {
    request.current++;
    setBusy(false);
    fail("");
    setTab(t);
  }
  function openFile(f) {
    if (!f) return;
    open(async () => {
      if (!/\.(md|markdown|mdown|txt)$/i.test(f.name))
        throw Error("Choose a Markdown or plain text file.");
      if (f.size > 2097152) throw Error("Choose a file smaller than 2 MiB.");
      return extract(await f.text(), {
        name: f.name.replace(/\.[^.]+$/, ""),
        source: f.name,
      });
    });
  }
  function openUrl(value, convert = false) {
    const documentUrl = value.trim();
    open(
      async () => {
        let address;
        try {
          address = new URL(documentUrl);
        } catch {
          throw Error("Enter a full URL, including https://.");
        }
        const raw = publicUrl(address.href);
        const target = convert ? "https://markdown.new/" + raw.href : raw.href;
        let response;
        try {
          response = await fetch(target, {
            credentials: "omit",
            referrerPolicy: "no-referrer",
            signal: AbortSignal.timeout(20000),
            headers: { Accept: "text/markdown, text/html, text/plain" },
          });
        } catch {
          throw Error(
            convert
              ? "The converter could not open this URL. Paste the article text instead."
              : "This site could not be read directly. Try importing the public URL via markdown.new, or paste the article text.",
          );
        }
        if (!response.ok)
          throw Error(
            "The source returned HTTP " +
              response.status +
              ". Try another source or paste its text.",
          );
        const source = await readBody(response, raw);
        return extract(source.content, {
          name:
            new URL(source.url).pathname.split("/").pop() || address.hostname,
          source: address.hostname,
          html: source.html,
        });
      },
      documentUrl,
      convert,
    );
  }
  const shownCode = doc.blocks[frame.codeIndex];
  const isDiagram = shownCode?.language?.toLowerCase() === "mermaid";
  const word = Array.from(frame.token),
    length = Array.from(frame.token.replace(/[?.,!:;*-]+$/, "")).length,
    pivot =
      length < 2 ? 0 : length < 6 ? 1 : length < 10 ? 2 : length < 14 ? 3 : 4;
  return (
    <div
      className={"app" + (session ? " embedded" : "") + (light ? " light" : "") + (focus ? " focused" : "")}
    >
      <header className="mast">
        <div className="mastinner">
          <div className="identity">
            <img src="./favicon.svg" width="32" height="32" alt="" />
            <strong>Stillword</strong>
            <span className="mastline" />
            <span className="desklabel">Reading desk</span>
          </div>
          <div className="headtools">
            <button onClick={showHelp} aria-label="Keyboard shortcuts">
              <Icon name="keys" />
              <span>Shortcuts</span>
            </button>
            <IconButton
              name={light ? "moon" : "sun"}
              label={light ? "Use dark theme" : "Use light theme"}
              onClick={() => setLight(!light)}
            />
          </div>
        </div>
      </header>
      <main>
        <div className="titlebar">
          <div>
            <div className="eyebrow">
              <span className="rule" />
              READING SESSION
            </div>
            <h1>{doc.title}</h1>
            <div className="meta">
              <Icon name="file" size={15} />
              {doc.source}
              <i /> {doc.count.toLocaleString()} words
            </div>
          </div>
        </div>
        {session?.updated && <p role="status">Document updated.</p>}
        <div className="layout">
          <section className="reader" aria-label="Word reader">
            <div className="readerhead">
              <span className="panelname">
                <span className="wave" aria-hidden="true">
                  ▏▎▊▍▏
                </span>{" "}
                Word stream
              </span>
              <div className="controls">
                <div className="playback">
                  <IconButton
                    className="square"
                    label="Previous sentence"
                    name="back"
                    onClick={() => jump(-1)}
                  />
                  <button
                    ref={playback}
                    className="play"
                    data-play=""
                    onClick={toggle}
                  >
                    <Icon
                      name={ended ? "rewind" : playing ? "pause" : "play"}
                      size={16}
                    />
                    {ended
                      ? "Replay"
                      : playing
                        ? "Pause"
                        : frame.isCode
                          ? index + 1 === total
                            ? "Finish"
                            : "Continue"
                          : "Play"}
                  </button>
                  <IconButton
                    className="square"
                    label="Next sentence"
                    name="next"
                    onClick={() => jump(1)}
                  />
                </div>
                <div className="speed">
                  <IconButton
                    label="Decrease speed"
                    name="minus"
                    onClick={() => changeSpeed(-10)}
                    disabled={speed <= 100}
                  />
                  <span>
                    {speed} <small>WPM</small>
                  </span>
                  <IconButton
                    label="Increase speed"
                    name="plus"
                    onClick={() => changeSpeed(10)}
                    disabled={speed >= 1500}
                  />
                </div>
              </div>
              <button
                className="focusbtn"
                ref={focusButton}
                aria-pressed={focus}
                onClick={toggleFocus}
              >
                <Icon name={focus ? "close" : "expand"} size={15} />
                Focus view
              </button>
              <div className="transport">
                <label htmlFor="reading-position">Reading progress</label>
                <input
                  type="range"
                  id="reading-position"
                  className="track"
                  aria-label="Reading position"
                  min="0"
                  max={Math.max(1, total - 1)}
                  value={index}
                  style={{ "--progress": pct + "%" }}
                  onChange={(e) => move(+e.target.value)}
                />
                <strong>{pct}%</strong>
                {doc.codeCount > 0 && (
                  <label className="codeoption">
                    <input
                      type="checkbox"
                      checked={pauseOnCode}
                      onChange={(e) => setPauseOnCode(e.target.checked)}
                    />
                    Pause at code blocks
                  </label>
                )}
              </div>
            </div>
            <div className="stage">
              <div className="scalehint" aria-hidden="true" />
              <div className="screen">
                <div className="wrap">{frame.leftWrap}</div>
                <div className="wordbox" style={{ "--size": scale }}>
                  {frame.isCode ? (
                    <span
                      className="codecue"
                      aria-label={
                        isDiagram ? "Diagram below" : "Code block below"
                      }
                    >
                      {isDiagram ? "◇" : "</>"}
                    </span>
                  ) : (
                    <span className="guide" />
                  )}
                  <span
                    className="word"
                    style={{
                      fontSize:
                        "min(calc(10.6cqw * var(--size)), " +
                        Math.min(
                          45 / (pivot + 0.5),
                          114 /
                            Math.max(
                              1,
                              word.length +
                                frame.decorator.length -
                                pivot -
                                0.5,
                            ),
                        ) +
                        "cqw)",
                      transform:
                        "translate(calc(-" + (pivot + 0.5) + "ch), -50%)",
                    }}
                  >
                    {word.slice(0, pivot).join("")}
                    <b>{word[pivot]}</b>
                    {word.slice(pivot + 1).join("")}
                    {frame.decorator}
                  </span>
                </div>
                <div className="wrap">{frame.rightWrap}</div>
              </div>
              <div className="stagestate">
                <i className={playing ? "running" : ""} />
                {ended
                  ? "Finished"
                  : frame.isCode && !playing
                    ? isDiagram
                      ? "Paused at diagram"
                      : "Paused at code block"
                    : playing
                      ? "Reading"
                      : index
                        ? "Paused"
                        : "Ready to read"}
              </div>
            </div>
            {shownCode && (
              <section
                className="codepanel"
                aria-label={isDiagram ? "Diagram panel" : "Code block"}
              >
                <div className="codetop">
                  <h2>
                    {isDiagram ? "Diagram" : "Code block"}{" "}
                    <small>
                      {frame.codeNumber} of {doc.codeCount}
                    </small>
                  </h2>
                  {shownCode.language && <span>{shownCode.language}</span>}
                </div>
                {isDiagram ? (
                  <DiagramView
                    key={JSON.stringify([
                      frame.codeIndex,
                      shownCode.code,
                      light,
                    ])}
                    source={shownCode.code}
                    light={light}
                  />
                ) : (
                  <pre
                    key={frame.codeIndex}
                    tabIndex={0}
                    aria-label="Code contents"
                  >
                    <code>{shownCode.code}</code>
                  </pre>
                )}
              </section>
            )}
          </section>
          {!session && <aside>
            <div className="sidetitle">
              <Icon name="book" size={21} />
              <h2>Open a source</h2>
            </div>
            <div className="tabs" role="group" aria-label="Source type">
              {["File", "URL", "Paste"].map((t, i) => (
                <button
                  key={t}
                  aria-pressed={tab === t}
                  onClick={() => selectTab(t)}
                >
                  <Icon name={["file", "link", "text"][i]} size={15} />
                  {t}
                </button>
              ))}
            </div>
            {tab === "File" ? (
              <>
                <input
                  hidden
                  type="file"
                  accept=".md,.markdown,.mdown,.txt"
                  ref={file}
                  onChange={(e) => {
                    openFile(e.target.files[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  className={"drop" + (drag ? " drag" : "")}
                  onClick={() => file.current.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDrag(true);
                  }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDrag(false);
                    openFile(e.dataTransfer.files[0]);
                  }}
                >
                  <span className="uploadicon">
                    <Icon name="upload" size={24} />
                  </span>
                  <strong>Drop a Markdown file</strong>
                  <span>
                    or <u>browse files</u>
                  </span>
                </button>
                <p className="minor">Markdown or plain text · Up to 2 MiB</p>
              </>
            ) : tab === "URL" ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  openUrl(url);
                }}
              >
                <label htmlFor="url">Article or Markdown URL</label>
                <input
                  id="url"
                  autoFocus
                  type="url"
                  required
                  placeholder="https://example.com/article"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                />
                <button className="submit" disabled={busy}>
                  Open URL
                </button>
                {error && (
                  <button
                    type="button"
                    className="relay"
                    disabled={busy}
                    onClick={() => openUrl(url, true)}
                  >
                    Import public URL via markdown.new
                  </button>
                )}
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  open(async () => {
                    if (new Blob([paste]).size > 2097152)
                      throw Error("Paste less than 2 MiB of text.");
                    return extract(paste, {
                      name: "Pasted text",
                      source: "Pasted text",
                    });
                  });
                }}
              >
                <label htmlFor="paste">Markdown or plain text</label>
                <textarea
                  id="paste"
                  autoFocus
                  rows="4"
                  required
                  placeholder="Paste your text here…"
                  value={paste}
                  onChange={(e) => setPaste(e.target.value)}
                />
                <button className="submit">Open text</button>
              </form>
            )}
            <div role="status" className={error ? "error" : "minor"}>
              {error || (busy ? "Opening source…" : "")}
            </div>
            <RecentDocuments
              entries={recent}
              activeId={bookmark.current?.id}
              index={index}
              ended={ended}
              onOpen={(entry) => {
                setTab("URL");
                setUrl(entry.url);
                openUrl(entry.url, entry.converted);
              }}
            />
          </aside>}
        </div>
        {!frame.isCode && (
          <section className="context">
            <div className="contexttop">
              <h2>
                <Icon name="text" />
                Passage
              </h2>
              <span>
                Paragraph {frame.p + 1} of {doc.blocks.length}
              </span>
            </div>
            <p key={frame.p}>{doc.blocks[frame.p]}</p>
            <div className="contextfoot">
              <button onClick={() => jump(-1, true)} disabled={index === 0}>
                Previous paragraph
              </button>
              <button
                onClick={() => jump(1, true)}
                disabled={frame.p === doc.blocks.length - 1}
              >
                Next paragraph
              </button>
            </div>
          </section>
        )}
      </main>
      <dialog
        ref={dialog}
        onClose={() => setHelp(false)}
        onClick={(e) => {
          if (e.target === dialog.current) setHelp(false);
        }}
      >
        <div className="dhead">
          <h2>Keyboard shortcuts</h2>
          <IconButton
            label="Close shortcuts"
            name="close"
            onClick={() => setHelp(false)}
          />
        </div>
        {shortcuts.map(([k, v]) => (
          <div className="keyrow" key={k}>
            <span>{v}</span>
            <kbd>{k}</kbd>
          </div>
        ))}
      </dialog>
    </div>
  );
}
