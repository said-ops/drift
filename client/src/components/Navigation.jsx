import ToolsMenu from "./ToolsMenu";
import { useState, useRef, useEffect } from "react";
import { Moon, Sun, Menu, X } from "lucide-react";

export default function Navigation({ blog }) {
  const [open, setOpen] = useState(false);
  const button = useRef(null),
    panel = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    function outside(e) {
      if (
        !button.current.contains(e.target) &&
        !panel.current.contains(e.target)
      )
        close();
    }
    function escape(e) {
      if (e.key === "Escape" && !e.defaultPrevented) {
        close();
        button.current.focus();
      }
    }
    const wide = matchMedia("(min-width: 721px)");
    wide.addEventListener("change", close);
    document.addEventListener("keydown", escape);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      wide.removeEventListener("change", close);
      document.removeEventListener("keydown", escape);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);
  return (
    <header>
      <a href="/" className="brand">
        <img src="/drift.svg" width="48" height="40" alt="" />
        Drift
      </a>
      <button
        className="menu-toggle"
        ref={button}
        aria-label={open ? "Close menu" : "Open menu"}
        aria-expanded={open}
        aria-controls="navigation"
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav
        ref={panel}
        id="navigation"
        aria-label="Main"
        className={open ? "expanded" : ""}
        onClick={(e) => {
          if (e.target.closest("a")) setOpen(false);
        }}
      >
        <a className="mobile-home" href="/">
          Home
        </a>
        <ToolsMenu mobileOpen={open} />
        <a href="/blog/">Blog</a>
        <a href={blog ? "/#guide" : "#guide"}>How it works</a>
      </nav>
      <button
        className="theme"
        onClick={() => {
          const dark = document.documentElement.classList.toggle("dark");
          try {
            localStorage.theme = dark ? "dark" : "light";
          } catch {}
        }}
      >
        <span className="light-icon">
          <Sun />
          <span className="sr-only">Use dark mode</span>
        </span>
        <span className="dark-icon">
          <Moon />
          <span className="sr-only">Use light mode</span>
        </span>
      </button>
    </header>
  );
}
