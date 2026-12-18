import { editors, editorGroups } from "../editors.js";
import { toolIcons } from "../tool-icons.js";

import { useEffect, useState, useRef } from "react";
import { ChevronDown, Captions } from "lucide-react";

export default function ToolsMenu({ mobileOpen }) {
  const [state, set] = useState("closed");
  const trigger = useRef(null),
    box = useRef(null);
  const visible = state !== "closed";
  useEffect(() => {
    set("closed");
  }, [mobileOpen]);
  useEffect(() => {
    if (!visible) return;
    function outside(e) {
      if (!box.current.contains(e.target)) set("closed");
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [visible]);
  return (
    <div
      className="tool-menu"
      ref={box}
      onPointerEnter={(e) => {
        if (
          e.pointerType === "mouse" &&
          matchMedia("(min-width:721px)").matches &&
          !visible
        )
          set("hover");
      }}
      onPointerLeave={() => {
        if (state === "hover" && !box.current.contains(document.activeElement))
          set("closed");
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set("closed");
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && visible) {
          e.preventDefault();
          set("closed");
          trigger.current.focus();
        }
        if (e.key === "ArrowDown" && e.target === trigger.current) {
          e.preventDefault();
          set("open");
          requestAnimationFrame(() => box.current?.querySelector("a")?.focus());
        }
      }}
    >
      <button
        ref={trigger}
        aria-expanded={visible}
        aria-controls="tools-list"
        onClick={() => set(state === "open" ? "closed" : "open")}
      >
        Our Tools <ChevronDown size={16} />
      </button>
      <div
        id="tools-list"
        hidden={!visible}
        onClick={(e) => {
          if (e.target.closest("a")) set("closed");
        }}
      >
        {editorGroups.map(([title, ids]) => (
          <div key={title}>
            <strong>{title}</strong>
            {ids.map((id) => {
              const tool = editors.find((t) => t.id === id);
              const Icon = toolIcons[id];
              return (
                <a key={id} href={tool.path}>
                  <Icon />
                  {tool.title}
                </a>
              );
            })}
            {title === "Audio" && (
              <>
                <strong>Text</strong>
                <a href="/youtube-transcript/">
                  <Captions />
                  YouTube Transcript
                </a>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
