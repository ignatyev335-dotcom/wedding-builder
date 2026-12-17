-- Leave earlier catalog rows in place for saved invitations and author editions.
INSERT INTO "AudioTrack" ("id", "title", "artist", "fileUrl", "sortOrder", "updatedAt")
VALUES
  ('vowly-journal-promise', 'Всё начинается с нас', 'Vowly Studio', '/vowly/audio/journal-promise.mp3', 1, CURRENT_TIMESTAMP),
  ('vowly-journal-waltz', 'Вальс у озера', 'Vowly Studio', '/vowly/audio/journal-waltz.mp3', 2, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
