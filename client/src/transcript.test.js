import test from "node:test";
import assert from "node:assert/strict";
import {
  clock,
  transcriptName,
  transcriptSrt,
  transcriptText,
  transcriptVtt,
  wordCount,
} from "./transcript.js";

const segments = [
  { start: 1.2, end: 2.4, text: "Hello & welcome" },
  { start: 3725.25, end: 3727, text: "An hour in" },
];

test("timestamps read like a player, hours only when needed", () => {
  assert.equal(clock(0), "0:00");
  assert.equal(clock(65.9), "1:05");
  assert.equal(clock(3725.25), "1:02:05");
});

test("plain text keeps or drops timestamps, and words are counted", () => {
  assert.equal(
    transcriptText(segments),
    "[0:01] Hello & welcome\n[1:02:05] An hour in\n",
  );
  assert.equal(
    transcriptText(segments, false),
    "Hello & welcome\nAn hour in\n",
  );
  assert.equal(wordCount(segments), 6);
});

test("SRT uses numbered cues and comma milliseconds", () => {
  assert.equal(
    transcriptSrt(segments),
    "1\n00:00:01,200 --> 00:00:02,400\nHello & welcome\n\n2\n01:02:05,250 --> 01:02:07,000\nAn hour in\n",
  );
});

test("VTT starts with its header and dot milliseconds", () => {
  assert.ok(
    transcriptVtt(segments).startsWith(
      "WEBVTT\n\n00:00:01.200 --> 00:00:02.400\n",
    ),
  );
});

test("download names stay recognisable and legal on Windows", () => {
  assert.equal(
    transcriptName('A talk: "live" / part 1?', "en", "srt"),
    "A talk live part 1 (en).srt",
  );
  assert.equal(transcriptName("", "", "txt"), "YouTube transcript.txt");
});
