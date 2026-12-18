import { editors } from "../editors.js";
import { SlidersHorizontal } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { ChevronDown, Film, Music2, Camera } from "lucide-react";
import { videoFormats, audioFormats } from "../formats.js";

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
      <div id="tools-list" hidden={!visible} onClick={() => set("closed")}>
        <div className="local-tools">
          <strong>
            <SlidersHorizontal size={16} /> Edit files
          </strong>
          {editors.map((t) => (
            <a key={t.id} href={t.path}>
              {t.title}
            </a>
          ))}
        </div>
        {[
          [videoFormats, Film, "Video"],
          [audioFormats, Music2, "Audio"],
        ].map(([formats, Icon, title]) => (
          <div key={title}>
            <strong>
              <Icon size={16} />
              {title}
            </strong>
            {formats.map((format) => (
              <a href={"/youtube-to-" + format + "/"} key={format}>
                YouTube to {format.toUpperCase()}
              </a>
            ))}
          </div>
        ))}
        <a className="social-tool" href="/tiktok-downloader/">
          <Music2 size={18} /> TikTok Downloader
        </a>
        <a className="social-tool" href="/instagram-downloader/">
          <Camera size={18} />
          Instagram Downloader
        </a>
      </div>
    </div>
  );
}
