import { useEffect, useSyncExternalStore } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import {
  addToast,
  dismissToast,
  expireToasts,
  holdToast,
  releaseToast,
} from "./toast-queue.js";

// Errors also stay inline where they happened, but an export that fails
// below the fold, or a file refused at the dropzone, is easy to miss on
// a phone. A toast repeats the news under the header, where it is seen
// wherever the visitor has scrolled to, and leaves on its own. Any code
// can raise one with toast("..."); <Toasts /> is mounted once in App and
// is the only thing listening. The queue rules (dedupe, limit, expiry)
// live in toast-queue.js, this file owns the timers and the rendering.
let queue = [];
let nextId = 1;
const listeners = new Set();
const timers = new Map();
// Hover and focus can hold the same toast at once, so each toast keeps
// the set of reasons holding it and only resumes when the set empties.
const holds = new Map();

// One timer per toast, reconciled against the queue after every change,
// so a refreshed deadline, a hold, or a toast pushed out by newer ones
// can never leave a stale timer behind.
function syncTimers() {
  for (const [id, timer] of timers) {
    const showing = queue.find((t) => t.id === id);
    if (!showing || showing.expiresAt !== timer.expiresAt) {
      clearTimeout(timer.handle);
      timers.delete(id);
    }
  }
  for (const t of queue) {
    if (t.expiresAt === Infinity || timers.has(t.id)) continue;
    const handle = setTimeout(
      () => {
        timers.delete(t.id);
        update(expireToasts(queue, Date.now()));
      },
      Math.max(0, t.expiresAt - Date.now()),
    );
    timers.set(t.id, { handle, expiresAt: t.expiresAt });
  }
}

function update(next) {
  const changed = next !== queue;
  queue = next;
  // Even an unchanged queue resyncs: a timer that woke a moment early
  // has already removed itself and needs putting back.
  syncTimers();
  if (changed) listeners.forEach((listen) => listen());
}

export function toast(message, type = "error") {
  update(
    addToast(queue, {
      id: nextId++,
      message,
      type: type === "success" ? "success" : "error",
      now: Date.now(),
    }),
  );
}

// The editors keep their error in one string state, so one line turns
// every failure they already report into a toast as well. The same
// string set again without clearing in between is not a change and
// stays quiet; the inline message is still there saying it.
export function useErrorToast(error) {
  useEffect(() => {
    if (error) toast(error);
  }, [error]);
}

function dismiss(id) {
  holds.delete(id);
  update(dismissToast(queue, id));
}

function hold(id, reason) {
  if (!holds.has(id)) holds.set(id, new Set());
  holds.get(id).add(reason);
  update(holdToast(queue, id));
}

function release(id, reason) {
  const reasons = holds.get(id);
  reasons?.delete(reason);
  if (reasons?.size) return;
  holds.delete(id);
  update(releaseToast(queue, id, Date.now()));
}

const subscribe = (listen) => {
  listeners.add(listen);
  return () => listeners.delete(listen);
};
// The server shell renders the empty stack; toasts only exist after a
// visitor does something.
const none = [];

export function Toasts() {
  const showing = useSyncExternalStore(
    subscribe,
    () => queue,
    () => none,
  );
  return (
    <div className="toasts">
      {showing.map((t) => {
        const Icon = t.type === "success" ? CircleCheck : CircleAlert;
        return (
          <div
            key={t.id}
            className={t.type === "success" ? "toast success" : "toast"}
            role={t.type === "success" ? "status" : "alert"}
            onMouseEnter={() => hold(t.id, "hover")}
            onMouseLeave={() => release(t.id, "hover")}
            onFocus={() => hold(t.id, "focus")}
            onBlur={() => release(t.id, "focus")}
          >
            <Icon aria-hidden="true" />
            <span>{t.message}</span>
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => dismiss(t.id)}
            >
              <X aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
