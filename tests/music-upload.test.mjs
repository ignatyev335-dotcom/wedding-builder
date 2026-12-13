import test from "node:test";
import assert from "node:assert/strict";

test("the music picker rejects unusable or over-budget replacements before reading them", async () => {
  const { prepareMusicUpload } = await import("../src/features/constructor/lib/music-upload.ts");
  const file = (length, name = "Песня.mp3", type = "audio/mpeg") =>
    new File([new Uint8Array(length)], name, { type });
  assert.throws(() => prepareMusicUpload(file(3_000_001)), /3 МБ/);
  assert.throws(() => prepareMusicUpload(file(0)), /пуст/i);
  assert.throws(() => prepareMusicUpload(file(12, "track.wav", "audio/wav")), /MP3/);
  assert.throws(() => prepareMusicUpload(file(12, "a".repeat(197) + ".mp3")), /имя/i);
  const track = prepareMusicUpload(file(3_000_000, "Песня.MP3", ""));
  assert.equal(track.size, 3_000_000);
  assert.equal(track.type, "audio/mpeg", "mobile file pickers can omit the MIME type");
});
