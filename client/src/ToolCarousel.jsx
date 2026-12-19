import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { editors, editorGroups } from "./editors.js";
import { toolIcons } from "./tool-icons.js";
import {
  cardOffset,
  cardPose,
  centreOn,
  rubberBand,
  showsWholeGroup,
  snapTarget,
  wraps,
} from "./carousel.js";

const groups = editorGroups.map(([name, ids]) => [
  name,
  ids.map((id) => editors.find((t) => t.id === id)),
]);

function CardFace({ tool }) {
  const Icon = toolIcons[tool.id];
  return (
    <>
      <span className="arc-orb">
        <Icon aria-hidden="true" />
      </span>
      <h3>{tool.title}</h3>
      <p className="arc-intro">{tool.intro}</p>
      <p className="arc-detail">{tool.detail}</p>
      <strong>Open {tool.title} →</strong>
    </>
  );
}

// Two tools need no machinery. Audio stands as a pair on the same curve,
// each card turned a little toward the other and both fully readable, so
// a click opens the tool instead of first bringing it to the centre. No
// arrows, no dots, no drag: there is nothing hidden to go and find.
function Pair({ name, tools, hidden }) {
  return (
    <div className="arc" hidden={hidden} role="group" aria-label={`${name} tools`}>
      <div className="arc-stage pair-stage">
        {tools.map((tool, i) => (
          <a
            key={tool.id}
            className="arc-card"
            data-centre
            href={tool.path}
            aria-label={`${tool.title}, ${i + 1} of ${tools.length}`}
          >
            <CardFace tool={tool} />
          </a>
        ))}
      </div>
      <p className="arc-pair-note">Both in view · nothing to spin</p>
    </div>
  );
}

