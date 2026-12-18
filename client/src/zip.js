// One download instead of twenty prompts. Photos and video parts are
// already compressed, so this writes a store-only ZIP (method 0): no
// deflate to implement or download, and nothing gained by squeezing a
// JPEG twice. The archive Blob references the result Blobs themselves
// between small headers, so large video parts are not copied through a
// JavaScript array; only the CRC pass reads them, streamed in chunks so
// memory stays bounded however big the parts are.

const table = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  table[n] = c;
}

// Incremental: crc32(second, crc32(first)) is crc32 of both together.
export function crc32(bytes, previous = 0) {
  let c = previous ^ 0xffffffff;
  for (const b of bytes) c = table[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// Names inside the archive: no paths, no control characters, and never
// two the same (Windows does not care about case, so neither do we).
export function zipNames(names) {
  const used = new Set();
  return names.map((name) => {
    const clean =
      String(name ?? "")
        .split(/[\\/]/)
        .pop()
        .replace(/[\u0000-\u001f\u007f]/g, "")
        .trim() || "file";
    const dot = clean.lastIndexOf(".");
    const stem = dot > 0 ? clean.slice(0, dot) : clean;
    const ext = dot > 0 ? clean.slice(dot) : "";
    let candidate = clean;
    for (let n = 2; used.has(candidate.toLowerCase()); n++)
      candidate = stem + "-" + n + ext;
    used.add(candidate.toLowerCase());
    return candidate;
  });
}

// ZIP dates start in 1980 and count seconds in twos.
function dosDate(date) {
  const d = new Date(
    Math.min(Math.max(date, new Date(1980, 0, 1)), new Date(2107, 11, 31)),
  );
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    day: (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()),
  };
}

async function checksum(blob, read) {
  let crc = 0;
  if (blob.stream) {
    const reader = blob.stream().getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      crc = crc32(value, crc);
      read(value.length);
    }
  } else
    for (let at = 0; at < blob.size; at += 4e6) {
      const chunk = new Uint8Array(
        await blob.slice(at, at + 4e6).arrayBuffer(),
      );
      crc = crc32(chunk, crc);
      read(chunk.length);
    }
  return crc;
}

// files: [{ name, blob, date? }]. onProgress gets whole percent, only
// when it changes, measured over the bytes the CRC pass has to read.
export async function zipBlob(files, onProgress) {
  if (!files.length) throw Error("Nothing to put in the zip yet.");
  const names = zipNames(files.map((f) => f.name));
  const encoded = names.map((n) => new TextEncoder().encode(n));
  // Classic ZIP fields are 32-bit, and 0xffffffff means ZIP64. Inputs
  // here top out at 500 MB of video or twenty photos, so rather than
  // carry ZIP64 for a case the tools cannot really reach, refuse the
  // theoretical over-4-GB batch plainly before reading a byte.
  const LIMIT = 0xffffffff;
  let offset = 0;
  const offsets = files.map((f, i) => {
    const at = offset;
    offset += 30 + encoded[i].length + f.blob.size;
    return at;
  });
  if (
    files.length >= 0xffff ||
    files.some((f) => f.blob.size >= LIMIT) ||
    offset >= LIMIT
  )
    throw Error(
      "These files are over 4 GB together, more than one zip here can hold. Download them individually instead.",
    );

  const total = files.reduce((n, f) => n + f.blob.size, 0);
  let seen = 0,
    percent = -1;
  const read = (n) => {
    seen += n;
    const now = total ? Math.min(100, Math.floor((seen / total) * 100)) : 100;
    if (now !== percent) onProgress?.((percent = now));
  };
  read(0);

  const parts = [],
    central = [];
  for (const [i, file] of files.entries()) {
    const crc = await checksum(file.blob, read);
    const { time, day } = dosDate(file.date ?? Date.now());
    const name = encoded[i];
    // Bit 11 says the name is UTF-8, so accents survive every unzipper.
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true); // version needed
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, 0, true); // stored
    local.setUint16(10, time, true);
    local.setUint16(12, day, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, file.blob.size, true);
    local.setUint32(22, file.blob.size, true);
    local.setUint16(26, name.length, true);
    parts.push(new Uint8Array(local.buffer), name, file.blob);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true); // made by
    entry.setUint16(6, 20, true); // needed
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(10, 0, true);
    entry.setUint16(12, time, true);
    entry.setUint16(14, day, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, file.blob.size, true);
    entry.setUint32(24, file.blob.size, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offsets[i], true);
    central.push(new Uint8Array(entry.buffer), name);
  }
  const directory = central.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, directory, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], {
    type: "application/zip",
  });
}

export async function downloadZip(files, name, onProgress) {
  const blob = await zipBlob(files, onProgress);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  // Revoking at once can cancel a large download before it starts.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
