-- Keep existing recordings and their availability intact, including colliding IDs.
INSERT INTO "AudioTrack" ("id", "title", "artist", "fileUrl", "sortOrder", "updatedAt")
VALUES
  ('vowly-suite-dew', 'Капли на стекле', 'Vowly Studio', '/vowly/audio/suite-dew.mp3', 3, CURRENT_TIMESTAMP),
  ('vowly-suite-canal', 'Двое на набережной', 'Vowly Studio', '/vowly/audio/suite-canal.mp3', 4, CURRENT_TIMESTAMP),
  ('vowly-suite-valley', 'Навстречу рассвету', 'Vowly Studio', '/vowly/audio/suite-valley.mp3', 5, CURRENT_TIMESTAMP),
  ('vowly-suite-ribbon', 'Шёлковая лента', 'Vowly Studio', '/vowly/audio/suite-ribbon.mp3', 6, CURRENT_TIMESTAMP),
  ('vowly-suite-june', 'Июнь в саду', 'Vowly Studio', '/vowly/audio/suite-june.mp3', 7, CURRENT_TIMESTAMP),
  ('vowly-suite-hush', 'Пока спит город', 'Vowly Studio', '/vowly/audio/suite-hush.mp3', 8, CURRENT_TIMESTAMP),
  ('vowly-suite-lanterns', 'Огни на воде', 'Vowly Studio', '/vowly/audio/suite-lanterns.mp3', 9, CURRENT_TIMESTAMP),
  ('vowly-suite-horizon', 'Край неба', 'Vowly Studio', '/vowly/audio/suite-horizon.mp3', 10, CURRENT_TIMESTAMP),
  ('vowly-suite-pears', 'Грушевый цвет', 'Vowly Studio', '/vowly/audio/suite-pears.mp3', 11, CURRENT_TIMESTAMP),
  ('vowly-suite-keepsake', 'Маленькая тайна', 'Vowly Studio', '/vowly/audio/suite-keepsake.mp3', 12, CURRENT_TIMESTAMP),
  ('vowly-suite-terrace', 'Ужин на террасе', 'Vowly Studio', '/vowly/audio/suite-terrace.mp3', 13, CURRENT_TIMESTAMP),
  ('vowly-suite-waves', 'У самого моря', 'Vowly Studio', '/vowly/audio/suite-waves.mp3', 14, CURRENT_TIMESTAMP),
  ('vowly-suite-candle', 'В свете свечей', 'Vowly Studio', '/vowly/audio/suite-candle.mp3', 15, CURRENT_TIMESTAMP),
  ('vowly-suite-stairs', 'Босиком по лестнице', 'Vowly Studio', '/vowly/audio/suite-stairs.mp3', 16, CURRENT_TIMESTAMP),
  ('vowly-suite-air', 'Лёгкое дыхание', 'Vowly Studio', '/vowly/audio/suite-air.mp3', 17, CURRENT_TIMESTAMP),
  ('vowly-suite-skyline', 'С высоты', 'Vowly Studio', '/vowly/audio/suite-skyline.mp3', 18, CURRENT_TIMESTAMP),
  ('vowly-suite-honey', 'Тёплый ветер', 'Vowly Studio', '/vowly/audio/suite-honey.mp3', 19, CURRENT_TIMESTAMP),
  ('vowly-suite-snow', 'Белое кружево', 'Vowly Studio', '/vowly/audio/suite-snow.mp3', 20, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
