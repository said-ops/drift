import { ArrowUp } from "lucide-react";
import { toolIcons } from "./tool-icons.js";

// The light table: the room the eight image tools share. Video gets
// the cutting bench, dark because a screen wants a dark room. Photos
// want the opposite, so here the work sits on backlit glass: a cool
// daylight glow by day, a warm lamp in a dark studio by night, and
// every photo is a print with a white border and its name pencilled
// underneath. Station heads, mono labels and the finished file as a
// sheet of paper still come from Bench.jsx, so the two rooms are
// clearly in the same building. Styles are scoped under .light-table
// in image-editor.css.

const lines = {pdfwatermark:"Add your mark to the page.",pdforder:"Put each page in its place.",pdfsplit:"Pick the pages to keep.",pdfjpg:"Turn pages into pictures.",pdfmerge:"Bring your documents together.",
  image: "Put a photo on the light table.",
  photocompress: "Lay the batch out in the light.",
  photoconvert: "Lay the batch out in the light.",
  watermark: "Lay your photos out.",
  imagepdf: "Stack the pages on the table.",
  colorpicker: "Put an image in the light.",
  filters: "Put a photo in the light.",
  blur: "Put the photo down. Cover the rest.",
};

// The empty table, already lit. No dashed box: blank prints waiting
// for a picture, fanned for a batch, upright sheets for a PDF, a
// colour card for the picker. The whole table is still the button,
// so a drop anywhere on it works.
export function EmptyTable({ tool, drag, action, note, formats, kind = "single" }) {
  const Icon = toolIcons[tool.id];
  return (
    <>
      <span className="table-invite">
        <span className="table-kicker">
          {drag ? "Let go, it lands in the light" : "The table is lit"}
        </span>
        <span className="table-line">{lines[tool.id]}</span>
        <span className="table-note">{note}</span>
        <span className="primary">
          <ArrowUp size={19} /> {action}
        </span>
        <small className="table-formats">
          {drag ? "Drop to open" : "or drag and drop"} · {formats}
        </small>
      </span>
      <span className={"prints-waiting " + kind} aria-hidden="true">
        <span className="blank-prints">
          <span className="blank-print behind left" />
          <span className="blank-print behind right" />
          <span className="blank-print front">
            <span className="blank-picture">
              <Icon size={34} />
            </span>
            {kind === "colour" ? (
              <span className="blank-swatches">
                {["#4744ce", "#2e7d8c", "#e0a33e", "#e8480a", "#7a4a63"].map(
                  (c) => (
                    <i key={c} style={{ background: c }} />
                  ),
                )}
              </span>
            ) : (
              <span className="blank-pencil" />
            )}
          </span>
        </span>
        <span className="prints-caption">
          {kind === "batch"
            ? "the whole batch, side by side"
            : kind === "pages"
              ? "one page each, in your order"
              : kind === "colour"
                ? "every pixel has a code"
                : "one print, worked on here"}
        </span>
      </span>
    </>
  );
}

// A photo on the glass: white border, name pencilled under the
// picture the way a print is marked. The border lives on this
// wrapper, never on the canvas itself, so crop frames, blur boxes,
// the dragged watermark and picked pixels measure the picture and
// nothing else.
export function Print({ name, detail, children }) {
  return (
    <div className="print">
      {children}
      <span className="print-pencil">
        <span title={name}>{name}</span>
        {detail && <span>{detail}</span>}
      </span>
    </div>
  );
}
