import { test } from "node:test";
import assert from "node:assert/strict";
import { crc32, zipBlob, zipNames } from "./zip.js";

const bytes = (s) => new TextEncoder().encode(s);

test("CRC32 matches the known vectors, streamed or whole", () => {
  assert.equal(crc32(bytes("")), 0);
  assert.equal(crc32(bytes("123456789")), 0xcbf43926);
  assert.equal(crc32(bytes("hello world")), 0x0d4a1185);
  assert.equal(
    crc32(bytes("56789"), crc32(bytes("1234"))),
    crc32(bytes("123456789")),
  );
  // Long enough to take the eight-at-a-time path, with a remainder,
  // fed in chunks that do not line up with it. The expected value is
  // zlib's CRC32 of the same bytes.
  const long = new Uint8Array(100003).map((_, i) => (i * 37 + 11) % 256);
  assert.equal(crc32(long), 0xc73e0346);
  let streamed = 0;
  for (let at = 0; at < long.length; at += 9999)
    streamed = crc32(long.subarray(at, at + 9999), streamed);
  assert.equal(streamed, 0xc73e0346);
});

test("zip names lose paths and never collide", () => {
  assert.deepEqual(
    zipNames([
      "C:\\photos\\holiday.jpg",
      "holiday.jpg",
      "HOLIDAY.JPG",
      "a/b/noext",
      "noext",
      "  ",
    ]),
    ["holiday.jpg", "holiday-2.jpg", "HOLIDAY-3.JPG", "noext", "noext-2", "file"],
  );
});

// Read the archive back the way an unzipper does: end record first, then
// the central directory, then each local header at its stated offset.
async function unpack(blob) {
  const data = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(data.buffer);
  const end = data.length - 22;
  assert.equal(view.getUint32(end, true), 0x06054b50);
  const count = view.getUint16(end + 10, true);
  const size = view.getUint32(end + 12, true);
  let at = view.getUint32(end + 16, true);
  assert.equal(at + size, end);
  const files = [];
  for (let i = 0; i < count; i++) {
    assert.equal(view.getUint32(at, true), 0x02014b50);
    assert.equal(view.getUint16(at + 10, true), 0); // stored
    assert.equal(view.getUint16(at + 8, true) & 0x0800, 0x0800); // UTF-8
    const nameLength = view.getUint16(at + 28, true);
    const name = new TextDecoder().decode(
      data.slice(at + 46, at + 46 + nameLength),
    );
    const crc = view.getUint32(at + 16, true);
    const length = view.getUint32(at + 24, true);
    assert.equal(view.getUint32(at + 20, true), length);
    const local = view.getUint32(at + 42, true);
    assert.equal(view.getUint32(local, true), 0x04034b50);
    assert.equal(view.getUint32(local + 14, true), crc);
    assert.equal(view.getUint32(local + 18, true), length);
    assert.equal(view.getUint16(local + 26, true), nameLength);
    const start = local + 30 + nameLength;
    const content = data.slice(start, start + length);
    assert.equal(crc32(content), crc);
    files.push({ name, content });
    at += 46 + nameLength;
  }
  return files;
}

test("a zip reads back with the same names, bytes and offsets", async () => {
  const photo = new Uint8Array(5000).map((_, i) => (i * 37) % 256);
  const seen = [];
  const blob = await zipBlob(
    [
      { name: "plage à Agadir ☀.jpg", blob: new Blob([photo]) },
      { name: "plage à Agadir ☀.jpg", blob: new Blob(["second"]) },
      { name: "empty.mp4", blob: new Blob([]) },
    ],
    (p) => seen.push(p),
  );
  assert.equal(blob.type, "application/zip");
  const files = await unpack(blob);
  assert.deepEqual(
    files.map((f) => f.name),
    ["plage à Agadir ☀.jpg", "plage à Agadir ☀-2.jpg", "empty.mp4"],
  );
  assert.deepEqual(files[0].content, photo);
  assert.equal(new TextDecoder().decode(files[1].content), "second");
  assert.equal(files[2].content.length, 0);
  assert.equal(seen.at(-1), 100);
});

test("an over-4-GB batch is refused before a byte is read", async () => {
  // A Blob-like stand-in: the guard must fire on size alone, never
  // reaching the stream a real four gigabytes would take minutes over.
  const huge = {
    size: 0xffffffff,
    stream() {
      throw Error("read");
    },
  };
  await assert.rejects(
    zipBlob([{ name: "huge.mp4", blob: huge }]),
    /over 4 GB.*individually/,
  );
  await assert.rejects(zipBlob([]), /Nothing/);
});
