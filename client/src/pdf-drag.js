// Float a snapshot outside scroll containers. The original stays in the
// layout so hit testing and insertion lines use stable coordinates.
export function floatPage(event, card = event.currentTarget) {
  const { clientX: x, clientY: y, pointerId } = event;
  const rect = card.getBoundingClientRect();
  const ghost = document.createElement("div");
  ghost.inert = true;
  ghost.className = "pdf-floating";
  ghost.setAttribute("aria-hidden", "true");
  const clone = card.cloneNode(true);
  const original = [card, ...card.querySelectorAll("*")];
  const copy = [clone, ...clone.querySelectorAll("*")];
  original.forEach((node, i) => {
    const style = getComputedStyle(node);
    for (const property of style)
      copy[i].style.setProperty(property, style.getPropertyValue(property));
    copy[i].style.pointerEvents = "none";
    if (node instanceof HTMLCanvasElement)
      copy[i].getContext("2d").drawImage(node, 0, 0);
  });
  Object.assign(clone.style, {
    position: "relative",
    left: "0",
    top: "0",
    margin: "0",
    transform: "none",
    backgroundColor: "var(--panel)",
  });
  ghost.attachShadow({ mode: "open" }).append(clone);
  Object.assign(ghost.style, {
    left: rect.left + "px",
    top: rect.top + "px",
    width: rect.width + "px",
    height: rect.height + "px",
  });
  function follow(e) {
    if (pointerId !== e.pointerId) return;
    const dx = e.clientX - x,
      dy = e.clientY - y;
    if (!ghost.isConnected) {
      if (Math.hypot(dx, dy) < 4) return;
      document.body.append(ghost);
      card.classList.add("pdf-origin");
    }
    ghost.style.transform =
      "translate3d(" + dx + "px," + dy + "px,0) rotate(-3deg) scale(.97)";
  }
  const listeners = new AbortController();
  function done(e) {
    if (e.pointerId !== undefined && e.pointerId !== pointerId) return;
    listeners.abort();
    ghost.remove();
    card.classList.remove("pdf-origin");
  }
  for (const name of [
    "pointerup",
    "pointercancel",
    "lostpointercapture",
    "blur",
  ])
    window.addEventListener(name, done, { signal: listeners.signal });
  window.addEventListener("pointermove", follow, { signal: listeners.signal });
}
