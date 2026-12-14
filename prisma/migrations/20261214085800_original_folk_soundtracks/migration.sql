-- Original Vowly folk compositions. Preserve any tracks already managed by the owner.
INSERT INTO "AudioTrack" ("id", "title", "artist", "fileUrl", "isActive", "sortOrder", "updatedAt")
VALUES
  ('vowly-folk-honey', 'Медовый свет', 'Vowly Studio', '/vowly/audio/folk-honey.mp3', TRUE, 40, CURRENT_TIMESTAMP),
  ('vowly-folk-silver', 'Серебро на снегу', 'Vowly Studio', '/vowly/audio/folk-silver.mp3', TRUE, 50, CURRENT_TIMESTAMP),
  ('vowly-folk-thread', 'Льняная нить', 'Vowly Studio', '/vowly/audio/folk-thread.mp3', TRUE, 60, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
