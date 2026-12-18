import { editors } from "../editors.js";

import { useEffect, useState, useRef } from "react";
import {
  ChevronDown,
  Film,
  Music2,
  Camera,
  MonitorPlay,
  Scissors,
  Minimize2,
  Scaling,
  AudioLines,
  FileMusic,
  Clapperboard,
  Download,
  Captions,
} from "lucide-react";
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
      <div
        id="tools-list"
        hidden={!visible}
        onClick={(e) => {
          if (e.target.closest("a")) set("closed");
        }}
      >
        <div>
          <strong>
            <Download size={16} />
            Download
          </strong>
          <a href="/">
            <Film />
            All platforms
          </a>
          <a href="/tiktok-downloader/">
            <Music2 />
            TikTok Downloader
          </a>
          <a href="/instagram-downloader/">
            <Camera />
            Instagram Downloader
          </a>
          <a href="/facebook-downloader/">
            <MonitorPlay />
            Facebook Downloader
          </a>
          {[
            [videoFormats, "YouTube video"],
            [audioFormats, "YouTube audio"],
          ].map(([formats, title]) => (
            <div className="tool-formats" key={title}>
              <strong>{title}</strong>
              <div>
                {formats.map((format) => (
                  <a
                    key={format}
                    href={"/youtube-to-" + format + "/"}
                    aria-label={"YouTube to " + format.toUpperCase()}
                  >
                    {format.toUpperCase()}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div>
          {[
            [
              "Edit video",
              [
                ["cut", Scissors],
                ["compress", Minimize2],
                ["resize", Scaling],
                ["gif", Clapperboard],
              ],
            ],
            [
              "Audio",
              [
                ["trim", AudioLines],
                ["extract", FileMusic],
              ],
            ],
          ].map(([title, items]) => (
            <div key={title}>
              <strong>{title}</strong>
              {items.map(([id, Icon]) => {
                const tool = editors.find((t) => t.id === id);
                return (
                  <a key={id} href={tool.path}>
                    <Icon />
                    {tool.title}
                  </a>
                );
              })}
            </div>
          ))}
          <div>
            <strong>Text</strong>
            <a href="/youtube-transcript/">
              <Captions />
              YouTube Transcript
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
