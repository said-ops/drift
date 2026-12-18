import { test } from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { resolveYtDlp, root } from "./tools.js";

test("Windows finds local yt-dlp, then unactivated virtualenv, then PATH", () => {
  assert.equal(
    resolveYtDlp("win32", () => true),
    join(root, ".tools", "yt-dlp.exe"),
  );
  const venv = join(root, ".venv", "Scripts", "yt-dlp.exe");
  assert.equal(
    resolveYtDlp("win32", (path) => path === venv),
    venv,
  );
  assert.equal(
    resolveYtDlp("win32", () => false),
    "yt-dlp.exe",
  );
});
test("Unix keeps virtual environment discovery", () => {
  assert.equal(
    resolveYtDlp("linux", (p) => p.includes(".venv")),
    join(root, ".venv", "bin", "yt-dlp"),
  );
});