function Arc({ name, tools, hidden }) {
  const count = tools.length;
  // Short groups start in the middle so the arc has two sides.
  const [position, setPosition] = useState(wraps(count) ? 0 : 1);
  const [dragging, setDragging] = useState(false);
  const drag = useRef(null);
  const moved = useRef(false);
  const stage = useRef(null);
  const centre = snapTarget(position, 0, count);

  function move(by) {
    setPosition((p) => snapTarget(snapTarget(p, 0, count) + by, 0, count));
  }

  function onPointerDown(e) {
    if (e.button > 0) return;
    const card = stage.current.querySelector(".arc-card");
    drag.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from: position,
      // The stylesheet sets the step as a share of a card, tighter
      // on a phone so neighbours peek in. Read it, never guess it.
      step:
        (card?.offsetWidth || 300) *
        (parseFloat(getComputedStyle(stage.current).getPropertyValue("--arc-ratio")) || 1),
      trail: [{ x: e.clientX, at: e.timeStamp }],
      held: false,
    };
    moved.current = false;
  }

  function onPointerMove(e) {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x;
    // A mostly vertical touch is the page scrolling, not a swipe.
    if (!d.held) {
      if (Math.abs(dx) < 7) return;
      if (Math.abs(e.clientY - d.y) > Math.abs(dx)) {
        drag.current = null;
        return;
      }
      d.held = true;
      moved.current = true;
      setDragging(true);
      stage.current.setPointerCapture(e.pointerId);
    }
    d.trail.push({ x: e.clientX, at: e.timeStamp });
    d.trail = d.trail.filter((t) => e.timeStamp - t.at < 120);
    setPosition(rubberBand(d.from - dx / d.step, count));
  }

  function onPointerUp(e) {
    const d = drag.current;
    drag.current = null;
    if (!d?.held) return;
    setDragging(false);
    const first = d.trail[0];
    const seconds = Math.max((e.timeStamp - first.at) / 1000, 0.016);
    const velocity = -(e.clientX - first.x) / d.step / seconds;
    setPosition((p) => snapTarget(p, velocity, count));
  }

  return (
    <div
      className="arc"
      hidden={hidden}
      role="group"
      aria-roledescription="carousel"
      aria-label={`${name} tools`}
    >
      <div
        className={"arc-stage" + (dragging ? " dragging" : "")}
        ref={stage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDragStart={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          const next = snapTarget(centre + (e.key === "ArrowRight" ? 1 : -1), 0, count);
          setPosition(next);
          stage.current
            .querySelectorAll(".arc-card")
            [next]?.focus({ preventScroll: true });
        }}
      >
        {tools.map((tool, i) => {
          const offset = cardOffset(i, position, count);
          const pose = cardPose(offset);
          const isCentre = i === centre && !dragging;
          return (
            <a
              key={tool.id}
              className="arc-card"
              data-centre={isCentre || undefined}
              href={tool.path}
              draggable={false}
              aria-label={`${tool.title}, ${i + 1} of ${count}`}
              style={{
                transform: `translate(-50%, 0) translateX(calc(var(--arc-step) * ${pose.x})) translateY(${pose.y}px) translateZ(${pose.z}px) rotateY(${pose.rotate}deg) scale(${pose.scale})`,
                opacity: pose.opacity,
                zIndex: pose.layer,
                pointerEvents: pose.opacity < 0.08 ? "none" : undefined,
              }}
              onClick={(e) => {
                // A drag is not a click, and a side card comes to the
                // centre first so it can be read before it is opened.
                if (moved.current || i !== centre) {
                  e.preventDefault();
                  if (!moved.current) setPosition(centreOn(i, position, count));
                }
                moved.current = false;
              }}
              onFocus={(e) => {
                // Tabbing to a card brings it round. A mouse press also
                // focuses, and that must not centre the card a moment
                // before the click decides what it meant.
                if (e.currentTarget.matches(":focus-visible"))
                  setPosition(centreOn(i, position, count));
              }}
            >
              <CardFace tool={tool} />
            </a>
          );
        })}
      </div>
      <div className="arc-controls">
        <button
          type="button"
          aria-label={`Previous ${name} tool`}
          disabled={!wraps(count) && centre === 0}
          onClick={() => move(-1)}
        >
          <ChevronLeft size={19} />
        </button>
        <div className="arc-dots">
          {tools.map((tool, i) => (
            <button
              key={tool.id}
              type="button"
              aria-label={tool.title}
              aria-current={i === centre || undefined}
              onClick={() => setPosition(centreOn(i, position, count))}
            />
          ))}
        </div>
        <span className="arc-count" aria-hidden="true">
          {centre + 1} / {count}
        </span>
        <button
          type="button"
          aria-label={`Next ${name} tool`}
          disabled={!wraps(count) && centre === count - 1}
          onClick={() => move(1)}
        >
          <ChevronRight size={19} />
        </button>
      </div>
    </div>
  );
}

// Every group is rendered, tabs only choose which arc is showing, so the
// static homepage still links every tool and nothing waits on a script
// to exist.
export default function ToolCarousel() {
  const [active, setActive] = useState(0);
  return (
    <section className="tool-carousel" aria-labelledby="tools-heading">
      <h2 id="tools-heading" className="sr-only">
        Drift tools
      </h2>
      <div className="arc-tabs" role="group" aria-label="Tool groups">
        {groups.map(([name, tools], i) => (
          <button
            key={name}
            type="button"
            aria-pressed={i === active}
            onClick={(event) => {
              setActive(i);
              const tab = event.currentTarget;
              const row = tab.parentElement;
              if (row.scrollWidth <= row.clientWidth) return;
              const offset = tab.getBoundingClientRect().left - row.getBoundingClientRect().left;
              row.scrollBy({
                left: offset + (tab.offsetWidth - row.offsetWidth) / 2,
                behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "instant"
                  : "smooth",
              });
            }}
          >
            {name}
            <span>{tools.length}</span>
          </button>
        ))}
      </div>
      {groups.map(([name, tools], i) =>
        showsWholeGroup(tools.length) ? (
          <Pair key={name} name={name} tools={tools} hidden={i !== active} />
        ) : (
          <Arc key={name} name={name} tools={tools} hidden={i !== active} />
        ),
      )}
      <p className="arc-hint">
        {showsWholeGroup(groups[active][1].length)
          ? "Open either tool. Your file never leaves this device."
          : "Drag the cards, or use the arrows."}
      </p>
    </section>
  );
}
