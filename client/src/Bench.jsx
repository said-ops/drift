import { ArrowUp, ShieldCheck } from "lucide-react";
import { editorGroups } from "./editors.js";
import { toolIcons } from "./tool-icons.js";

// The cutting bench: the shell every video and audio tool shares.
// The homepage route map already calls these tools stations, so a tool
// page says which station you are standing at, and the work happens on
// one dark bench in both themes, the way a screen wants a dark room.
// Image tools have the light table (LightTable.jsx) and borrow the
// station head, the sheet of paper and the privacy line from here;
// the bench itself is scoped under .bench in editor.css.

export function station(id) {
  for (const [group, ids] of editorGroups) {
    const i = ids.indexOf(id);
    if (i >= 0) return { group, number: i + 1, of: ids.length };
  }
  return { group: "Drift", number: 1, of: 1 };
}

const pad = (n) => String(n).padStart(2, "0");

export function ToolHead({ tool }) {
  const { group, number, of } = station(tool.id);
  const Icon = toolIcons[tool.id];
  const words = tool.title.split(" "),
    last = words.pop();
  return (
    <div className="tool-head">
      <div>
        <p className="station">
          <span className="station-dot" aria-hidden="true" />
          {group} · Station {pad(number)} / {pad(of)}
        </p>
        <h1>
          {words.join(" ")} <em>{last}</em>
        </h1>
        <p className="intro">{tool.intro}</p>
      </div>
      <div className="station-mark" aria-hidden="true">
        <span className="station-number">{pad(number)}</span>
        <span className="station-orb">
          <Icon size={30} />
        </span>
      </div>
    </div>
  );
}

// The empty bench. No dashed box: a dark room, an empty strip of film
// waiting for a picture, and one clear invitation. The whole bench is
// still the button, so a drop anywhere on it works.
export function EmptyBench({ tool, drag, action, note, formats }) {
  const Icon = toolIcons[tool.id];
  const audio = tool.id === "trim";
  const line =
    tool.id === "merge"
      ? "Line up your clips."
      : audio
        ? "Put a recording on the bench."
        : "Put a video on the bench.";
  return (
    <>
      <span className="bench-invite">
        <span className="bench-kicker">
          {drag ? "Let go, it lands here" : "Nothing here yet"}
        </span>
        <span className="bench-line">{line}</span>
        <span className="bench-note">{note}</span>
        <span className="primary">
          <ArrowUp size={19} /> {action}
        </span>
        <small className="bench-formats">
          {drag ? "Drop to open" : "or drag and drop"} · {formats}
        </small>
      </span>
      <span className="film-waiting" aria-hidden="true">
        <span className="film-strip">
          {[0, 1, 2, 3, 4].map((i) => (
            <span key={i} className={i === 2 ? "film-frame lit" : "film-frame"}>
              {i === 2 && <Icon size={34} />}
            </span>
          ))}
        </span>
        <span className="film-caption">
          {audio ? "one recording, cut here" : "one file, worked on here"}
        </span>
      </span>
    </>
  );
}

// The finished file, shown the way the homepage shows the Downloads
// folder: a sheet of paper with a folded corner and its extension on
// a band, because that is what it is about to become.
export function FileSheet({ name, detail }) {
  const ext = (name.split(".").pop() || "").toUpperCase();
  return (
    <div className="file-sheet">
      <span className="sheet" aria-hidden="true">
        <i />
        <b>{ext}</b>
      </span>
      <span className="sheet-words">
        <strong>{name}</strong>
        <small>{detail}</small>
      </span>
    </div>
  );
}

export function BenchPrivacy({ children }) {
  return (
    <p className="privacy bench-privacy">
      <ShieldCheck size={16} />
      {children}
      <span aria-hidden="true">·</span>
      <span className="bench-privacy-note">no upload, no account</span>
    </p>
  );
}
