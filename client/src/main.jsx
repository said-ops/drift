import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import App from "./App.jsx";

hydrateRoot(
  document.getElementById("root"),
  <StrictMode>
    <App path={location.pathname} />
  </StrictMode>,
);

// Browsers without intrinsic size transitions still get animated disclosures.
if (
  !CSS.supports("interpolate-size: allow-keywords") ||
  !CSS.supports("selector(details::details-content)")
) {
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const active = new WeakMap();
  document.addEventListener("click", (event) => {
    const summary = event.target.closest("details > summary");
    if (!summary || !motion.matches || event.defaultPrevented) return;
    event.preventDefault();
    const item = summary.parentElement;
    const previous = active.get(item);
    const opening = !(previous?.opening ?? item.open);
    const from = item.offsetHeight;
    previous?.animation.cancel();
    item.open = opening;
    const to = item.offsetHeight;
    item.open = true;
    const animation = item.animate(
      [
        { height: from + "px", overflow: "hidden" },
        { height: to + "px", overflow: "hidden" },
      ],
      { duration: 250, easing: "ease-out" },
    );
    active.set(item, { animation, opening });
    animation.onfinish = () => {
      item.open = opening;
      active.delete(item);
    };
  });
}
