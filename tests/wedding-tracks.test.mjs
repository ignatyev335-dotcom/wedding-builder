import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the 20 new recordings preserve seeded IDs, names and original files", async () => {
  const { weddingTracks } = await import("../src/features/constructor/lib/wedding-tracks.ts");
  const migrations = ["20261217120000_journal_soundtracks", "20261217210000_suite_soundtracks"];
  const recordings = new Set();
  assert.equal(weddingTracks.length, 20);
  assert.equal(new Set(weddingTracks.map(t => t.id)).size, 20);
  assert.equal(new Set(weddingTracks.map(t => t.mood)).size, 4);
  const sql = migrations.map(dir => readFileSync(new URL("../prisma/migrations/" + dir + "/migration.sql", import.meta.url), "utf8")).join("\n");
  for (const [index, { id, title, fileUrl }] of weddingTracks.entries()) {
    const original = "/vowly/audio/" + id.slice("vowly-".length) + ".mp3";
    assert.ok(sql.includes(`('${id}', '${title}', 'Vowly Studio', '${original}', ${index + 1},`), id);
    assert.equal(fileUrl, original.replace("/audio/", "/audio/encore/"));
    const audio = readFileSync(new URL("../public" + fileUrl, import.meta.url));
    assert.ok(!audio.equals(readFileSync(new URL("../public" + original, import.meta.url))), id);
    for (const edition of ["romance", "sunrise"]) {
      const earlier = new URL("../public" + fileUrl.replace("/encore/", "/" + edition + "/"), import.meta.url);
      assert.ok(!audio.equals(readFileSync(earlier)), id);
    }
    assert.ok(audio.length > 200_000 && audio.length < 1_500_000, title);
    recordings.add(createHash("sha256").update(audio).digest("hex"));
  }
  assert.equal(recordings.size, 20);
});
