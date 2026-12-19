import { Children, useState, useEffect, useRef } from "react";
import "./tray.css";

// Keep controls mounted across section changes so focused inputs and file
// pickers can retain their state. Each child is one group of settings.
export default function Tray({ labels, children, ready = true, onSelect }) {
  const [active, select] = useState(0),
    ref = useRef();
  useEffect(() => {
    if (!ready || !matchMedia("(max-width:760px)").matches) return;
    const id = requestAnimationFrame(() =>
      ref.current?.closest(".desk")?.scrollIntoView({ block: "start" }),
    );
    return () => cancelAnimationFrame(id);
  }, [ready]);
  return (
    <div className="settings-tray" ref={ref}>
      <div className="tray-tabs" role="group" aria-label="Editing controls">
        {labels.map((label, i) => (
          <button
            type="button"
            key={label}
            aria-pressed={active === i}
            onClick={() => {
              select(i);
              onSelect?.(i);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {Children.toArray(children).map((group, i) => (
        <div className="tray-page" key={i} hidden={i !== active}>
          {group}
        </div>
      ))}
    </div>
  );
}
