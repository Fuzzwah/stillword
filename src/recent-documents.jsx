import { progressPercent } from "../lib/bookmark";

export default function RecentDocuments({
  entries,
  activeId,
  index,
  ended,
  onOpen,
}) {
  return (
    <section className="recent" aria-labelledby="recent-heading">
      <h2 id="recent-heading">Recently opened</h2>
      {entries.length === 0 ? (
        <p className="minor">URLs you open will appear here.</p>
      ) : (
        <ul>
          {entries.map((entry) => {
            const current = entry.id === activeId;
            const position = current ? index : entry.index;
            const complete = current ? ended : entry.ended;
            const percent = entry.frameCount
              ? progressPercent(position, entry.frameCount, complete)
              : null;
            // Older bookmarks have a position but no title or length until reopened.
            const progress = complete
              ? "Finished"
              : percent === null
                ? "Step " + (position + 1).toLocaleString()
                : percent + "%";
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  onClick={() => onOpen(entry)}
                  title={entry.url}
                >
                  <span className="recent-title">{entry.title}</span>
                  <span className="recent-percent">{progress}</span>
                  <span className="recent-url">{entry.source}</span>
                  {entry.converted && (
                    <span className="recent-provider">via markdown.new</span>
                  )}
                  {percent !== null && (
                    <span className="recent-track" aria-hidden="true">
                      <i style={{ width: percent + "%" }} />
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
