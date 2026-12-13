-- Original Vowly compositions. Existing admin tracks are left unchanged.
INSERT INTO "AudioTrack" ("id", "title", "artist", "fileUrl", "sortOrder", "updatedAt")
VALUES
  ('vowly-original-letter', 'Чернила', 'Vowly Studio', '/vowly/audio/letter.mp3', 10, CURRENT_TIMESTAMP),
  ('vowly-original-film', 'Тёплый свет', 'Vowly Studio', '/vowly/audio/film.mp3', 20, CURRENT_TIMESTAMP),
  ('vowly-original-garden', 'Под липами', 'Vowly Studio', '/vowly/audio/garden.mp3', 30, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
